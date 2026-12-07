<?php

namespace App\Http\Controllers;

use App\Models\Floor;
use App\Models\Room;
use App\Models\RoomType;
use App\Services\ReservationService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AvailabilityController extends Controller
{
    public function __construct(private ReservationService $service) {}

    private function resolveDateRange(Request $request): array
    {
        $defaultIn = now()->toDateString();
        $defaultOut = now()->addDay()->toDateString();

        try {
            $checkIn = Carbon::parse($request->input('check_in', $defaultIn))->toDateString();
            $checkOut = Carbon::parse($request->input('check_out', $defaultOut))->toDateString();
            if ($checkOut <= $checkIn) {
                $checkOut = Carbon::parse($checkIn)->addDay()->toDateString();
            }
        } catch (\Throwable) {
            $checkIn = $defaultIn;
            $checkOut = $defaultOut;
        }

        return [$checkIn, $checkOut];
    }

    public function index(Request $request)
    {
        $this->service->expirePendingReservations();

        [$checkIn, $checkOut] = $this->resolveDateRange($request);
        $sortBy = $request->input('sort', 'floor');

        $blockingReservations = $this->service->overlappingBlockingQuery($checkIn, $checkOut);

        $occupiedRoomIds = (clone $blockingReservations)
            ->whereNotNull('room_id')
            ->distinct()
            ->pluck('room_id')
            ->toArray();

        $unassignedCounts = (clone $blockingReservations)
            ->whereNull('room_id')
            ->selectRaw('room_type_id, count(*) as total')
            ->groupBy('room_type_id')
            ->pluck('total', 'room_type_id');

        $unassignedByType = RoomType::whereIn('id', $unassignedCounts->keys())
            ->get(['id', 'name', 'code'])
            ->map(fn (RoomType $rt) => [
                'room_type_id' => $rt->id,
                'name'         => $rt->name,
                'code'         => $rt->code,
                'count'        => (int) $unassignedCounts[$rt->id],
            ])
            ->values();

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
            'floors'           => $floors,
            'filters'          => compact('checkIn', 'checkOut', 'sortBy'),
            'unassignedByType' => $unassignedByType,
            'summary'          => [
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

        $result = $this->service->getRoomTypesAvailability($checkIn, $checkOut)->map(function (array $item) {
            $rt = $item['room_type'];

            return [
                'id'        => $rt->id,
                'name'      => $rt->name,
                'code'      => $rt->code,
                'total'     => $item['total'],
                'occupied'  => $item['occupied'],
                'available' => $item['available'],
            ];
        })->values();

        return response()->json($result);
    }
}
