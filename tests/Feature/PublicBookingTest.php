<?php

use App\Models\Floor;
use App\Models\GuestFolio;
use App\Models\HousekeepingTask;
use App\Models\Reservation;
use App\Models\Room;
use App\Models\RoomType;
use App\Models\User;
use App\Services\ReservationService;
use Database\Seeders\FloorSeeder;
use Database\Seeders\HotelSettingSeeder;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\RoomTypeSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        HotelSettingSeeder::class,
        RoomTypeSeeder::class,
        FloorSeeder::class,
        UserSeeder::class,
    ]);
});

test('public booking page and hotel info api work without leaking smtp settings', function () {
    $this->get('/booking')
        ->assertStatus(200)
        ->assertHeader('Pragma', 'no-cache');

    $response = $this->getJson('/api/v1/hotel-info')
        ->assertStatus(200)
        ->assertJsonPath('data.booking_hold_hours', 6)
        ->assertJsonPath('data.service_charge_rate', 10);

    expect($response->json('data'))->not->toHaveKey('smtp_host');
});

test('public reservation holds quota, blocks concurrent overbooking, and syncs to fo check-in', function () {
    $stdType = RoomType::where('code', 'STD')->firstOrFail();
    $floor = Floor::firstOrFail();
    $room = Room::create([
        'room_number'  => '101',
        'room_type_id' => $stdType->id,
        'floor_id'     => $floor->id,
        'status'       => 'vc',
    ]);

    $checkIn = now()->addDays(2)->toDateString();
    $checkOut = now()->addDays(4)->toDateString();

    $createPayload = [
        'room_type_id'      => $stdType->id,
        'check_in'          => $checkIn,
        'check_out'         => $checkOut,
        'guests'            => 2,
        'include_extrabed'  => true,
        'include_breakfast' => true,
        'guest'             => [
            'full_name' => 'Budi Santoso',
            'id_type'   => 'ktp',
            'id_number' => '3175091234560001',
            'phone'     => '081234567890',
            'email'     => 'budi@example.com',
        ],
    ];

    $created = $this->postJson('/api/v1/reservations', $createPayload)
        ->assertStatus(201)
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.pricing.total_amount', 1936000);

    $code = $created->json('data.reservation_code');

    // Second concurrent booking for last STD room must return 409 Conflict
    $this->postJson('/api/v1/reservations', [
        ...$createPayload,
        'guest' => [
            'full_name' => 'Siti Aminah',
            'id_type'   => 'ktp',
            'id_number' => '3175091234560002',
            'phone'     => '081299998888',
            'email'     => 'siti@example.com',
        ],
    ])->assertStatus(409);

    // Status lookup requires matching contact
    $this->getJson("/api/v1/reservations/{$code}?contact=0000")->assertStatus(404);
    $this->getJson("/api/v1/reservations/{$code}?contact=7890")
        ->assertStatus(200)
        ->assertJsonPath('data.reservation_code', $code);

    // FO confirms pending reservation -> confirmed & clears expires_at
    $foUser = User::permission('reservation.update')->firstOrFail();
    $reservation = Reservation::where('reservation_code', $code)->firstOrFail();

    $this->actingAs($foUser)
        ->patch(route('reservations.confirm', $reservation->id))
        ->assertRedirect();

    $reservation->refresh();
    expect($reservation->status)->toBe('confirmed');
    expect($reservation->expires_at)->toBeNull();

    // FO checks in -> folio total_charges matches 1,936,000 and Housekeeping extrabed task exists
    $this->actingAs($foUser)
        ->post(route('checkins.store'), [
            'reservation_id' => $reservation->id,
            'room_id'        => $room->id,
            'deposit_amount' => 0,
        ])
        ->assertRedirect(route('reservations.index'));

    $folio = GuestFolio::first();
    expect((float) $folio->total_charges)->toBe(1936000.0);
    expect(HousekeepingTask::where('task_type', 'extrabed')->exists())->toBeTrue();
});

test('expired pending reservations automatically release room quota', function () {
    $dlxType = RoomType::where('code', 'DLX')->firstOrFail();
    $floor = Floor::firstOrFail();
    Room::create([
        'room_number'  => '201',
        'room_type_id' => $dlxType->id,
        'floor_id'     => $floor->id,
        'status'       => 'vc',
    ]);

    $checkIn = now()->addDays(3)->toDateString();
    $checkOut = now()->addDays(5)->toDateString();

    $service = app(ReservationService::class);
    $reservation = $service->createPublicReservation([
        'room_type_id' => $dlxType->id,
        'check_in'     => $checkIn,
        'check_out'    => $checkOut,
        'guests'       => 2,
        'guest'        => [
            'full_name' => 'Andi Wijaya',
            'id_type'   => 'ktp',
            'id_number' => '3175091234560055',
            'phone'     => '081355556666',
            'email'     => 'andi@example.com',
        ],
    ]);

    expect($service->getAvailableQuotaForType($dlxType->id, $checkIn, $checkOut))->toBe(0);

    $reservation->update(['expires_at' => now()->subMinute()]);
    expect($service->expirePendingReservations())->toBe(1);
    expect($service->getAvailableQuotaForType($dlxType->id, $checkIn, $checkOut))->toBe(1);
});
