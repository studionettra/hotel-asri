<?php

namespace App\Http\Resources;

use App\Models\Reservation;
use App\Services\ReservationService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Reservation */
class PublicReservationResource extends JsonResource
{
    private const STATUS_LABELS = [
        'pending'     => 'Menunggu Konfirmasi Hotel',
        'confirmed'   => 'Terkonfirmasi',
        'checked_in'  => 'Sudah Check-In',
        'checked_out' => 'Selesai Check-Out',
        'cancelled'   => 'Dibatalkan',
        'no_show'     => 'Tidak Hadir',
    ];

    public function toArray(Request $request): array
    {
        $checkIn = $this->check_in_date ? Carbon::parse($this->check_in_date) : null;
        $checkOut = $this->check_out_date ? Carbon::parse($this->check_out_date) : null;
        $nights = ($checkIn && $checkOut)
            ? max(1, (int) $checkIn->copy()->startOfDay()->diffInDays($checkOut->copy()->startOfDay()))
            : 1;

        $roomType = $this->roomType;
        $breakfastIncluded = $roomType ? $roomType->hasIncludedBreakfast() : false;
        $roomSubtotal = $roomType ? round($nights * (float) $roomType->base_price, 2) : 0.0;
        $extrabedSubtotal = $this->include_extrabed ? round($nights * ReservationService::EXTRABED_PRICE, 2) : 0.0;
        $breakfastSubtotal = ($this->include_breakfast && ! $breakfastIncluded)
            ? round($nights * ReservationService::BREAKFAST_PRICE, 2)
            : 0.0;
        $subtotal = round($roomSubtotal + $extrabedSubtotal + $breakfastSubtotal, 2);

        return [
            'reservation_code' => $this->reservation_code,
            'status'           => $this->status,
            'status_label'     => self::STATUS_LABELS[$this->status] ?? $this->status,
            'channel'          => $this->channel,
            'guest_name_masked'=> $this->maskName($this->guest?->full_name ?? 'Tamu'),
            'check_in_date'    => $checkIn?->toDateString(),
            'check_out_date'   => $checkOut?->toDateString(),
            'nights'           => $nights,
            'guests'           => (int) $this->adults + (int) $this->children,
            'expires_at'       => $this->expires_at?->toIso8601String(),
            'expires_at_label' => $this->expires_at?->timezone(config('app.timezone', 'Asia/Jakarta'))->format('d M Y, H:i'),
            'is_expired'       => $this->status === 'pending' && $this->expires_at !== null && $this->expires_at->isPast(),
            'include_extrabed' => (bool) $this->include_extrabed,
            'include_breakfast'=> (bool) $this->include_breakfast,
            'breakfast_included'=> $breakfastIncluded,
            'room_number'      => $this->room?->room_number,
            'room_type'        => $roomType ? [
                'id'           => $roomType->id,
                'code'         => $roomType->code,
                'name'         => $roomType->name,
                'image_url'    => $roomType->image_url,
                'max_capacity' => (int) $roomType->max_capacity,
            ] : null,
            'pricing'          => [
                'room_subtotal'         => $roomSubtotal,
                'extrabed_subtotal'     => $extrabedSubtotal,
                'breakfast_subtotal'    => $breakfastSubtotal,
                'subtotal'              => $subtotal,
                'service_charge_rate'   => ReservationService::SERVICE_CHARGE_RATE,
                'service_charge_amount' => (float) $this->service_charge_amount,
                'tax_amount'            => (float) $this->tax_amount,
                'total_amount'          => (float) $this->total_amount,
            ],
        ];
    }

    private function maskName(string $name): string
    {
        $parts = preg_split('/\s+/', trim($name)) ?: [];

        return collect($parts)
            ->filter()
            ->map(function (string $part) {
                $len = mb_strlen($part);
                if ($len <= 1) {
                    return $part;
                }
                if ($len === 2) {
                    return mb_substr($part, 0, 1) . '*';
                }

                return mb_substr($part, 0, 2) . str_repeat('*', min(4, $len - 2));
            })
            ->implode(' ');
    }
}
