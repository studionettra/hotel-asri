<?php

namespace App\Http\Controllers;

use App\Models\Floor;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomType;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AvailabilityController extends Controller
{
    private function resolveDateRange(Request $request): array
    {
        $defaultIn  = now()->toDateString();
        $defaultOut = now()->addDay()->toDateString();

        try {
            $checkIn  = Carbon::parse($request->input('check_in', $defaultIn))->toDateString();
            $checkOut = Carbon::parse($request->input('check_out', $defaultOut))->toDateString();
            if ($checkOut <= $checkIn) {
                $checkOut = Carbon::parse($checkIn)->addDay()->toDateString();
            }
        } catch (\Throwable) {
            $checkIn  = $defaultIn;
            $checkOut = $defaultOut;
        }

        return [$checkIn, $checkOut];
    }

    public function index(Request $request)
    {
        [$checkIn, $checkOut] = $this->resolveDateRange($request);
        $sortBy = $request->input('sort', 'floor');

        $occupiedRoomIds = Reservation::whereIn('status', ['confirmed', 'checked_in'])
            ->where('check_in_date', '<', $checkOut)
            ->where(function ($q) use ($checkIn) {
                $q->where('check_out_date', '>', $checkIn)
                  ->orWhere('status', 'checked_in');
            })
            ->whereNotNull('room_id')
            ->distinct()
            ->pluck('room_id')
            ->toArray();

        $floors = Floor::with([
            'rooms' => function ($q) {
                $q->with(['roomType'])->orderBy('room_number');
            },
        ])->orderBy('floor_number')->get();

        $floors = $floors->map(function ($floor) use ($occupiedRoomIds) {
            $floor->rooms = $floor->rooms->map(function ($room) use ($occupiedRoomIds) {
                $room->is_booked = in_array($room->id, $occupiedRoomIds);
                return $room;
            });
            return $floor;
        });

        $oooCount = Room::whereIn('status', ['ooo', 'oos'])->count();
        $occupiedActiveCount = Room::whereIn('id', $occupiedRoomIds)
            ->whereNotIn('status', ['ooo', 'oos'])
            ->count();

        return Inertia::render('Availability/Index', [
            'floors'   => $floors,
            'filters'  => compact('checkIn', 'checkOut', 'sortBy'),
            'summary'  => [
                'total'     => Room::count(),
                'available' => Room::whereNotIn('id', $occupiedRoomIds)
                                   ->whereNotIn('status', ['ooo', 'oos'])
                                   ->count(),
                'occupied'  => $occupiedActiveCount,
                'ooo'       => $oooCount,
            ],
        ]);
    }

    public function search(Request $request)
    {
        [$checkIn, $checkOut] = $this->resolveDateRange($request);

        $roomTypes = RoomType::withCount([
            'rooms as usable_rooms_count' => fn ($q) => $q->whereNotIn('status', ['ooo', 'oos']),
        ])->orderBy('name')->get();

        $occupiedByType = Reservation::whereIn('status', ['confirmed', 'checked_in'])
            ->where('check_in_date', '<', $checkOut)
            ->where(function ($q) use ($checkIn) {
                $q->where('check_out_date', '>', $checkIn)
                  ->orWhere('status', 'checked_in');
            })
            ->selectRaw('room_type_id, count(*) as occupied_count')
            ->groupBy('room_type_id')
            ->pluck('occupied_count', 'room_type_id');

        $result = $roomTypes->map(function ($rt) use ($occupiedByType) {
            $total    = (int) $rt->usable_rooms_count;
            $occupied = min($total, (int) ($occupiedByType[$rt->id] ?? 0));
            return [
                'id'        => $rt->id,
                'name'      => $rt->name,
                'code'      => $rt->code,
                'total'     => $total,
                'occupied'  => $occupied,
                'available' => max(0, $total - $occupied),
            ];
        });

        return response()->json($result);
    }
}
