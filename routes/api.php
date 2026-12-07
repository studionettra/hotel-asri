<?php

use App\Http\Controllers\Api\PublicBookingController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.v1.')->middleware('nocache')->group(function (): void {
    Route::get('hotel-info', [PublicBookingController::class, 'hotelInfo'])
        ->middleware('throttle:60,1')
        ->name('hotel-info');

    Route::get('room-types', [PublicBookingController::class, 'roomTypes'])
        ->middleware('throttle:60,1')
        ->name('room-types');

    Route::get('availability', [PublicBookingController::class, 'availability'])
        ->middleware('throttle:60,1')
        ->name('availability');

    Route::post('reservations', [PublicBookingController::class, 'store'])
        ->middleware('throttle:5,1')
        ->name('reservations.store');

    Route::get('reservations/{reservation_code}', [PublicBookingController::class, 'show'])
        ->where('reservation_code', '[A-Za-z0-9\-_]{5,40}')
        ->middleware('throttle:20,1')
        ->name('reservations.show');
});
