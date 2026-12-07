<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('room_types', function (Blueprint $table) {
            $table->string('image')->nullable()->after('description');
        });

        $defaultImages = [
            'STD' => '/images/room-types/std.jpg',
            'SUP' => '/images/room-types/sup.jpg',
            'DLX' => '/images/room-types/dlx.jpg',
            'EXC' => '/images/room-types/exc.jpg',
            'SUI' => '/images/room-types/sui.jpg',
        ];

        foreach ($defaultImages as $code => $path) {
            DB::table('room_types')
                ->where('code', $code)
                ->whereNull('image')
                ->update(['image' => $path]);
        }

        if (! DB::table('hotel_settings')->where('key', 'booking_hold_hours')->exists()) {
            DB::table('hotel_settings')->insert([
                'key'        => 'booking_hold_hours',
                'value'      => '6',
                'group'      => 'policy',
                'label'      => 'Batas Hold Booking Web (Jam)',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('room_types', function (Blueprint $table) {
            $table->dropColumn('image');
        });

        DB::table('hotel_settings')->where('key', 'booking_hold_hours')->delete();
    }
};
