<?php

namespace App\Services;

use App\Models\Reservation;
use App\Models\RoomType;

class ReservationService
{
    /**
     * Cek kuota room_type masih tersedia untuk rentang tanggal.
     * Menghitung hanya kamar fisik yang tidak OOO/OOS serta memperhitungkan tamu checked_in yang belum check-out.
     */
    public function checkTypeAvailability(
        int $roomTypeId,
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null
    ): bool {
        $totalRooms = RoomType::findOrFail($roomTypeId)
            ->rooms()
            ->whereNotIn('status', ['ooo', 'oos'])
            ->count();

        $query = Reservation::where('room_type_id', $roomTypeId)
            ->whereIn('status', ['confirmed', 'checked_in'])
            ->where('check_in_date', '<', $checkOut)
            ->where(function ($q) use ($checkIn) {
                $q->where('check_out_date', '>', $checkIn)
                  ->orWhere('status', 'checked_in');
            });

        if ($excludeReservationId) {
            $query->where('id', '!=', $excludeReservationId);
        }

        return ($totalRooms - $query->count()) > 0;
    }

    /**
     * Cek room_id tertentu tidak overlap dengan reservasi aktif lain.
     * Tamu berstatus checked_in dianggap masih menempati kamar meski melewati check_out_date.
     */
    public function checkRoomAvailability(
        int $roomId,
        string $checkIn,
        string $checkOut,
        ?int $excludeReservationId = null
    ): bool {
        $query = Reservation::where('room_id', $roomId)
            ->whereIn('status', ['confirmed', 'checked_in'])
            ->where('check_in_date', '<', $checkOut)
            ->where(function ($q) use ($checkIn) {
                $q->where('check_out_date', '>', $checkIn)
                  ->orWhere('status', 'checked_in');
            });

        if ($excludeReservationId) {
            $query->where('id', '!=', $excludeReservationId);
        }

        return $query->doesntExist();
    }

    public function calculateTotal(int $roomTypeId, string $checkIn, string $checkOut): float
    {
        $nights    = max(1, (int) now()->parse($checkIn)->diffInDays(now()->parse($checkOut)));
        $basePrice = RoomType::findOrFail($roomTypeId)->base_price;

        return $nights * $basePrice;
    }
}
