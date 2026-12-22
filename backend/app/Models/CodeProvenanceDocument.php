<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CodeProvenanceDocument extends Model
{
    protected $fillable = [
        'coding_session_id',
        'developer_id',
        'content',
        'content_hash',
        'document_version',
        'provenance_ranges',
    ];

    protected function casts(): array
    {
        return [
            'document_version' => 'integer',
            'provenance_ranges' => 'array',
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
