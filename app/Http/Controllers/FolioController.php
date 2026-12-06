<?php

namespace App\Http\Controllers;

use App\Http\Requests\AddChargeRequest;
use App\Http\Requests\AddPaymentRequest;
use App\Models\GuestFolio;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class FolioController extends Controller
{
    public function show(GuestFolio $folio)
    {
        $folio->load(['guest', 'checkIn.reservation.roomType', 'checkIn.room', 'charges', 'payments']);

        return Inertia::render('Folios/Show', compact('folio'));
    }

    public function addCharge(AddChargeRequest $request, GuestFolio $folio)
    {
        $data = $request->validated();

        DB::transaction(function () use ($data, $folio) {
            $lockedFolio = GuestFolio::lockForUpdate()->findOrFail($folio->id);
            if ($lockedFolio->status !== 'open') {
                throw ValidationException::withMessages([
                    'description' => 'Folio sudah ditutup dan tidak dapat ditambah tagihan.',
                ]);
            }

            $data['amount']      = $data['quantity'] * $data['unit_price'];
            $data['charge_date'] = $data['charge_date'] ?? now()->toDateString();
            $data['created_by']  = auth()->id();

            $lockedFolio->charges()->create($data);
            $lockedFolio->recalculate();
        });

        return back()->with('success', 'Charge berhasil ditambahkan.');
    }

    public function addPayment(AddPaymentRequest $request, GuestFolio $folio)
    {
        $data = $request->validated();

        DB::transaction(function () use ($data, $folio) {
            $lockedFolio = GuestFolio::lockForUpdate()->findOrFail($folio->id);
            if ($lockedFolio->status !== 'open') {
                throw ValidationException::withMessages([
                    'amount' => 'Folio sudah ditutup dan tidak dapat menerima transaksi pembayaran.',
                ]);
            }

            $lockedFolio->recalculate();

            if ($data['payment_type'] === 'refund' && (float) $data['amount'] > (float) $lockedFolio->total_payments) {
                throw ValidationException::withMessages([
                    'amount' => 'Jumlah refund melebihi total pembayaran yang tercatat.',
                ]);
            }

            Payment::create([
                ...$data,
                'folio_id'       => $lockedFolio->id,
                'payment_number' => Payment::generateNumber(),
                'payment_date'   => now(),
                'created_by'     => auth()->id(),
            ]);

            $lockedFolio->recalculate();
        });

        return back()->with('success', 'Pembayaran berhasil dicatat.');
    }

    public function settle(GuestFolio $folio)
    {
        $error = DB::transaction(function () use ($folio) {
            $lockedFolio = GuestFolio::lockForUpdate()->findOrFail($folio->id);
            if ($lockedFolio->status !== 'open') {
                return 'Folio tidak berstatus open.';
            }

            $lockedFolio->recalculate();

            if ($lockedFolio->balance > 0) {
                return 'Folio belum lunas. Sisa tagihan: Rp ' . number_format($lockedFolio->balance, 0, ',', '.');
            }

            $lockedFolio->update(['status' => 'settled']);

            return null;
        });

        if ($error) {
            return back()->with('error', $error);
        }

        return back()->with('success', 'Folio berhasil di-settle.');
    }
}
