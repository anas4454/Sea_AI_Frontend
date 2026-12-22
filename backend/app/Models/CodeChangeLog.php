<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CodeChangeLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'operation_id',
        'coding_session_id',
        'developer_id',
        'ai_code_block_id',
        'document_version',
        'start_offset',
        'deleted_length',
        'change_type',
        'source_type',
        'deleted_text',
        'inserted_text',
        'is_undoing',
        'is_redoing',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'document_version' => 'integer',
            'start_offset' => 'integer',
            'deleted_length' => 'integer',
            'is_undoing' => 'boolean',
            'is_redoing' => 'boolean',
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
