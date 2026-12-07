<?php

namespace App\Notifications;

use App\Models\Reservation;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class WebBookingReceived extends Notification
{
    use Queueable;

    public function __construct(public Reservation $reservation) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        $guestName = $this->reservation->guest?->full_name ?? 'Tamu';
        $roomTypeName = $this->reservation->roomType?->name ?? 'Kamar';

        return [
            'type'             => 'web_booking',
            'reservation_id'   => $this->reservation->id,
            'reservation_code' => $this->reservation->reservation_code,
            'message'          => "Booking web baru {$this->reservation->reservation_code}: {$guestName} ({$roomTypeName})",
            'url'              => route('reservations.show', $this->reservation->id, false),
        ];
    }
}
