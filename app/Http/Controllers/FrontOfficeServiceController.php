<?php

namespace App\Http\Controllers;

use App\Models\FnbOrder;
use App\Models\FolioCharge;
use App\Models\GuestFolio;
use App\Models\HousekeepingTask;
use App\Models\LaundryItem;
use App\Models\MenuItem;
use App\Models\Reservation;
use App\Models\User;
use App\Notifications\ExtraBedRequested;
use App\Notifications\FnbOrderRequested;
use App\Notifications\LaundryOrderRequested;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;

class FrontOfficeServiceController extends Controller
{
    public function orderExtrabed(Request $request, Reservation $reservation)
    {
        $request->validate([
            'price' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        $checkIn = $reservation->checkIn;
        if (! $checkIn || ! $checkIn->guestFolio || $reservation->status !== 'checked_in' || $checkIn->checkOut()->exists()) {
            return back()->with('error', 'Tamu belum check-in atau sudah check-out.');
        }

        if ($checkIn->guestFolio->status !== 'open') {
            return back()->with('error', 'Folio tamu sudah ditutup.');
        }

        DB::transaction(function () use ($request, $checkIn) {
            $folio = GuestFolio::lockForUpdate()->findOrFail($checkIn->guestFolio->id);
            abort_if($folio->status !== 'open', 422, 'Folio tamu sudah ditutup.');

            FolioCharge::create([
                'folio_id'    => $folio->id,
                'charge_type' => 'extra_bed',
                'description' => 'Extrabed' . ($request->notes ? ' - ' . $request->notes : ''),
                'quantity'    => 1,
                'unit_price'  => $request->price,
                'amount'      => $request->price,
                'charge_date' => today(),
                'created_by'  => auth()->id(),
            ]);
            $folio->recalculate();

            $task = HousekeepingTask::create([
                'room_id'    => $checkIn->room_id,
                'task_type'  => 'extrabed',
                'priority'   => 'high',
                'status'     => 'pending',
                'created_by' => auth()->id(),
                'notes'      => 'Permintaan Extrabed dari FO' . ($request->notes ? ': ' . $request->notes : ''),
                'due_at'     => now()->addMinutes(30),
            ]);

            $users = User::permission('housekeeping.view')->get();
            Notification::send($users, new ExtraBedRequested($task));
        });

        return back()->with('success', 'Pesanan Ekstrabed berhasil dibuat dan diteruskan ke Housekeeping.');
    }

    public function orderFnb(Request $request, Reservation $reservation)
    {
        $request->validate([
            'menu_item_id' => [
                'required',
                Rule::exists('menu_items', 'id')->whereNull('deleted_at')->where('is_available', true),
            ],
            'quantity'     => ['required', 'integer', 'min:1'],
            'notes'        => ['nullable', 'string'],
        ]);

        $checkIn = $reservation->checkIn;
        if (! $checkIn || ! $checkIn->guestFolio || $reservation->status !== 'checked_in' || $checkIn->checkOut()->exists()) {
            return back()->with('error', 'Tamu belum check-in atau sudah check-out.');
        }

        if ($checkIn->guestFolio->status !== 'open') {
            return back()->with('error', 'Folio tamu sudah ditutup.');
        }

        DB::transaction(function () use ($request, $reservation, $checkIn) {
            $folio = GuestFolio::lockForUpdate()->findOrFail($checkIn->guestFolio->id);
            abort_if($folio->status !== 'open', 422, 'Folio tamu sudah ditutup.');

            $menuItem = MenuItem::findOrFail($request->menu_item_id);
            $subtotal = $menuItem->price * $request->quantity;
            $tax      = round($subtotal * 0.11, 2);
            $total    = $subtotal + $tax;

            FolioCharge::create([
                'folio_id'    => $folio->id,
                'charge_type' => 'fnb',
                'description' => 'F&B: ' . $menuItem->name . ' (incl. PPN 11%)',
                'quantity'    => $request->quantity,
                'unit_price'  => round($total / $request->quantity, 2),
                'amount'      => $total,
                'charge_date' => today(),
                'created_by'  => auth()->id(),
            ]);
            $folio->recalculate();

            $order = FnbOrder::create([
                'order_number'   => FnbOrder::generateNumber(),
                'order_type'     => 'room_service',
                'guest_id'       => $reservation->guest_id,
                'room_id'        => $checkIn->room_id,
                'status'         => 'pending',
                'payment_method' => 'room_charge',
                'paid_at'        => now(),
                'created_by'     => auth()->id(),
                'notes'          => $request->notes ? 'Pemesanan dari FO: ' . $request->notes : 'Pemesanan dari FO',
            ]);

            $order->items()->create([
                'menu_item_id' => $menuItem->id,
                'item_name'    => $menuItem->name,
                'quantity'     => $request->quantity,
                'unit_price'   => $menuItem->price,
                'subtotal'     => $subtotal,
                'notes'        => $request->notes,
            ]);

            $fnbUsers = User::permission('fnb.view')->get();
            Notification::send($fnbUsers, new FnbOrderRequested($order));
        });

        return back()->with('success', 'Pesanan F&B berhasil dibuat dan diteruskan ke bagian F&B.');
    }

    public function orderLaundry(Request $request, Reservation $reservation)
    {
        $data = $request->validate([
            'item_name'    => ['required', 'string', 'max:255'],
            'item_type'    => ['required', 'in:clothes,linen,towel,uniform,other'],
            'quantity'     => ['required', 'integer', 'min:1'],
            'service_type' => ['required', 'in:regular,express,dry_clean'],
            'unit_price'   => ['required', 'numeric', 'min:0'],
            'notes'        => ['nullable', 'string'],
        ]);

        $checkIn = $reservation->checkIn;
        if (! $checkIn || ! $checkIn->guestFolio || $reservation->status !== 'checked_in' || $checkIn->checkOut()->exists()) {
            return back()->with('error', 'Tamu belum check-in atau sudah check-out.');
        }

        if ($checkIn->guestFolio->status !== 'open') {
            return back()->with('error', 'Folio tamu sudah ditutup.');
        }

        DB::transaction(function () use ($data, $checkIn, $reservation) {
            $folio = GuestFolio::lockForUpdate()->findOrFail($checkIn->guestFolio->id);
            abort_if($folio->status !== 'open', 422, 'Folio tamu sudah ditutup.');

            $totalPrice = $data['quantity'] * $data['unit_price'];

            FolioCharge::create([
                'folio_id'    => $folio->id,
                'charge_type' => 'laundry',
                'description' => 'Laundry: ' . $data['item_name'] . ($data['notes'] ? ' - ' . $data['notes'] : ''),
                'quantity'    => $data['quantity'],
                'unit_price'  => $data['unit_price'],
                'amount'      => $totalPrice,
                'charge_date' => now()->toDateString(),
                'created_by'  => auth()->id(),
            ]);
            $folio->recalculate();

            $laundry = LaundryItem::create([
                'guest_id'     => $reservation->guest_id,
                'room_id'      => $checkIn->room_id,
                'item_name'    => $data['item_name'],
                'item_type'    => $data['item_type'],
                'quantity'     => $data['quantity'],
                'service_type' => $data['service_type'],
                'unit_price'   => $data['unit_price'],
                'total_price'  => $totalPrice,
                'status'       => 'received',
                'received_at'  => now(),
                'notes'        => 'Pesanan dari FO' . ($data['notes'] ? ': ' . $data['notes'] : ''),
                'created_by'   => auth()->id(),
            ]);

            $hkUsers = User::permission('housekeeping.view')->get();
            Notification::send($hkUsers, new LaundryOrderRequested($laundry));
        });

        return back()->with('success', 'Pesanan Laundry berhasil ditambahkan dan diteruskan ke Housekeeping.');
    }
}
