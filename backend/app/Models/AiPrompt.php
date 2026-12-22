<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AiPrompt extends Model
{
   use HasFactory;

    protected $fillable = [
        'coding_session_id',
        'user_prompt',
        'ai_response',
        'guidance_level',
    ];

    public function codingSession() {
        return $this->belongsTo(CodingSession::class, 'coding_session_id');
    }

    public function codeBlocks(): HasMany
    {
        return $this->hasMany(AiCodeBlock::class, 'ai_prompt_id');
    }
}
