<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFloorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $floorId = $this->route('floor')?->id ?? $this->route('floor');

        return [
            'floor_number' => ['required', 'integer', Rule::unique('floors', 'floor_number')->ignore($floorId)],
            'floor_name'   => ['nullable', 'string', 'max:100'],
            'description'  => ['nullable', 'string'],
        ];
    }
}
