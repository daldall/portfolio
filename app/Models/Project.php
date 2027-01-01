<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    protected $fillable = ['title', 'slug', 'summary', 'description', 'database_engine', 'tech_stack', 'github_url', 'demo_url', 'status_label', 'is_featured', 'is_published', 'sort_order'];

    protected function casts(): array
    {
        return ['tech_stack' => 'array', 'is_featured' => 'boolean', 'is_published' => 'boolean', 'views_count' => 'integer'];
    }

    /** @return HasMany<ProjectImage, $this> */
    public function images(): HasMany
    {
        return $this->hasMany(ProjectImage::class)->orderBy('sort_order');
    }
}
