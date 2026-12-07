<?php

namespace App\Http\Requests;

use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePublicReservationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('guest.id_type')) {
            $guest = $this->input('guest', []);
            $guest['id_type'] = strtolower((string) ($guest['id_type'] ?? ''));
            $this->merge(['guest' => $guest]);
        }
    }

    public function rules(): array
    {
        $today = now()->toDateString();
        $maxAhead = now()->addDays(365)->toDateString();

        return [
            'website_url'       => ['nullable', 'max:0'],
            'room_type_id'      => ['required', 'integer', 'exists:room_types,id'],
            'check_in'          => ['required', 'date', "after_or_equal:{$today}", "before_or_equal:{$maxAhead}"],
            'check_out'         => ['required', 'date', 'after:check_in'],
            'guests'            => ['required', 'integer', 'min:1', 'max:10'],
            'include_extrabed'  => ['boolean'],
            'include_breakfast' => ['boolean'],
            'special_request'   => ['nullable', 'string', 'max:500'],
            'guest'             => ['required', 'array'],
            'guest.full_name'   => ['required', 'string', 'min:2', 'max:120'],
            'guest.id_type'     => ['required', Rule::in(['ktp', 'passport', 'sim'])],
            'guest.id_number'   => ['required', 'string', 'min:5', 'max:50'],
            'guest.phone'       => ['required', 'string', 'regex:/^[0-9+\-\s()]{8,20}$/'],
            'guest.email'       => ['required', 'email', 'max:150'],
            'guest.address'     => ['nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $checkIn = $this->input('check_in');
            $checkOut = $this->input('check_out');

            if ($checkIn && $checkOut) {
                try {
                    $nights = Carbon::parse($checkIn)->startOfDay()->diffInDays(Carbon::parse($checkOut)->startOfDay());
                    if ($nights > 30) {
                        $validator->errors()->add('check_out', 'Durasi menginap untuk pemesanan online maksimal 30 malam.');
                    }
                } catch (\Throwable) {
                    // Ditangani oleh rule date di atas
                }
            }
        });
    }

    public function messages(): array
    {
        return [
            'website_url.max'       => 'Permintaan tidak valid.',
            'check_in.after_or_equal'=> 'Tanggal check-in minimal hari ini.',
            'check_out.after'       => 'Tanggal check-out harus setelah tanggal check-in.',
            'guest.phone.regex'     => 'Format nomor telepon / WhatsApp tidak valid.',
        ];
    }
}
