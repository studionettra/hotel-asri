<?php

namespace App\Http\Requests;

use App\Models\Room;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRoomRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $roomId = $this->route('room')?->id ?? $this->route('room');

        return [
            'room_number'  => ['required', 'string', 'max:20', Rule::unique('rooms', 'room_number')->ignore($roomId)],
            'floor_id'     => ['required', 'exists:floors,id'],
            'room_type_id' => ['required', Rule::exists('room_types', 'id')->whereNull('deleted_at')],
            'status'       => ['required', Rule::in(array_keys(Room::statusLabel()))],
            'notes'        => ['nullable', 'string'],
        ];
    }
}
