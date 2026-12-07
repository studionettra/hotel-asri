<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateReservationRequest;
use App\Models\Guest;
use App\Models\MenuItem;
use App\Models\Reservation;
use App\Models\RoomType;
use App\Services\ReservationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class ReservationController extends Controller
{
    public function __construct(private ReservationService $service) {}

    public function index()
    {
        $this->service->expirePendingReservations();

        $reservations = Reservation::with(['guest', 'roomType', 'room'])
            ->orderByDesc('created_at')
            ->get();

        return Inertia::render('Reservations/Index', compact('reservations'));
    }

    public function show(Reservation $reservation)
    {
        $this->service->expirePendingReservations();
        $reservation->refresh();
        $reservation->load(['guest', 'roomType', 'room', 'createdBy', 'checkIn']);
        $menuItems = MenuItem::with('category')->where('is_available', true)->orderBy('name')->get();

        return Inertia::render('Reservations/Show', compact('reservation', 'menuItems'));
    }

    public function edit(Reservation $reservation)
    {
        if (! in_array($reservation->status, ['pending', 'confirmed'], true)) {
            return redirect()->route('reservations.show', $reservation->id)
                ->with('error', 'Hanya reservasi berstatus pending atau confirmed yang dapat diubah.');
        }

        $reservation->load('guest');
        $guests = Guest::orderBy('full_name')->get();
        $roomTypes = RoomType::orderBy('name')->get(['id', 'name', 'code', 'max_capacity', 'base_price']);

        return Inertia::render('Reservations/Edit', compact('reservation', 'guests', 'roomTypes'));
    }

    public function update(UpdateReservationRequest $request, Reservation $reservation)
    {
        if (! in_array($reservation->status, ['pending', 'confirmed'], true)) {
            return back()->with('error', 'Hanya reservasi berstatus pending atau confirmed yang dapat diubah.');
        }

        $data = $request->validated();

        DB::transaction(function () use ($data, $reservation) {
            if (! empty($data['guest']['id_type'])) {
                $data['guest']['id_type'] = strtolower($data['guest']['id_type']);
            }

            if (empty($data['guest_id'])) {
                $guest = Guest::updateOrCreate(
                    ['id_number' => $data['guest']['id_number']],
                    $data['guest']
                );
                $data['guest_id'] = $guest->id;
            } elseif (! empty($data['guest'])) {
                $guest = Guest::find($data['guest_id']);
                if ($guest) {
                    $guest->update($data['guest']);
                }
            }
            unset($data['guest']);

            $usesBreakdown = $reservation->channel === 'website'
                || $reservation->include_extrabed
                || $reservation->include_breakfast
                || (float) $reservation->service_charge_amount > 0
                || (float) $reservation->tax_amount > 0;

            if ($usesBreakdown) {
                $roomType = RoomType::findOrFail($data['room_type_id']);
                $pricing = $this->service->calculatePricingBreakdown(
                    $roomType,
                    $data['check_in_date'],
                    $data['check_out_date'],
                    (bool) $reservation->include_extrabed,
                    (bool) $reservation->include_breakfast
                );
                $data['service_charge_amount'] = $pricing['service_charge_amount'];
                $data['tax_amount'] = $pricing['tax_amount'];
                $data['total_amount'] = $pricing['total_amount'];
            } else {
                $data['total_amount'] = $this->service->calculateTotal(
                    $data['room_type_id'],
                    $data['check_in_date'],
                    $data['check_out_date']
                );
            }

            $reservation->update($data);
        });

        return redirect()->route('reservations.index')->with('success', 'Reservasi berhasil diperbarui.');
    }

    public function confirm(Reservation $reservation)
    {
        try {
            $confirmed = $this->service->confirmReservation($reservation);

            return back()->with('success', "Reservasi {$confirmed->reservation_code} berhasil dikonfirmasi.");
        } catch (ValidationException $e) {
            $message = collect($e->errors())->flatten()->first() ?? 'Reservasi tidak dapat dikonfirmasi.';

            return back()->with('error', $message);
        }
    }

    public function cancel(Reservation $reservation)
    {
        if (! in_array($reservation->status, ['pending', 'confirmed'], true)) {
            return back()->with('error', 'Reservasi tidak dapat dibatalkan.');
        }

        $reservation->update([
            'status'     => 'cancelled',
            'expires_at' => null,
        ]);

        return back()->with('success', 'Reservasi berhasil dibatalkan.');
    }
}
