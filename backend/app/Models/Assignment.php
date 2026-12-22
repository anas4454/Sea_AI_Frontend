<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Explicitly Importing Related Models
use App\Models\Task;
use App\Models\User;
use App\Models\CodingSession;

class Assignment extends Model
{
    use HasFactory;


    protected $fillable = [
        'task_id',
        'developer_id',
        'assigned_by',
        'due_date',
        'assignment_note',
        'status',
    ];


    protected function casts(): array
    {
        return [
            'due_date' => 'datetime',
        ];
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }


    public function developer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'developer_id');
    }


    public function assigner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }

    public function codingSessions(): HasMany
    {
        return $this->hasMany(CodingSession::class);
    }
}
