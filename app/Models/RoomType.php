<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class RoomType extends Model
{
    use SoftDeletes;

    protected $fillable = ['code', 'name', 'description', 'image', 'facilities', 'max_capacity', 'base_price'];

    protected function casts(): array
    {
        return ['facilities' => 'array'];
    }

    public function hasIncludedBreakfast(): bool
    {
        $hasFacility = collect($this->facilities ?? [])->contains(function ($facility) {
            $lower = strtolower((string) $facility);
            return str_contains($lower, 'breakfast') || str_contains($lower, 'sarapan');
        });

        return $hasFacility || str_contains(strtolower((string) $this->name), 'breakfast');
    }

    public function getImageUrlAttribute(): ?string
    {
        if (! $this->image) {
            return null;
        }

        if (str_starts_with($this->image, 'http://') || str_starts_with($this->image, 'https://') || str_starts_with($this->image, '/')) {
            return $this->image;
        }

        return '/' . ltrim($this->image, '/');
    }

    public function rooms()
    {
        return $this->hasMany(Room::class);
    }

    public function reservations()
    {
        return $this->hasMany(Reservation::class);
    }
}
