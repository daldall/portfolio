<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProfileSetting extends Model
{
    protected $fillable = ['avatar_path', 'cv_path', 'cv_original_name', 'cv_downloads_count'];

    protected function casts(): array
    {
        return ['cv_downloads_count' => 'integer'];
    }

    public static function current(): self
    {
        return self::query()->firstOrCreate(['id' => 1], ['cv_downloads_count' => 0]);
    }
}
