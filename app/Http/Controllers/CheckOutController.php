<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCheckOutRequest;
use App\Models\CheckIn;
use App\Models\CheckOut;
use App\Models\GuestFolio;
use App\Models\HousekeepingTask;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class CheckOutController extends Controller
{
    public function create(CheckIn $checkin)
    {
        $checkin->load(['reservation.guest', 'reservation.roomType', 'room', 'room.housekeepingTasks', 'guestFolio.charges', 'guestFolio.payments']);

        abort_if(! $checkin->guestFolio, 404, 'Folio tidak ditemukan.');

        $checkin->guestFolio->recalculate();

        return Inertia::render('CheckOuts/Create', [
            'checkin' => $checkin,
            'folio'   => $checkin->guestFolio,
        ]);
    }

    public function store(StoreCheckOutRequest $request)
    {
        $data = $request->validated();

        DB::transaction(function () use ($data) {
            $checkIn = CheckIn::with(['reservation', 'guestFolio', 'room'])
                ->lockForUpdate()
                ->findOrFail($data['check_in_id']);

            abort_if($checkIn->checkOut()->exists(), 422, 'Sudah pernah check-out.');
            abort_if(! $checkIn->guestFolio, 422, 'Folio tidak ditemukan.');

            $folio = GuestFolio::lockForUpdate()->findOrFail($checkIn->guestFolio->id);
            $folio->recalculate();

            $paymentAmount = (float) ($data['payment_amount'] ?? 0);
            if ($paymentAmount > 0) {
                if ($paymentAmount > (float) $folio->balance) {
                    throw ValidationException::withMessages([
                        'payment_amount' => 'Jumlah pembayaran melebihi sisa tagihan (Rp ' . number_format($folio->balance, 0, ',', '.') . ').',
                    ]);
                }

                Payment::create([
                    'folio_id'       => $folio->id,
                    'payment_number' => Payment::generateNumber(),
                    'payment_type'   => 'payment',
                    'payment_method' => $data['payment_method'],
                    'amount'         => $paymentAmount,
                    'payment_date'   => now(),
                    'notes'          => $data['notes'] ?? 'Settlement check-out',
                    'created_by'     => auth()->id(),
                ]);
                $folio->recalculate();
            }

            if ((float) $folio->balance > 0) {
                throw ValidationException::withMessages([
                    'payment_amount' => 'Folio belum lunas. Sisa tagihan: Rp ' . number_format($folio->balance, 0, ',', '.'),
                ]);
            }

            CheckOut::create([
                'check_in_id'     => $checkIn->id,
                'check_out_time'  => now(),
                'total_bill'      => $folio->total_charges,
                'total_paid'      => $folio->total_payments,
                'feedback_rating' => $data['feedback_rating'] ?? null,
                'feedback_notes'  => $data['feedback_notes'] ?? null,
                'processed_by'    => auth()->id(),
            ]);

            $checkIn->room->update(['status' => 'vd']);
            $checkIn->reservation->update(['status' => 'checked_out']);
            $folio->update(['status' => 'settled']);

            HousekeepingTask::create([
                'room_id'     => $checkIn->room_id,
                'task_type'   => 'cleaning',
                'priority'    => 'high',
                'status'      => 'pending',
                'assigned_to' => null,
                'notes'       => "Auto-created setelah check-out kamar {$checkIn->room->room_number}",
                'created_by'  => auth()->id(),
            ]);
        });

        return redirect()->route('reservations.index')->with('success', 'Check-Out berhasil diproses.');
    }

    public function requestInspection(CheckIn $checkin)
    {
        $checkin->load('room');

        $task = HousekeepingTask::create([
            'room_id'    => $checkin->room_id,
            'task_type'  => 'inspection',
            'priority'   => 'high',
            'status'     => 'pending',
            'notes'      => "Mohon cek amenitas, minibar, atau kerusakan karena tamu kamar {$checkin->room->room_number} akan check-out.",
            'created_by' => auth()->id(),
        ]);

        $users = \App\Models\User::permission('housekeeping.view')->get();
        \Illuminate\Support\Facades\Notification::send($users, new \App\Notifications\HousekeepingTaskRequested($task));

        return back()->with('success', 'Permintaan inspeksi kamar telah dikirim ke Housekeeping.');
    }
}
