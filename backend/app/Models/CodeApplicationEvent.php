<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CodeApplicationEvent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'operation_id',
        'ai_code_block_id',
        'coding_session_id',
        'developer_id',
        'start_offset',
        'end_offset',
        'document_version',
        'code_hash',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'start_offset' => 'integer',
            'end_offset' => 'integer',
            'document_version' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function codeBlock(): BelongsTo
    {
        return $this->belongsTo(AiCodeBlock::class, 'ai_code_block_id');
    }

    public function codingSession(): BelongsTo
    {
        return $this->belongsTo(CodingSession::class);
    }

    public function developer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'developer_id');
    }
}
