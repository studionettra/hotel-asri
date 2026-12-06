<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = [
        'folio_id', 'payment_number', 'payment_type',
        'payment_method', 'amount', 'payment_date', 'notes', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'payment_date' => 'datetime',
            'amount'       => 'decimal:2',
        ];
    }

    protected function paymentMethod(): \Illuminate\Database\Eloquent\Casts\Attribute
    {
        return \Illuminate\Database\Eloquent\Casts\Attribute::make(
            set: function ($value) {
                $map = [
                    'Cash'          => 'cash',
                    'Bank Transfer' => 'transfer',
                    'Credit Card'   => 'credit_card',
                    'Debit Card'    => 'debit_card',
                    'debit'         => 'debit_card',
                    'E-Wallet'      => 'transfer',
                    'City Ledger'   => 'city_ledger',
                ];

                return $map[$value] ?? strtolower(str_replace(' ', '_', $value));
            }
        );
    }

    public function folio()
    {
        return $this->belongsTo(GuestFolio::class, 'folio_id');
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public static function generateNumber(): string
    {
        $prefix = 'PAY' . now()->format('Ymd');
        $last = static::where('payment_number', 'like', "{$prefix}%")
            ->orderByDesc('payment_number')
            ->lockForUpdate()
            ->value('payment_number');

        $seq = $last ? ((int) substr($last, strlen($prefix))) + 1 : 1;

        return $prefix . str_pad($seq, 4, '0', STR_PAD_LEFT);
    }
}
