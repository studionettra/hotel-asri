<?php

namespace App\Http\Controllers;

use App\Models\HousekeepingControlSheet;
use App\Models\Room;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class HousekeepingControlSheetController extends Controller
{
    public function index(Request $request)
    {
        $query = HousekeepingControlSheet::with(['room', 'attendant'])->latest('date')->latest('time_in');

        return Inertia::render('Housekeeping/ControlSheets/Index', [
            'sheets' => $query->paginate(15),
            'rooms'  => Room::orderBy('room_number')->get(['id', 'room_number']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'room_id'        => 'required|exists:rooms,id',
            'date'           => 'required|date',
            'time_in'        => 'nullable|date_format:H:i',
            'time_out'       => 'nullable|date_format:H:i',
            'room_status'    => ['nullable', 'string', Rule::in(array_keys(Room::statusLabel()))],
            'amenities_data' => 'nullable|array',
            'remarks'        => 'nullable|string',
        ]);

        $validated['attendant_id'] = auth()->id();

        DB::transaction(function () use ($validated) {
            HousekeepingControlSheet::create($validated);

            if (! empty($validated['room_status'])) {
                $room = Room::findOrFail($validated['room_id']);
                $room->update(['status' => $validated['room_status']]);
            }
        });

        return redirect()->back()->with('success', 'Laporan Control Sheet berhasil disimpan.');
    }
}
