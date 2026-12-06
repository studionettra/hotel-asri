<?php

namespace App\Http\Controllers;

use App\Models\CheckIn;
use App\Models\CheckOut;
use App\Models\FnbOrder;
use App\Models\HousekeepingTask;
use App\Models\LaundryItem;
use App\Models\Payment;
use App\Models\Reservation;
use App\Models\Room;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $defaultFrom = now()->startOfMonth()->toDateString();
        $defaultTo   = now()->toDateString();

        try {
            $from = Carbon::parse($request->input('from', $defaultFrom))->toDateString();
            $to   = Carbon::parse($request->input('to', $defaultTo))->toDateString();
            if ($to < $from) {
                [$from, $to] = [$to, $from];
            }
        } catch (\Throwable) {
            $from = $defaultFrom;
            $to   = $defaultTo;
        }

        return Inertia::render('Reports/Index', [
            'filters'      => compact('from', 'to'),
            'occupancy'    => $this->occupancyReport($from, $to),
            'revenue'      => $this->revenueReport($from, $to),
            'housekeeping' => $this->housekeepingReport($from, $to),
            'fnb'          => $this->fnbReport($from, $to),
        ]);
    }

    private function occupancyReport(string $from, string $to): array
    {
        $totalRooms = Room::count();
        $startDate  = Carbon::parse($from)->startOfDay();
        $endDate    = Carbon::parse($to)->startOfDay();
        $days       = max(1, (int) $startDate->diffInDays($endDate) + 1);

        $checkIns = CheckIn::whereBetween('check_in_time', [$from . ' 00:00:00', $to . ' 23:59:59'])
            ->whereHas('reservation', fn ($q) => $q->whereIn('status', ['checked_in', 'checked_out']))
            ->count();

        $checkedOut = CheckOut::whereBetween('check_out_time', [$from . ' 00:00:00', $to . ' 23:59:59'])->count();

        // Count actual occupied room-nights across each day in the selected window
        $occupiedRoomNights = 0;
        if ($totalRooms > 0) {
            $activeReservations = Reservation::whereIn('status', ['checked_in', 'checked_out'])
                ->whereDate('check_in_date', '<=', $to)
                ->whereDate('check_out_date', '>', $from)
                ->get(['check_in_date', 'check_out_date']);

            foreach ($activeReservations as $res) {
                $resIn  = Carbon::parse($res->check_in_date)->startOfDay();
                $resOut = Carbon::parse($res->check_out_date)->startOfDay();
                $overlapStart = $resIn->gt($startDate) ? $resIn : $startDate;
                $overlapEnd   = $resOut->lt($endDate->copy()->addDay()) ? $resOut : $endDate->copy()->addDay();
                if ($overlapEnd->gt($overlapStart)) {
                    $occupiedRoomNights += $overlapStart->diffInDays($overlapEnd);
                }
            }
        }

        $rate = $totalRooms * $days > 0
            ? min(100, round(($occupiedRoomNights / ($totalRooms * $days)) * 100, 1))
            : 0;

        $byStatus = Room::select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status');

        return [
            'total_rooms'    => $totalRooms,
            'check_ins'      => $checkIns,
            'check_outs'     => $checkedOut,
            'occupancy_rate' => $rate,
            'by_status'      => $byStatus,
        ];
    }

    private function revenueReport(string $from, string $to): array
    {
        $fromStart = $from . ' 00:00:00';
        $toEnd     = $to . ' 23:59:59';

        $payments = Payment::whereBetween('payment_date', [$fromStart, $toEnd])
            ->whereIn('payment_type', ['payment', 'deposit'])
            ->select('payment_method', DB::raw('sum(amount) as total'))
            ->groupBy('payment_method')
            ->pluck('total', 'payment_method');

        $deposits = Payment::whereBetween('payment_date', [$fromStart, $toEnd])
            ->where('payment_type', 'deposit')
            ->sum('amount');

        $refunds = Payment::whereBetween('payment_date', [$fromStart, $toEnd])
            ->where('payment_type', 'refund')
            ->sum('amount');

        $fnbRevenue = FnbOrder::whereBetween('created_at', [$fromStart, $toEnd])
            ->where('status', 'completed')
            ->sum('total');

        // Direct F&B revenue (exclude room_charge which is already collected via GuestFolio Payments)
        $directFnbRevenue = FnbOrder::whereBetween('created_at', [$fromStart, $toEnd])
            ->where('status', 'completed')
            ->where(fn ($q) => $q->whereNull('payment_method')->orWhere('payment_method', '!=', 'room_charge'))
            ->sum('total');

        $laundryRevenue = LaundryItem::whereBetween('created_at', [$fromStart, $toEnd])
            ->where('status', 'delivered')
            ->sum('total_price');

        $totalRevenue = ($payments->sum() - (float) $refunds) + (float) $directFnbRevenue;

        return [
            'by_method'       => $payments,
            'deposits'        => (float) $deposits,
            'refunds'         => (float) $refunds,
            'fnb_revenue'     => (float) $fnbRevenue,
            'laundry_revenue' => (float) $laundryRevenue,
            'total'           => (float) $totalRevenue,
        ];
    }

    private function housekeepingReport(string $from, string $to): array
    {
        $fromStart = $from . ' 00:00:00';
        $toEnd     = $to . ' 23:59:59';

        $tasks = HousekeepingTask::whereBetween('created_at', [$fromStart, $toEnd])
            ->select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status');

        $total     = $tasks->sum();
        $completed = $tasks->get('completed', 0);
        $rate      = $total > 0 ? round(($completed / $total) * 100, 1) : 0;

        $byType = HousekeepingTask::whereBetween('created_at', [$fromStart, $toEnd])
            ->select('task_type', DB::raw('count(*) as count'))
            ->groupBy('task_type')
            ->pluck('count', 'task_type');

        $laundry = LaundryItem::whereBetween('created_at', [$fromStart, $toEnd])
            ->select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status');

        return [
            'tasks_total'       => $total,
            'tasks_completed'   => $completed,
            'completion_rate'   => $rate,
            'by_status'         => $tasks,
            'by_type'           => $byType,
            'laundry_by_status' => $laundry,
        ];
    }

    private function fnbReport(string $from, string $to): array
    {
        $fromStart = $from . ' 00:00:00';
        $toEnd     = $to . ' 23:59:59';

        $orders = FnbOrder::whereBetween('created_at', [$fromStart, $toEnd]);

        $byType = (clone $orders)
            ->select(
                'order_type',
                DB::raw('count(*) as count'),
                DB::raw("sum(case when status != 'cancelled' then total else 0 end) as revenue")
            )
            ->groupBy('order_type')
            ->get()
            ->keyBy('order_type');

        $byStatus = (clone $orders)
            ->select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status');

        $topItems = DB::table('fnb_order_items')
            ->join('fnb_orders', 'fnb_orders.id', '=', 'fnb_order_items.order_id')
            ->join('menu_items', 'menu_items.id', '=', 'fnb_order_items.menu_item_id')
            ->whereNull('fnb_orders.deleted_at')
            ->where('fnb_orders.status', '!=', 'cancelled')
            ->whereBetween('fnb_orders.created_at', [$fromStart, $toEnd])
            ->select('menu_items.name', DB::raw('sum(fnb_order_items.quantity) as total_qty'), DB::raw('sum(fnb_order_items.subtotal) as revenue'))
            ->groupBy('menu_items.id', 'menu_items.name')
            ->orderByDesc('total_qty')
            ->limit(10)
            ->get();

        return [
            'total_orders'  => (clone $orders)->count(),
            'total_revenue' => (float) (clone $orders)->where('status', 'completed')->sum('total'),
            'by_type'       => $byType,
            'by_status'     => $byStatus,
            'top_items'     => $topItems,
        ];
    }
}
