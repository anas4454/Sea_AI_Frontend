<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Task extends Model
{
    use HasFactory;

    protected $fillable = [
        'task_code',
        'created_by',
        'title',
        'description',
        'acceptance_criteria',
        'difficulty',
        'priority',
        'language',
        'benchmark_time_minutes',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'acceptance_criteria' => 'array',
        ];
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(Assignment::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
