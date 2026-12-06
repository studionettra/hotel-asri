<?php

namespace App\Http\Controllers;

use App\Models\CheckIn;
use App\Models\Guest;
use App\Models\GuestFolio;
use App\Models\LaundryItem;
use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class LaundryController extends Controller
{
    public function index(Request $request)
    {
        $query = LaundryItem::with(['guest', 'room'])
            ->when($request->status, fn ($q) => $q->where('status', $request->status))
            ->when($request->service_type, fn ($q) => $q->where('service_type', $request->service_type))
            ->when($request->room_id, fn ($q) => $q->where('room_id', $request->room_id))
            ->latest();

        return Inertia::render('Housekeeping/Laundry/Index', [
            'items'   => $query->paginate(20)->withQueryString(),
            'rooms'   => Room::orderBy('room_number')->get(['id', 'room_number']),
            'guests'  => Guest::orderBy('full_name')->get(['id', 'full_name', 'id_number']),
            'filters' => $request->only(['status', 'service_type', 'room_id']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'guest_id'           => ['required', Rule::exists('guests', 'id')->whereNull('deleted_at')],
            'room_id'            => ['required', Rule::exists('rooms', 'id')->whereNull('deleted_at')],
            'item_name'          => ['required', 'string', 'max:255'],
            'item_type'          => ['required', 'in:clothes,linen,towel,uniform,other'],
            'quantity'           => ['required', 'integer', 'min:1'],
            'service_type'       => ['required', 'in:regular,express,dry_clean'],
            'unit_price'         => ['required', 'numeric', 'min:0'],
            'estimated_ready_at' => ['nullable', 'date'],
            'notes'              => ['nullable', 'string'],
        ]);

        $validated['total_price'] = $validated['unit_price'] * $validated['quantity'];
        $validated['received_at'] = now();
        $validated['created_by']  = Auth::id();

        DB::transaction(function () use ($validated) {
            $laundry = LaundryItem::create($validated);

            if ((float) $validated['total_price'] > 0) {
                $checkIn = CheckIn::with('guestFolio')
                    ->where('room_id', $validated['room_id'])
                    ->whereHas('reservation', fn ($q) => $q->where('guest_id', $validated['guest_id'])->where('status', 'checked_in'))
                    ->whereDoesntHave('checkOut')
                    ->first();

                if ($checkIn && $checkIn->guestFolio) {
                    $folio = GuestFolio::lockForUpdate()->find($checkIn->guestFolio->id);
                    if ($folio && $folio->status === 'open') {
                        $folio->charges()->create([
                            'charge_type'    => 'laundry',
                            'description'    => 'Laundry: ' . $validated['item_name'] . ($validated['notes'] ? ' - ' . $validated['notes'] : ''),
                            'quantity'       => $validated['quantity'],
                            'unit_price'     => $validated['unit_price'],
                            'amount'         => $validated['total_price'],
                            'charge_date'    => now()->toDateString(),
                            'reference_type' => LaundryItem::class,
                            'reference_id'   => $laundry->id,
                            'created_by'     => Auth::id(),
                        ]);
                        $folio->recalculate();
                    }
                }
            }
        });

        return back()->with('success', 'Item laundry berhasil ditambahkan.');
    }

    public function update(Request $request, LaundryItem $laundryItem)
    {
        $validated = $request->validate([
            'status'             => ['required', 'in:received,processing,ready,delivered,cancelled'],
            'notes'              => ['nullable', 'string'],
            'estimated_ready_at' => ['nullable', 'date'],
        ]);

        if ($validated['status'] === 'delivered' && ! $laundryItem->delivered_at) {
            $validated['delivered_at'] = now();
        } elseif ($validated['status'] !== 'delivered') {
            $validated['delivered_at'] = null;
        }

        $oldStatus = $laundryItem->status;
        $laundryItem->update($validated);

        if ($oldStatus !== 'delivered' && $validated['status'] === 'delivered') {
            if ($laundryItem->createdBy) {
                $laundryItem->createdBy->notify(new \App\Notifications\LaundryOrderCompleted($laundryItem));
            } else {
                $foUsers = \App\Models\User::permission('reservation.view')->get();
                \Illuminate\Support\Facades\Notification::send($foUsers, new \App\Notifications\LaundryOrderCompleted($laundryItem));
            }
        }

        return back()->with('success', 'Status laundry diperbarui.');
    }

    public function destroy(LaundryItem $laundryItem)
    {
        $laundryItem->delete();
        return back()->with('success', 'Item laundry dihapus.');
    }
}
