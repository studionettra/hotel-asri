<?php

namespace App\Http\Controllers;

use App\Models\CheckIn;
use App\Models\GuestFolio;
use App\Models\GuestLoan;
use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class GuestLoanController extends Controller
{
    public function index(Request $request)
    {
        $query = GuestLoan::with(['room', 'reservation.guest'])->latest();

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        return Inertia::render('Housekeeping/GuestLoans/Index', [
            'loans'   => $query->paginate(15)->withQueryString(),
            'rooms'   => Room::orderBy('room_number')->get(['id', 'room_number']),
            'filters' => $request->only('status'),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'room_id'   => 'required|exists:rooms,id',
            'item_type' => 'required|string|max:255',
            'price'     => 'nullable|numeric|min:0',
            'notes'     => 'nullable|string',
        ]);

        DB::transaction(function () use ($validated) {
            $checkIn = CheckIn::with('guestFolio')
                ->where('room_id', $validated['room_id'])
                ->whereDoesntHave('checkOut')
                ->first();

            $price = (float) ($validated['price'] ?? 0);

            $loan = GuestLoan::create([
                'room_id'        => $validated['room_id'],
                'reservation_id' => $checkIn?->reservation_id,
                'item_type'      => $validated['item_type'],
                'price'          => $price,
                'notes'          => $validated['notes'] ?? null,
                'loan_date'      => now(),
                'created_by'     => auth()->id(),
                'status'         => 'borrowed',
            ]);

            if ($price > 0 && $checkIn && $checkIn->guestFolio) {
                $folio = GuestFolio::lockForUpdate()->find($checkIn->guestFolio->id);
                if ($folio && $folio->status === 'open') {
                    $folio->charges()->create([
                        'charge_type'    => 'other',
                        'description'    => 'Peminjaman Barang: ' . $validated['item_type'],
                        'quantity'       => 1,
                        'unit_price'     => $price,
                        'amount'         => $price,
                        'charge_date'    => now()->toDateString(),
                        'reference_type' => GuestLoan::class,
                        'reference_id'   => $loan->id,
                        'created_by'     => auth()->id(),
                    ]);
                    $folio->recalculate();
                }
            }
        });

        return redirect()->back()->with('success', 'Peminjaman berhasil dicatat.');
    }

    public function update(Request $request, GuestLoan $guestLoan)
    {
        $validated = $request->validate([
            'status' => 'required|in:borrowed,returned',
        ]);

        $validated['return_date'] = $validated['status'] === 'returned' ? now() : null;

        $guestLoan->update($validated);

        return redirect()->back()->with('success', 'Status peminjaman berhasil diperbarui.');
    }
}
