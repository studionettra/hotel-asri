<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reservations', function (Blueprint $table) {
            $table->timestamp('expires_at')->nullable()->after('status')->index();
            $table->boolean('include_extrabed')->default(false)->after('special_request');
            $table->boolean('include_breakfast')->default(false)->after('include_extrabed');
            $table->decimal('service_charge_amount', 12, 2)->default(0)->after('include_breakfast');
            $table->decimal('tax_amount', 12, 2)->default(0)->after('service_charge_amount');
        });
    }

    public function down(): void
    {
        Schema::table('reservations', function (Blueprint $table) {
            $table->dropIndex(['expires_at']);
            $table->dropColumn([
                'expires_at',
                'include_extrabed',
                'include_breakfast',
                'service_charge_amount',
                'tax_amount',
            ]);
        });
    }
};
