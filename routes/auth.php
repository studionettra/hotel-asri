<?php

use App\Http\Controllers\AuthController;
use Illuminate\Support\Facades\Route;

Route::middleware('nocache')->group(function () {
    Route::get('/', [AuthController::class, 'create'])->name('login');
    Route::get('login', fn () => redirect()->route('login'));

    Route::middleware('guest')->group(function () {
        Route::post('login', [AuthController::class, 'store'])
            ->middleware('throttle:10,1')
            ->name('login.store');
    });

    Route::post('logout', [AuthController::class, 'destroy'])
        ->middleware('auth')
        ->name('logout');
});
