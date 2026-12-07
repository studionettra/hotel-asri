<?php

use App\Services\ReservationService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('reservations:expire-pending', function (ReservationService $service) {
    $count = $service->expirePendingReservations();
    $this->info("Expired {$count} pending reservation(s).");
})->purpose('Batalkan reservasi web pending yang melewati batas waktu hold');

Schedule::command('reservations:expire-pending')->everyFiveMinutes();
