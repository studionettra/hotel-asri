<?php

namespace App\Http\Controllers;

use App\Models\CheckIn;
use App\Models\FolioCharge;
use App\Models\GuestFolio;
use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class HousekeepingChargeController extends Controller
{
    public function index(Request $request)
    {
        $query = FolioCharge::with(['folio.guest', 'folio.checkIn.room', 'createdBy'])
            ->whereIn('charge_type', ['minibar', 'other'])
            ->latest('charge_date')
            ->latest('id');

        $activeRooms = Room::whereHas('checkIns', function ($q) {
            $q->whereDoesntHave('checkOut');
        })->orderBy('room_number')->get(['id', 'room_number']);

        return Inertia::render('Housekeeping/Charges/Index', [
            'charges'     => $query->paginate(15),
            'activeRooms' => $activeRooms,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'room_id'     => ['required', 'exists:rooms,id'],
            'charge_type' => ['required', 'in:minibar,other'],
            'description' => ['required', 'string', 'max:255'],
            'quantity'    => ['required', 'integer', 'min:1'],
            'unit_price'  => ['required', 'numeric', 'min:0'],
            'notes'       => ['nullable', 'string'],
        ]);

        $error = DB::transaction(function () use ($validated) {
            $checkIn = CheckIn::with(['guestFolio', 'reservation'])
                ->where('room_id', $validated['room_id'])
                ->whereDoesntHave('checkOut')
                ->first();

            if (! $checkIn || ! $checkIn->guestFolio || $checkIn->reservation?->status !== 'checked_in') {
                return 'Kamar ini tidak memiliki tamu yang sedang aktif (Check-In).';
            }

            $folio = GuestFolio::lockForUpdate()->findOrFail($checkIn->guestFolio->id);
            if ($folio->status !== 'open') {
                return 'Folio tamu sudah ditutup dan tidak dapat ditambah tagihan.';
            }

            $totalPrice = $validated['quantity'] * $validated['unit_price'];

            $folio->charges()->create([
                'charge_type' => $validated['charge_type'],
                'description' => $validated['description'] . ($validated['notes'] ? ' - ' . $validated['notes'] : ''),
                'quantity'    => $validated['quantity'],
                'unit_price'  => $validated['unit_price'],
                'amount'      => $totalPrice,
                'charge_date' => now()->toDateString(),
                'created_by'  => auth()->id(),
            ]);

            $folio->recalculate();

            return null;
        });

        if ($error) {
            return back()->with('error', $error);
        }

        return back()->with('success', 'Tagihan berhasil ditambahkan ke Folio tamu.');
    }
}
