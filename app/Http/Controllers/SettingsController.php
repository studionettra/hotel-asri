<?php

namespace App\Http\Controllers;

use App\Models\HotelSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index()
    {
        return Inertia::render('Settings/Index', [
            'settings' => HotelSetting::orderBy('group')->orderBy('id')->get(),
        ]);
    }

    public function update(Request $request)
    {
        $validated = $request->validate([
            'settings'         => ['required', 'array'],
            'settings.*.key'   => ['required', 'string', 'exists:hotel_settings,key'],
            'settings.*.value' => ['nullable', 'string'],
        ]);

        foreach ($validated['settings'] as $index => $item) {
            if ($item['key'] === 'booking_hold_hours') {
                $val = $item['value'] ?? '';
                if (! ctype_digit((string) $val) || (int) $val < 1 || (int) $val > 168) {
                    return back()->withErrors([
                        "settings.{$index}.value" => 'Batas hold booking harus berupa angka antara 1 sampai 168 jam.',
                    ]);
                }
            }
        }

        DB::transaction(function () use ($validated) {
            foreach ($validated['settings'] as $item) {
                HotelSetting::set($item['key'], $item['value'] ?? '');
            }
        });

        return back()->with('success', 'Pengaturan berhasil disimpan.');
    }
}
