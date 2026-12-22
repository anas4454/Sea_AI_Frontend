<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CodeAttributionCorrection extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'coding_session_id',
        'developer_id',
        'ai_code_block_id',
        'document_version',
        'start_offset',
        'end_offset',
        'selected_code_hash',
        'previous_classification',
        'new_classification',
        'reason',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'document_version' => 'integer',
            'start_offset' => 'integer',
            'end_offset' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function codingSession(): BelongsTo
    {
        return $this->belongsTo(CodingSession::class);
    }

    public function codeBlock(): BelongsTo
    {
        return $this->belongsTo(AiCodeBlock::class, 'ai_code_block_id');
    }
}
