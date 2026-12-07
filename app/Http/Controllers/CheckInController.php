<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCheckInRequest;
use App\Models\CheckIn;
use App\Models\GuestFolio;
use App\Models\HousekeepingTask;
use App\Models\Payment;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\User;
use App\Notifications\ExtraBedRequested;
use App\Services\ReservationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class CheckInController extends Controller
{
    public function __construct(private ReservationService $service) {}

    public function create(Reservation $reservation)
    {
        abort_if($reservation->status !== 'confirmed', 422, 'Reservasi tidak dalam status confirmed.');

        $reservation->load(['guest', 'roomType']);

        $availableRooms = Room::where('room_type_id', $reservation->room_type_id)
            ->whereIn('status', ['vc', 'vi'])
            ->with(['floor', 'roomType'])
            ->get();

        return Inertia::render('CheckIns/Create', [
            'reservation'       => $reservation,
            'availableRooms'    => $availableRooms,
            'breakfastIncluded' => $reservation->roomType?->hasIncludedBreakfast() ?? false,
            'extrabedPrice'     => ReservationService::EXTRABED_PRICE,
            'breakfastPrice'    => ReservationService::BREAKFAST_PRICE,
        ]);
    }

    public function store(StoreCheckInRequest $request)
    {
        $data = $request->validated();

        $extrabedTask = DB::transaction(function () use ($data) {
            $reservation = Reservation::with('roomType')->lockForUpdate()->findOrFail($data['reservation_id']);
            abort_if($reservation->status !== 'confirmed', 422, 'Reservasi tidak dalam status confirmed.');

            $room = Room::lockForUpdate()->findOrFail($data['room_id']);
            if ((int) $room->room_type_id !== (int) $reservation->room_type_id) {
                throw ValidationException::withMessages([
                    'room_id' => 'Kamar yang dipilih tidak sesuai dengan tipe kamar reservasi.',
                ]);
            }

            if (! in_array($room->status, ['vc', 'vi'], true)) {
                throw ValidationException::withMessages([
                    'room_id' => 'Kamar tidak dalam status siap huni (Vacant Clean / Vacant Inspected).',
                ]);
            }

            $available = $this->service->checkRoomAvailability(
                $room->id,
                $reservation->check_in_date->toDateString(),
                $reservation->check_out_date->toDateString(),
                $reservation->id
            );

            if (! $available) {
                throw ValidationException::withMessages([
                    'room_id' => 'Kamar sudah dipakai reservasi lain pada tanggal tersebut.',
                ]);
            }

            $reservation->update([
                'room_id' => $room->id,
                'status'  => 'checked_in',
            ]);

            $room->update(['status' => 'oc']);

            $checkIn = CheckIn::create([
                'reservation_id' => $reservation->id,
                'room_id'        => $room->id,
                'check_in_time'  => now(),
                'deposit_amount' => $data['deposit_amount'] ?? 0,
                'deposit_method' => ! empty($data['deposit_amount']) && $data['deposit_amount'] > 0 ? $data['deposit_method'] : null,
                'processed_by'   => auth()->id(),
                'notes'          => $data['notes'] ?? null,
            ]);

            $folio = GuestFolio::create([
                'folio_number'   => GuestFolio::generateNumber(),
                'guest_id'       => $reservation->guest_id,
                'check_in_id'    => $checkIn->id,
                'status'         => 'open',
                'total_charges'  => 0,
                'total_payments' => 0,
                'balance'        => 0,
            ]);

            $nights = max(1, $reservation->check_in_date->diffInDays($reservation->check_out_date));
            $folio->charges()->create([
                'charge_type'    => 'room',
                'description'    => "Room charge: {$reservation->roomType->name} × {$nights} malam",
                'quantity'       => $nights,
                'unit_price'     => $reservation->roomType->base_price,
                'amount'         => $nights * $reservation->roomType->base_price,
                'charge_date'    => now()->toDateString(),
                'reference_type' => Reservation::class,
                'reference_id'   => $reservation->id,
                'created_by'     => auth()->id(),
            ]);

            $createdTask = null;

            if ($reservation->include_extrabed) {
                $folio->charges()->create([
                    'charge_type'    => 'extra_bed',
                    'description'    => "Extra Bed ({$room->room_number}) × {$nights} malam",
                    'quantity'       => $nights,
                    'unit_price'     => ReservationService::EXTRABED_PRICE,
                    'amount'         => $nights * ReservationService::EXTRABED_PRICE,
                    'charge_date'    => now()->toDateString(),
                    'reference_type' => Reservation::class,
                    'reference_id'   => $reservation->id,
                    'created_by'     => auth()->id(),
                ]);

                $createdTask = HousekeepingTask::create([
                    'room_id'    => $room->id,
                    'task_type'  => 'extrabed',
                    'priority'   => 'high',
                    'status'     => 'pending',
                    'created_by' => auth()->id(),
                    'notes'      => "Permintaan Extra Bed dari reservasi {$reservation->reservation_code}.",
                ]);
            }

            $breakfastIncluded = $reservation->roomType?->hasIncludedBreakfast() ?? false;
            if ($reservation->include_breakfast && ! $breakfastIncluded) {
                $folio->charges()->create([
                    'charge_type'    => 'fnb',
                    'description'    => "Breakfast ({$room->room_number}) × {$nights} hari",
                    'quantity'       => $nights,
                    'unit_price'     => ReservationService::BREAKFAST_PRICE,
                    'amount'         => $nights * ReservationService::BREAKFAST_PRICE,
                    'charge_date'    => now()->toDateString(),
                    'reference_type' => Reservation::class,
                    'reference_id'   => $reservation->id,
                    'created_by'     => auth()->id(),
                ]);
            }

            if ((float) $reservation->service_charge_amount > 0) {
                $folio->charges()->create([
                    'charge_type'    => 'other',
                    'description'    => "Service Charge (10%) - Kamar {$room->room_number}",
                    'quantity'       => 1,
                    'unit_price'     => (float) $reservation->service_charge_amount,
                    'amount'         => (float) $reservation->service_charge_amount,
                    'charge_date'    => now()->toDateString(),
                    'reference_type' => Reservation::class,
                    'reference_id'   => $reservation->id,
                    'created_by'     => auth()->id(),
                ]);
            }

            if ((float) $reservation->tax_amount > 0) {
                $folio->charges()->create([
                    'charge_type'    => 'other',
                    'description'    => "Tax / PPN - Kamar {$room->room_number}",
                    'quantity'       => 1,
                    'unit_price'     => (float) $reservation->tax_amount,
                    'amount'         => (float) $reservation->tax_amount,
                    'charge_date'    => now()->toDateString(),
                    'reference_type' => Reservation::class,
                    'reference_id'   => $reservation->id,
                    'created_by'     => auth()->id(),
                ]);
            }

            if (! empty($data['deposit_amount']) && $data['deposit_amount'] > 0) {
                Payment::create([
                    'folio_id'       => $folio->id,
                    'payment_number' => Payment::generateNumber(),
                    'payment_type'   => 'deposit',
                    'payment_method' => $data['deposit_method'],
                    'amount'         => $data['deposit_amount'],
                    'payment_date'   => now(),
                    'notes'          => 'Deposit saat check-in',
                    'created_by'     => auth()->id(),
                ]);
            }

            $folio->recalculate();

            return $createdTask;
        });

        if ($extrabedTask) {
            $hkUsers = User::permission('housekeeping.view')->get();
            if ($hkUsers->isNotEmpty()) {
                Notification::send($hkUsers, new ExtraBedRequested($extrabedTask->load('room')));
            }
        }

        return redirect()->route('reservations.index')->with('success', 'Check-In berhasil diproses.');
    }
}
