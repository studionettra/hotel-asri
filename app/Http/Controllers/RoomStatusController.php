<?php

namespace App\Http\Controllers;

use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RoomStatusController extends Controller
{
    public function update(Request $request, Room $room)
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(array_keys(Room::statusLabel()))],
        ]);

        $room->update(['status' => $validated['status']]);

        return redirect()->back()->with('success', 'Status kamar berhasil diperbarui.');
    }
}
