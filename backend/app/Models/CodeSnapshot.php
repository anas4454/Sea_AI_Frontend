<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CodeSnapshot extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'coding_session_id',
        'developer_id',
        'document_version',
        'snapshot_type',
        'content',
        'content_hash',
        'provenance_ranges',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'document_version' => 'integer',
            'provenance_ranges' => 'array',
            'created_at' => 'datetime',
        ];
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
