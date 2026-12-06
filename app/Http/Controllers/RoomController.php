<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRoomRequest;
use App\Models\Floor;
use App\Models\Room;
use App\Models\RoomType;
use Inertia\Inertia;

class RoomController extends Controller
{
    public function index()
    {
        $rooms = Room::with(['floor', 'roomType'])
            ->orderBy('room_number')
            ->get();

        $floors    = Floor::orderBy('floor_number')->get();
        $roomTypes = RoomType::orderBy('name')->get();

        return Inertia::render('Rooms/Index', compact('rooms', 'floors', 'roomTypes'));
    }

    public function store(StoreRoomRequest $request)
    {
        Room::create($request->validated());

        return back()->with('success', 'Kamar berhasil ditambahkan.');
    }

    public function update(StoreRoomRequest $request, Room $room)
    {
        $room->update($request->validated());

        return back()->with('success', 'Kamar berhasil diperbarui.');
    }

    public function destroy(Room $room)
    {
        $hasActiveCheckIn = $room->checkIns()->whereDoesntHave('checkOut')->exists();
        $hasActiveReservation = $room->reservations()->whereIn('status', ['pending', 'confirmed', 'checked_in'])->exists();

        if ($hasActiveCheckIn || $hasActiveReservation) {
            return back()->with('error', 'Kamar tidak dapat dihapus karena sedang digunakan atau memiliki reservasi aktif.');
        }

        $room->delete();

        return back()->with('success', 'Kamar berhasil dihapus.');
    }
}
