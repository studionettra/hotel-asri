<?php

namespace App\Services;

use App\Models\Guest;
use App\Models\HotelSetting;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomType;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReservationService
{
    public const EXTRABED_PRICE = 200000;
    public const BREAKFAST_PRICE = 150000;
    public const SERVICE_CHARGE_RATE = 10;
    public const DEFAULT_HOLD_HOURS = 6;
    public const MAX_ACTIVE_PENDING_PER_GUEST = 2;

    /**
     * Lepas reservasi pending yang sudah melewati batas hold (expires_at).
     */
    public function expirePendingReservations(): int
    {
        $expired = Reservation::where('status', 'pending')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->get();

        foreach ($expired as $reservation) {
            $note = '[Auto-cancelled: batas waktu hold berakhir]';
            $existingNote = trim((string) $reservation->special_request);
            $updatedNote = $existingNote === ''
                ? $note
                : (str_contains($existingNote, $note) ? $existingNote : "{$existingNote}\n{$note}");

            $reservation->update([
                'status'          => 'cancelled',
                'special_request' => $updatedNote,
            ]);
        }

        return $expired->count();
    }

    public function getHoldHours(): int
    {
        $hours = (int) HotelSetting::get('booking_hold_hours', self::DEFAULT_HOLD_HOURS);

        return max(1, min(168, $hours));
    }

    public function getTaxRate(): float
    {
        $rate = (float) HotelSetting::get('tax_rate', 11);

        return max(0, min(100, $rate));
    }

    /**
     * Hitung rincian biaya menginap termasuk opsi add-on, Service Charge 10%, dan PPN.
     */
    public function calculatePricingBreakdown(
        RoomType $roomType,
        string $checkIn,
        string $checkOut,
        bool $includeExtrabed = false,
        bool $includeBreakfast = false
    ): array {
        $nights = max(
            1,
            (int) Carbon::parse($checkIn)->startOfDay()->diffInDays(Carbon::parse($checkOut)->startOfDay())
        );

        $breakfastIncluded = $roomType->hasIncludedBreakfast();
        $basePrice = (float) $roomType->base_price;
        $roomSubtotal = round($nights * $basePrice, 2);
        $extrabedSubtotal = $includeExtrabed ? round($nights * self::EXTRABED_PRICE, 2) : 0.0;
        $breakfastSubtotal = ($includeBreakfast && ! $breakfastIncluded)
            ? round($nights * self::BREAKFAST_PRICE, 2)
            : 0.0;

        $subtotal = round($roomSubtotal + $extrabedSubtotal + $breakfastSubtotal, 2);
        $serviceChargeRate = self::SERVICE_CHARGE_RATE;
        $taxRate = $this->getTaxRate();
        $serviceChargeAmount = round($subtotal * ($serviceChargeRate / 100), 2);
        $taxAmount = round($subtotal * ($taxRate / 100), 2);
        $totalAmount = round($subtotal + $serviceChargeAmount + $taxAmount, 2);

        return [
            'nights'                => $nights,
            'base_price'            => $basePrice,
            'breakfast_included'    => $breakfastIncluded,
            'room_subtotal'         => $roomSubtotal,
            'extrabed_subtotal'     => $extrabedSubtotal,
            'breakfast_subtotal'    => $breakfastSubtotal,
            'subtotal'              => $subtotal,
            'service_charge_rate'   => $serviceChargeRate,
            'service_charge_amount' => $serviceChargeAmount,
            'tax_rate'              => $taxRate,
            'tax_amount'            => $taxAmount,
            'total_amount'          => $totalAmount,
        ];
    }

    public function overlappingBlockingQuery(
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null
    ): Builder {
        $query = Reservation::blockingQuota()
            ->where('check_in_date', '<', $checkOut)
            ->where(function ($q) use ($checkIn) {
                $q->where('check_out_date', '>', $checkIn)
                    ->orWhere('status', 'checked_in');
            });

        if ($excludeReservationId) {
            $query->where('id', '!=', $excludeReservationId);
        }

        return $query;
    }

    public function getAvailableQuotaForType(
        int $roomTypeId,
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null
    ): int {
        $totalRooms = Room::where('room_type_id', $roomTypeId)
            ->whereNotIn('status', ['ooo', 'oos'])
            ->count();

        $occupiedCount = $this->overlappingBlockingQuery($checkIn, $checkOut, $excludeReservationId)
            ->where('room_type_id', $roomTypeId)
            ->count();

        return max(0, $totalRooms - $occupiedCount);
    }

    /**
     * Cek kuota room_type masih tersedia untuk rentang tanggal.
     * Menghitung hanya kamar fisik yang tidak OOO/OOS serta memperhitungkan confirmed, checked_in, dan pending aktif.
     */
    public function checkTypeAvailability(
        int $roomTypeId,
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null
    ): bool {
        return $this->getAvailableQuotaForType($roomTypeId, $checkIn, $checkOut, $excludeReservationId) > 0;
    }

    /**
     * Cek room_id tertentu tidak overlap dengan reservasi aktif lain.
     * Tamu berstatus checked_in dianggap masih menempati kamar meski melewati check_out_date.
     */
    public function checkRoomAvailability(
        int $roomId,
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null
    ): bool {
        return $this->overlappingBlockingQuery($checkIn, $checkOut, $excludeReservationId)
            ->where('room_id', $roomId)
            ->doesntExist();
    }

    public function getRoomTypesAvailability(string $checkIn, string $checkOut, int $guests = 1): Collection
    {
        $this->expirePendingReservations();

        $roomTypes = RoomType::withCount([
            'rooms as usable_rooms_count' => fn ($q) => $q->whereNotIn('status', ['ooo', 'oos']),
        ])->orderBy('base_price')->get();

        $occupiedByType = $this->overlappingBlockingQuery($checkIn, $checkOut)
            ->selectRaw('room_type_id, count(*) as occupied_count')
            ->groupBy('room_type_id')
            ->pluck('occupied_count', 'room_type_id');

        return $roomTypes->map(function (RoomType $rt) use ($occupiedByType, $checkIn, $checkOut, $guests) {
            $total = (int) $rt->usable_rooms_count;
            $occupied = min($total, (int) ($occupiedByType[$rt->id] ?? 0));
            $available = max(0, $total - $occupied);

            return [
                'room_type'  => $rt,
                'total'      => $total,
                'occupied'   => $occupied,
                'available'  => $available,
                'fits_guests'=> (int) $rt->max_capacity >= $guests,
                'pricing'    => $this->calculatePricingBreakdown($rt, $checkIn, $checkOut),
            ];
        });
    }

    public function createPublicReservation(array $data): Reservation
    {
        return DB::transaction(function () use ($data) {
            $roomType = RoomType::where('id', $data['room_type_id'])
                ->lockForUpdate()
                ->firstOrFail();

            $this->expirePendingReservations();

            $guestsCount = (int) ($data['guests'] ?? 1);
            if ($guestsCount > (int) $roomType->max_capacity) {
                throw ValidationException::withMessages([
                    'guests' => "Jumlah tamu ({$guestsCount}) melebihi kapasitas maksimal {$roomType->name} ({$roomType->max_capacity} orang).",
                ]);
            }

            $available = $this->getAvailableQuotaForType(
                $roomType->id,
                $data['check_in'],
                $data['check_out']
            );

            if ($available <= 0) {
                throw new HttpResponseException(response()->json([
                    'message' => "Maaf, kuota kamar {$roomType->name} untuk tanggal tersebut sudah habis.",
                ], 409));
            }

            $phone = trim((string) $data['guest']['phone']);
            $email = strtolower(trim((string) $data['guest']['email']));
            $idNumber = trim((string) $data['guest']['id_number']);

            $activePendingCount = Reservation::where('channel', 'website')
                ->where('status', 'pending')
                ->where(function ($q) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
                })
                ->whereHas('guest', function ($q) use ($phone, $email, $idNumber) {
                    $q->where('id_number', $idNumber)
                        ->orWhere('phone', $phone)
                        ->orWhere('email', $email);
                })
                ->count();

            if ($activePendingCount >= self::MAX_ACTIVE_PENDING_PER_GUEST) {
                throw ValidationException::withMessages([
                    'guest.phone' => 'Anda masih memiliki reservasi yang sedang menunggu konfirmasi. Silakan tunggu konfirmasi Front Office atau hubungi hotel.',
                ]);
            }

            $guest = Guest::where('id_number', $idNumber)->first();
            if (! $guest) {
                $guest = Guest::create([
                    'full_name' => trim((string) $data['guest']['full_name']),
                    'id_type'   => strtolower((string) $data['guest']['id_type']),
                    'id_number' => $idNumber,
                    'phone'     => $phone,
                    'email'     => $email,
                    'address'   => isset($data['guest']['address']) ? trim((string) $data['guest']['address']) : null,
                ]);
            } else {
                $updates = [];
                if (empty($guest->phone)) {
                    $updates['phone'] = $phone;
                }
                if (empty($guest->email)) {
                    $updates['email'] = $email;
                }
                if (empty($guest->address) && ! empty($data['guest']['address'])) {
                    $updates['address'] = trim((string) $data['guest']['address']);
                }
                if ($updates !== []) {
                    $guest->update($updates);
                }
            }

            $includeExtrabed = (bool) ($data['include_extrabed'] ?? false);
            $includeBreakfast = (bool) ($data['include_breakfast'] ?? false);
            $pricing = $this->calculatePricingBreakdown(
                $roomType,
                $data['check_in'],
                $data['check_out'],
                $includeExtrabed,
                $includeBreakfast
            );

            $holdHours = $this->getHoldHours();
            $holdEnd = now()->addHours($holdHours);
            $checkInCutoff = Carbon::parse($data['check_in'])->endOfDay();
            $expiresAt = $holdEnd->lt($checkInCutoff) ? $holdEnd : $checkInCutoff;
            if ($expiresAt->lte(now())) {
                $expiresAt = now()->addMinutes(30);
            }

            $reservation = Reservation::create([
                'reservation_code'      => Reservation::generateCode(),
                'guest_id'              => $guest->id,
                'room_type_id'          => $roomType->id,
                'room_id'               => null,
                'check_in_date'         => $data['check_in'],
                'check_out_date'        => $data['check_out'],
                'adults'                => $guestsCount,
                'children'              => 0,
                'channel'               => 'website',
                'status'                => 'pending',
                'expires_at'            => $expiresAt,
                'special_request'       => isset($data['special_request']) ? trim((string) $data['special_request']) : null,
                'include_extrabed'      => $includeExtrabed,
                'include_breakfast'     => $includeBreakfast,
                'service_charge_amount' => $pricing['service_charge_amount'],
                'tax_amount'            => $pricing['tax_amount'],
                'total_amount'          => $pricing['total_amount'],
                'created_by'            => null,
            ]);

            return $reservation->load(['roomType', 'guest']);
        });
    }

    public function confirmReservation(Reservation $reservation): Reservation
    {
        return DB::transaction(function () use ($reservation) {
            $locked = Reservation::lockForUpdate()->findOrFail($reservation->id);

            if ($locked->status !== 'pending') {
                throw ValidationException::withMessages([
                    'status' => 'Hanya reservasi berstatus pending yang dapat dikonfirmasi.',
                ]);
            }

            RoomType::where('id', $locked->room_type_id)->lockForUpdate()->firstOrFail();

            $available = $this->getAvailableQuotaForType(
                $locked->room_type_id,
                $locked->check_in_date->toDateString(),
                $locked->check_out_date->toDateString(),
                $locked->id
            );

            if ($available <= 0) {
                throw ValidationException::withMessages([
                    'status' => 'Kuota tipe kamar pada tanggal tersebut sudah penuh dan tidak dapat dikonfirmasi.',
                ]);
            }

            $locked->update([
                'status'     => 'confirmed',
                'expires_at' => null,
            ]);

            return $locked->fresh(['guest', 'roomType', 'room']);
        });
    }

    public function calculateTotal(int $roomTypeId, string $checkIn, string $checkOut): float
    {
        $nights = max(1, (int) now()->parse($checkIn)->diffInDays(now()->parse($checkOut)));
        $basePrice = RoomType::findOrFail($roomTypeId)->base_price;

        return $nights * $basePrice;
    }
}
