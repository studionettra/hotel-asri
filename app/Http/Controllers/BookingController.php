<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\CheckIn;
use App\Models\Guest;
use App\Models\GuestFolio;
use App\Models\HousekeepingTask;
use App\Models\Payment;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomType;
use App\Services\ReservationService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class BookingController extends Controller
{
    public function storeCheckinSession(Request $request)
    {
        $data = $request->validate([
            'rooms'             => 'required|array|min:1|max:5',
            'rooms.*.id'        => 'required|distinct|exists:rooms,id',
            'rooms.*.extrabed'  => 'boolean',
            'rooms.*.breakfast' => 'boolean',
            'check_in'          => 'required|date',
            'check_out'         => 'required|date|after:check_in',
        ]);

        session()->put('checkin_session_data', $data);
        return redirect()->route('bookings.checkin.get');
    }

    public function checkinForm(Request $request)
    {
        if (! session()->has('checkin_session_data')) {
            return redirect()->route('availability.index')->with('error', 'Sesi registrasi tidak valid atau telah berakhir. Silakan pilih kamar kembali.');
        }

        $data = session('checkin_session_data');
        $roomsData = $data['rooms'];
        $roomIds = collect($roomsData)->pluck('id');
        $rooms = Room::with('roomType', 'floor')->whereIn('id', $roomIds)->get();
        $guests = Guest::orderBy('full_name')->get();

        return Inertia::render('Bookings/Checkin', [
            'rooms'       => $rooms,
            'roomConfigs' => collect($roomsData)->keyBy('id'),
            'checkIn'     => $data['check_in'],
            'checkOut'    => $data['check_out'],
            'guests'      => $guests,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'check_in'                       => 'required|date',
            'check_out'                      => 'required|date|after:check_in',
            'payment_method'                 => ['required', 'string', Rule::in(['Cash', 'Bank Transfer', 'Credit Card', 'E-Wallet', 'cash', 'debit_card', 'credit_card', 'transfer', 'city_ledger'])],
            'rooms'                          => 'required|array|min:1|max:5',
            'rooms.*.room_id'                => 'required|distinct|exists:rooms,id',
            'rooms.*.extrabed'               => 'boolean',
            'rooms.*.breakfast'              => 'boolean',
            'rooms.*.guest.id_type'          => ['required', 'string', Rule::in(['ktp', 'passport', 'sim', 'KTP', 'Passport', 'SIM'])],
            'rooms.*.guest.id_number'        => 'required|string',
            'rooms.*.guest.full_name'        => 'required|string',
            'rooms.*.guest.gender'           => 'nullable|string|in:male,female',
            'rooms.*.guest.phone'            => 'nullable|string',
            'rooms.*.guest.email'            => 'nullable|email',
            'rooms.*.guest.profession'       => 'nullable|string',
            'rooms.*.guest.company'          => 'nullable|string',
            'rooms.*.guest.nationality'      => 'nullable|string',
            'rooms.*.guest.date_of_birth'    => 'nullable|date',
            'rooms.*.guest.member_card_no'   => [
                'nullable',
                'string',
                function ($attribute, $value, $fail) use ($request) {
                    if (empty($value)) {
                        return;
                    }

                    preg_match('/rooms\.(\d+)\.guest\.member_card_no/', $attribute, $matches);
                    $index = $matches[1] ?? 0;
                    $idNumber = $request->input("rooms.{$index}.guest.id_number");

                    $query = Guest::where('member_card_no', $value);
                    if ($idNumber) {
                        $query->where('id_number', '!=', $idNumber);
                    }
                    if ($query->exists()) {
                        $fail('Nomor Member Card ini sudah digunakan oleh tamu lain.');
                    }
                },
            ],
            'rooms.*.guest.address'          => 'nullable|string',
            'rooms.*.pax'                    => 'required|integer|min:1',
            'rooms.*.notes'                  => 'nullable|string',
        ]);

        $booking = DB::transaction(function () use ($data) {
            $service = app(ReservationService::class);
            $service->expirePendingReservations();

            $nights = max(1, Carbon::parse($data['check_in'])->diffInDays(Carbon::parse($data['check_out'])));
            $totalBookingAmount = 0;

            $roomIds = collect($data['rooms'])->pluck('room_id')->all();
            $lockedRooms = Room::with('roomType')
                ->whereIn('id', $roomIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $roomTypeIds = $lockedRooms->pluck('room_type_id')->unique()->values()->all();
            RoomType::whereIn('id', $roomTypeIds)->lockForUpdate()->get();

            $requestedPerType = $lockedRooms->groupBy('room_type_id')->map->count();
            foreach ($requestedPerType as $typeId => $requestedCount) {
                $availableQuota = $service->getAvailableQuotaForType((int) $typeId, $data['check_in'], $data['check_out']);
                if ($availableQuota < $requestedCount) {
                    $typeName = $lockedRooms->firstWhere('room_type_id', $typeId)?->roomType?->name ?? 'Tipe Kamar';
                    throw ValidationException::withMessages([
                        'rooms' => "Kuota {$typeName} pada tanggal tersebut tersisa {$availableQuota} kamar (sebagian dialokasikan untuk reservasi aktif/online).",
                    ]);
                }
            }

            // Create Master Booking
            $booking = Booking::create([
                'booking_code'   => Booking::generateCode(),
                'created_by'     => auth()->id(),
                'payment_method' => $data['payment_method'],
                'payment_status' => 'paid',
                'total_amount'   => 0,
            ]);

            foreach ($data['rooms'] as $index => $roomData) {
                $room = $lockedRooms->get($roomData['room_id']);
                if (! $room) {
                    throw ValidationException::withMessages([
                        "rooms.{$index}.room_id" => 'Kamar tidak ditemukan.',
                    ]);
                }

                if ((int) $roomData['pax'] > (int) $room->roomType->max_capacity) {
                    throw ValidationException::withMessages([
                        "rooms.{$index}.pax" => "Jumlah tamu untuk Kamar {$room->room_number} melebihi kapasitas maksimal ({$room->roomType->max_capacity} orang).",
                    ]);
                }

                if (in_array($room->status, ['ooo', 'oos', 'oc', 'od', 'blk', 'o_dnd', 'oso', 'ocg'], true)) {
                    throw ValidationException::withMessages([
                        "rooms.{$index}.room_id" => "Kamar {$room->room_number} sedang tidak tersedia (status: {$room->status}).",
                    ]);
                }

                $hasOverlap = Reservation::blockingQuota()
                    ->where('room_id', $room->id)
                    ->where(function ($q) use ($data) {
                        $q->where(function ($q2) use ($data) {
                            $q2->where('check_in_date', '<', $data['check_out'])
                               ->where('check_out_date', '>', $data['check_in']);
                        })->orWhere('status', 'checked_in');
                    })
                    ->lockForUpdate()
                    ->exists();

                if ($hasOverlap) {
                    throw ValidationException::withMessages([
                        "rooms.{$index}.room_id" => "Kamar {$room->room_number} sudah dipesan atau sedang terisi pada rentang tanggal tersebut.",
                    ]);
                }

                // Process Guest
                $guestInput = $roomData['guest'];
                $guestInput['id_type'] = strtolower($guestInput['id_type']);
                $guest = Guest::updateOrCreate(
                    ['id_number' => $guestInput['id_number']],
                    $guestInput
                );

                // Check if breakfast is included in room type facilities or name
                $hasBreakfast = collect($room->roomType->facilities ?? [])->contains(function ($f) {
                    return str_contains(strtolower($f), 'breakfast') || str_contains(strtolower($f), 'sarapan');
                }) || str_contains(strtolower($room->roomType->name), 'breakfast');

                $useExtrabed = (bool) ($roomData['extrabed'] ?? false);
                $useBreakfast = (bool) ($roomData['breakfast'] ?? false);

                // Calculate room total
                $subTotal = $nights * $room->roomType->base_price;
                if ($useExtrabed) {
                    $subTotal += (200000 * $nights);
                }
                if ($useBreakfast && ! $hasBreakfast) {
                    $subTotal += (150000 * $nights);
                }

                $serviceCharge = $subTotal * 0.10;
                $tax = $subTotal * 0.11;
                $roomGrandTotal = $subTotal + $serviceCharge + $tax;
                $totalBookingAmount += $roomGrandTotal;

                // Create Reservation
                $reservation = Reservation::create([
                    'reservation_code' => Reservation::generateCode(),
                    'booking_id'       => $booking->id,
                    'guest_id'         => $guest->id,
                    'room_type_id'     => $room->room_type_id,
                    'room_id'          => $room->id,
                    'check_in_date'    => $data['check_in'],
                    'check_out_date'   => $data['check_out'],
                    'adults'           => $roomData['pax'],
                    'children'         => 0,
                    'channel'          => 'walk_in',
                    'status'           => 'checked_in',
                    'special_request'  => $roomData['notes'] ?? null,
                    'total_amount'     => $roomGrandTotal,
                    'created_by'       => auth()->id(),
                ]);

                // Update Room Status
                $room->update(['status' => 'oc']);

                // Create CheckIn
                $checkIn = CheckIn::create([
                    'reservation_id' => $reservation->id,
                    'room_id'        => $room->id,
                    'check_in_time'  => now(),
                    'deposit_amount' => 0,
                    'processed_by'   => auth()->id(),
                ]);

                // Create a dedicated GuestFolio for each checked-in room so check-out & services work per room
                $folio = GuestFolio::create([
                    'folio_number'   => GuestFolio::generateNumber(),
                    'guest_id'       => $guest->id,
                    'check_in_id'    => $checkIn->id,
                    'status'         => 'open',
                    'total_charges'  => 0,
                    'total_payments' => 0,
                    'balance'        => 0,
                ]);

                $folio->charges()->create([
                    'charge_type'    => 'room',
                    'description'    => "Room charge: {$room->roomType->name} ({$room->room_number}) × {$nights} malam",
                    'quantity'       => $nights,
                    'unit_price'     => $room->roomType->base_price,
                    'amount'         => $nights * $room->roomType->base_price,
                    'charge_date'    => now()->toDateString(),
                    'reference_type' => Reservation::class,
                    'reference_id'   => $reservation->id,
                    'created_by'     => auth()->id(),
                ]);

                if ($useExtrabed) {
                    $folio->charges()->create([
                        'charge_type' => 'extra_bed',
                        'description' => "Extra Bed ({$room->room_number}) × {$nights} malam",
                        'quantity'    => $nights,
                        'unit_price'  => 200000,
                        'amount'      => $nights * 200000,
                        'charge_date' => now()->toDateString(),
                        'created_by'  => auth()->id(),
                    ]);
                    HousekeepingTask::create([
                        'room_id'    => $room->id,
                        'task_type'  => 'extrabed',
                        'priority'   => 'high',
                        'status'     => 'pending',
                        'created_by' => auth()->id(),
                        'notes'      => 'Permintaan Extrabed otomatis dari FO (Checkout).',
                    ]);
                }

                if ($useBreakfast && ! $hasBreakfast) {
                    $folio->charges()->create([
                        'charge_type' => 'fnb',
                        'description' => "Breakfast ({$room->room_number}) × {$nights} hari",
                        'quantity'    => $nights,
                        'unit_price'  => 150000,
                        'amount'      => $nights * 150000,
                        'charge_date' => now()->toDateString(),
                        'created_by'  => auth()->id(),
                    ]);
                }

                $folio->charges()->create([
                    'charge_type' => 'other',
                    'description' => "Service Charge (10%) - Kamar {$room->room_number}",
                    'quantity'    => 1,
                    'unit_price'  => $serviceCharge,
                    'amount'      => $serviceCharge,
                    'charge_date' => now()->toDateString(),
                    'created_by'  => auth()->id(),
                ]);
                $folio->charges()->create([
                    'charge_type' => 'other',
                    'description' => "Tax (11%) - Kamar {$room->room_number}",
                    'quantity'    => 1,
                    'unit_price'  => $tax,
                    'amount'      => $tax,
                    'charge_date' => now()->toDateString(),
                    'created_by'  => auth()->id(),
                ]);

                Payment::create([
                    'folio_id'       => $folio->id,
                    'payment_number' => Payment::generateNumber(),
                    'payment_type'   => 'payment',
                    'payment_method' => $data['payment_method'],
                    'amount'         => $roomGrandTotal,
                    'payment_date'   => now(),
                    'notes'          => 'Pembayaran lunas via Master Booking: ' . $booking->booking_code,
                    'created_by'     => auth()->id(),
                ]);

                $folio->recalculate();
            }

            $booking->update(['total_amount' => $totalBookingAmount]);

            return $booking;
        });

        session()->forget('checkin_session_data');

        return redirect()->route('bookings.confirmed', $booking->id)->with('success', 'Pembayaran berhasil dan kamar telah di Check-In.');
    }

    public function confirmed(Booking $booking)
    {
        $booking->load(['reservations.room', 'reservations.guest', 'reservations.roomType', 'reservations.checkIn.guestFolio.charges']);
        return Inertia::render('Bookings/Confirmed', compact('booking'));
    }
}
