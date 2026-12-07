<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class Reservation extends Model
{
    use SoftDeletes, LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logFillable()->logOnlyDirty()->dontSubmitEmptyLogs();
    }

    protected $fillable = [
        'reservation_code', 'booking_id', 'guest_id', 'room_type_id', 'room_id',
        'check_in_date', 'check_out_date', 'adults', 'children',
        'channel', 'status', 'expires_at', 'special_request',
        'include_extrabed', 'include_breakfast', 'service_charge_amount', 'tax_amount',
        'total_amount', 'created_by',
        'arrival_time', 'payment_method', 'deposit_box_number', 'deposit_box_issued_by', 'deposit_box_date',
    ];

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    protected function casts(): array
    {
        return [
            'check_in_date'         => 'date',
            'check_out_date'        => 'date',
            'expires_at'            => 'datetime',
            'include_extrabed'      => 'boolean',
            'include_breakfast'     => 'boolean',
            'service_charge_amount' => 'decimal:2',
            'tax_amount'            => 'decimal:2',
            'total_amount'          => 'decimal:2',
        ];
    }

    public function scopeBlockingQuota(Builder $query): Builder
    {
        return $query->where(function (Builder $q) {
            $q->whereIn('status', ['confirmed', 'checked_in'])
              ->orWhere(function (Builder $pq) {
                  $pq->where('status', 'pending')
                     ->where(function (Builder $eq) {
                         $eq->whereNull('expires_at')
                            ->orWhere('expires_at', '>', now());
                     });
              });
        });
    }

    public function guest()
    {
        return $this->belongsTo(Guest::class);
    }

    public function roomType()
    {
        return $this->belongsTo(RoomType::class);
    }

    public function room()
    {
        return $this->belongsTo(Room::class);
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function checkIn()
    {
        return $this->hasOne(CheckIn::class);
    }

    public static function generateCode(): string
    {
        $prefix = 'RES' . now()->format('Ymd');
        $last = static::withTrashed()
            ->where('reservation_code', 'like', "{$prefix}%")
            ->orderByDesc('reservation_code')
            ->lockForUpdate()
            ->value('reservation_code');

        $seq = $last ? ((int) substr($last, strlen($prefix))) + 1 : 1;

        return $prefix . str_pad($seq, 4, '0', STR_PAD_LEFT);
    }
}
