<?php

namespace App\Http\Controllers;

use App\Models\CheckIn;
use App\Models\FnbOrder;
use App\Models\FnbOrderItem;
use App\Models\Guest;
use App\Models\GuestFolio;
use App\Models\MenuItem;
use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class FnbOrderController extends Controller
{
    public function index(Request $request)
    {
        $query = FnbOrder::with(['guest', 'room', 'createdBy'])
            ->when($request->status, fn ($q) => $q->where('status', $request->status))
            ->when($request->order_type, fn ($q) => $q->where('order_type', $request->order_type))
            ->latest();

        return Inertia::render('Fnb/Orders/Index', [
            'orders'  => $query->paginate(20)->withQueryString(),
            'filters' => $request->only(['status', 'order_type']),
        ]);
    }

    public function create()
    {
        return Inertia::render('Fnb/Orders/Create', [
            'menuItems' => MenuItem::with('category')
                ->where('is_available', true)
                ->orderBy('name')
                ->get(),
            'rooms'  => Room::orderBy('room_number')->get(['id', 'room_number']),
            'guests' => Guest::orderBy('full_name')->get(['id', 'full_name']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'order_type'           => ['required', 'in:dine_in,room_service,takeaway'],
            'guest_id'             => ['nullable', Rule::exists('guests', 'id')->whereNull('deleted_at')],
            'room_id'              => [
                'nullable',
                Rule::requiredIf(fn () => $request->input('order_type') === 'room_service'),
                Rule::exists('rooms', 'id')->whereNull('deleted_at'),
            ],
            'table_number'         => ['nullable', 'string', 'max:20'],
            'notes'                => ['nullable', 'string'],
            'items'                => ['required', 'array', 'min:1'],
            'items.*.menu_item_id' => [
                'required',
                Rule::exists('menu_items', 'id')->whereNull('deleted_at')->where('is_available', true),
            ],
            'items.*.quantity'     => ['required', 'integer', 'min:1'],
            'items.*.notes'        => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($validated) {
            $order = FnbOrder::create([
                'order_number' => FnbOrder::generateNumber(),
                'order_type'   => $validated['order_type'],
                'guest_id'     => $validated['guest_id'] ?? null,
                'room_id'      => $validated['room_id'] ?? null,
                'table_number' => $validated['table_number'] ?? null,
                'notes'        => $validated['notes'] ?? null,
                'status'       => 'pending',
                'created_by'   => Auth::id(),
            ]);

            foreach ($validated['items'] as $item) {
                $menuItem = MenuItem::findOrFail($item['menu_item_id']);
                $subtotal = $menuItem->price * $item['quantity'];
                FnbOrderItem::create([
                    'order_id'     => $order->id,
                    'menu_item_id' => $item['menu_item_id'],
                    'item_name'    => $menuItem->name,
                    'quantity'     => $item['quantity'],
                    'unit_price'   => $menuItem->price,
                    'subtotal'     => $subtotal,
                    'notes'        => $item['notes'] ?? null,
                ]);
            }

            $order->recalculate();

            if (! Auth::user()->hasRole('F&B Service') && ! Auth::user()->hasRole('Administrator')) {
                $fnbUsers = \App\Models\User::permission('fnb.view')->get();
                \Illuminate\Support\Facades\Notification::send($fnbUsers, new \App\Notifications\FnbOrderRequested($order));
            }
        });

        return redirect()->route('fnb.orders.index')->with('success', 'Pesanan berhasil dibuat.');
    }

    public function show(FnbOrder $fnbOrder)
    {
        return Inertia::render('Fnb/Orders/Show', [
            'order' => $fnbOrder->load(['guest', 'room', 'items.menuItem.category', 'createdBy']),
        ]);
    }

    public function update(Request $request, FnbOrder $fnbOrder)
    {
        $validated = $request->validate([
            'status'         => ['required', 'in:pending,preparing,served,completed,cancelled'],
            'payment_method' => ['nullable', 'in:cash,debit_card,credit_card,transfer,room_charge'],
        ]);

        DB::transaction(function () use ($validated, $fnbOrder) {
            $order = FnbOrder::lockForUpdate()->findOrFail($fnbOrder->id);
            $oldStatus = $order->status;
            $alreadyRoomCharged = $order->payment_method === 'room_charge' && $order->paid_at !== null;

            if ($validated['status'] === 'completed') {
                $method = $validated['payment_method'] ?? $order->payment_method;
                if (! $method) {
                    throw ValidationException::withMessages([
                        'payment_method' => 'Metode pembayaran wajib dipilih saat menyelesaikan pesanan.',
                    ]);
                }

                if ($method === 'room_charge' && ! $alreadyRoomCharged) {
                    if (! $order->room_id) {
                        throw ValidationException::withMessages([
                            'payment_method' => 'Tagih ke Kamar hanya berlaku untuk pesanan yang terhubung ke kamar.',
                        ]);
                    }

                    $checkIn = CheckIn::with('guestFolio')
                        ->where('room_id', $order->room_id)
                        ->whereDoesntHave('checkOut')
                        ->first();

                    if (! $checkIn || ! $checkIn->guestFolio) {
                        throw ValidationException::withMessages([
                            'payment_method' => 'Kamar ini tidak memiliki tamu yang sedang check-in / Folio aktif.',
                        ]);
                    }

                    $folio = GuestFolio::lockForUpdate()->findOrFail($checkIn->guestFolio->id);
                    if ($folio->status !== 'open') {
                        throw ValidationException::withMessages([
                            'payment_method' => 'Folio kamar sudah ditutup.',
                        ]);
                    }

                    $folio->charges()->create([
                        'charge_type'    => 'fnb',
                        'description'    => "F&B Order: {$order->order_number}",
                        'quantity'       => 1,
                        'unit_price'     => $order->total,
                        'amount'         => $order->total,
                        'charge_date'    => now()->toDateString(),
                        'reference_type' => FnbOrder::class,
                        'reference_id'   => $order->id,
                        'created_by'     => Auth::id(),
                    ]);
                    $folio->recalculate();
                }

                $validated['payment_method'] = $method;
                if (! $order->paid_at) {
                    $validated['paid_at'] = now();
                }
            }

            $order->update($validated);

            if ($oldStatus !== $validated['status'] && in_array($validated['status'], ['served', 'completed'], true)) {
                if ($order->createdBy) {
                    $order->createdBy->notify(new \App\Notifications\FnbOrderCompleted($order));
                }
            }
        });

        return back()->with('success', 'Status pesanan diperbarui.');
    }

    public function destroy(FnbOrder $fnbOrder)
    {
        $fnbOrder->delete();
        return redirect()->route('fnb.orders.index')->with('success', 'Pesanan dihapus.');
    }
}
