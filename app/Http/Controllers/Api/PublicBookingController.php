<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePublicReservationRequest;
use App\Http\Resources\PublicReservationResource;
use App\Http\Resources\PublicRoomTypeResource;
use App\Models\HotelSetting;
use App\Models\Reservation;
use App\Models\RoomType;
use App\Models\User;
use App\Notifications\WebBookingReceived;
use App\Services\ReservationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;

class PublicBookingController extends Controller
{
    public function __construct(private ReservationService $service) {}

    public function hotelInfo(): JsonResponse
    {
        return response()->json([
            'data' => [
                'hotel_name'          => HotelSetting::get('hotel_name', 'Hotel Asri Jakarta'),
                'hotel_address'       => HotelSetting::get('hotel_address', ''),
                'hotel_phone'         => HotelSetting::get('hotel_phone', ''),
                'hotel_email'         => HotelSetting::get('hotel_email', ''),
                'hotel_stars'         => (int) HotelSetting::get('hotel_stars', 3),
                'checkin_time'        => HotelSetting::get('checkin_time', '14:00'),
                'checkout_time'       => HotelSetting::get('checkout_time', '12:00'),
                'currency'            => HotelSetting::get('currency', 'IDR'),
                'cancellation_days'   => (int) HotelSetting::get('cancellation_days', 3),
                'booking_hold_hours'  => $this->service->getHoldHours(),
                'tax_rate'            => $this->service->getTaxRate(),
                'service_charge_rate' => ReservationService::SERVICE_CHARGE_RATE,
                'extrabed_price'      => ReservationService::EXTRABED_PRICE,
                'breakfast_price'     => ReservationService::BREAKFAST_PRICE,
            ],
        ]);
    }

    public function roomTypes(): JsonResponse
    {
        $types = RoomType::orderBy('base_price')->get();

        return PublicRoomTypeResource::collection($types)->response();
    }

    public function availability(Request $request): JsonResponse
    {
        $today = now()->toDateString();
        $maxAhead = now()->addDays(365)->toDateString();

        $validated = $request->validate([
            'check_in'  => ['nullable', 'date', "after_or_equal:{$today}", "before_or_equal:{$maxAhead}"],
            'check_out' => ['nullable', 'date', 'after:check_in'],
            'guests'    => ['nullable', 'integer', 'min:1', 'max:10'],
        ]);

        $checkIn = $validated['check_in'] ?? now()->toDateString();
        $checkOut = $validated['check_out'] ?? Carbon::parse($checkIn)->addDay()->toDateString();
        $guests = (int) ($validated['guests'] ?? 1);

        $nights = max(
            1,
            (int) Carbon::parse($checkIn)->startOfDay()->diffInDays(Carbon::parse($checkOut)->startOfDay())
        );

        if ($nights > 30) {
            return response()->json([
                'message' => 'Durasi menginap maksimal 30 malam.',
                'errors'  => ['check_out' => ['Durasi menginap maksimal 30 malam.']],
            ], 422);
        }

        $items = $this->service->getRoomTypesAvailability($checkIn, $checkOut, $guests);

        return response()->json([
            'meta' => [
                'check_in'            => $checkIn,
                'check_out'           => $checkOut,
                'nights'              => $nights,
                'guests'              => $guests,
                'extrabed_price'      => ReservationService::EXTRABED_PRICE,
                'breakfast_price'     => ReservationService::BREAKFAST_PRICE,
                'service_charge_rate' => ReservationService::SERVICE_CHARGE_RATE,
                'tax_rate'            => $this->service->getTaxRate(),
                'booking_hold_hours'  => $this->service->getHoldHours(),
            ],
            'data' => $items->map(function (array $item) use ($request) {
                $rtArray = PublicRoomTypeResource::make($item['room_type'])->resolve($request);

                return [
                    ...$rtArray,
                    'total_rooms'     => $item['total'],
                    'occupied_rooms'  => $item['occupied'],
                    'available_rooms' => $item['available'],
                    'fits_guests'     => $item['fits_guests'],
                    'pricing'         => $item['pricing'],
                ];
            })->values(),
        ]);
    }

    public function store(StorePublicReservationRequest $request): JsonResponse
    {
        $reservation = $this->service->createPublicReservation($request->validated());

        $recipients = User::permission('reservation.view')->get();
        if ($recipients->isNotEmpty()) {
            Notification::send($recipients, new WebBookingReceived($reservation));
        }

        return PublicReservationResource::make($reservation)
            ->response($request)
            ->setStatusCode(201);
    }

    public function show(Request $request, string $reservationCode): JsonResponse
    {
        $validated = $request->validate([
            'contact' => ['required', 'string', 'min:3', 'max:150'],
        ], [
            'contact.required' => 'Masukkan email atau 4 digit terakhir nomor WhatsApp untuk verifikasi.',
        ]);

        $this->service->expirePendingReservations();

        $reservation = Reservation::with(['roomType', 'room', 'guest'])
            ->where('reservation_code', strtoupper(trim($reservationCode)))
            ->first();

        if (! $reservation || ! $reservation->guest) {
            return response()->json([
                'message' => 'Reservasi tidak ditemukan atau data verifikasi tidak cocok.',
            ], 404);
        }

        $contact = strtolower(trim($validated['contact']));
        $guestEmail = strtolower(trim((string) $reservation->guest->email));
        $guestPhoneDigits = preg_replace('/\D/', '', (string) $reservation->guest->phone) ?? '';
        $contactDigits = preg_replace('/\D/', '', $contact) ?? '';

        $emailMatches = $guestEmail !== '' && hash_equals($guestEmail, $contact);
        $phoneMatches = $guestPhoneDigits !== ''
            && strlen($contactDigits) >= 4
            && ($guestPhoneDigits === $contactDigits || str_ends_with($guestPhoneDigits, $contactDigits));

        if (! $emailMatches && ! $phoneMatches) {
            return response()->json([
                'message' => 'Reservasi tidak ditemukan atau data verifikasi tidak cocok.',
            ], 404);
        }

        return PublicReservationResource::make($reservation)->response($request);
    }
}
