<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AiCodeBlock extends Model
{
    protected $fillable = [
        'uuid',
        'ai_prompt_id',
        'coding_session_id',
        'developer_id',
        'assignment_id',
        'task_id',
        'block_index',
        'language',
        'original_code',
        'code_hash',
        'provider',
        'model',
    ];

    public function prompt(): BelongsTo
    {
        return $this->belongsTo(AiPrompt::class, 'ai_prompt_id');
    }

    public function codingSession(): BelongsTo
    {
        return $this->belongsTo(CodingSession::class);
    }

    public function developer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'developer_id');
    }

    public function assignment(): BelongsTo
    {
        return $this->belongsTo(Assignment::class);
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function applicationEvents(): HasMany
    {
        return $this->hasMany(CodeApplicationEvent::class);
    }
}
