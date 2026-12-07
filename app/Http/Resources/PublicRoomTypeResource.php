<?php

namespace App\Http\Resources;

use App\Models\RoomType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin RoomType */
class PublicRoomTypeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                 => $this->id,
            'code'               => $this->code,
            'name'               => $this->name,
            'description'        => $this->description,
            'image_url'          => $this->image_url,
            'facilities'         => $this->facilities ?? [],
            'max_capacity'       => (int) $this->max_capacity,
            'base_price'         => (float) $this->base_price,
            'breakfast_included' => $this->hasIncludedBreakfast(),
        ];
    }
}
