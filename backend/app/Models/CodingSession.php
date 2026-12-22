<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CodingSession extends Model
{
    use HasFactory;

    protected $table = 'coding_sessions';

    protected $fillable = [
        'session_code',
        'assignment_id',
        'developer_id',
        'final_code',
        'language',
        'prompts_count',
        'time_taken_seconds',
        'active_coding_seconds',
        'timer_started_at',
        'tests_passed',
        'total_tests',
        'efficiency_score',
        'code_quality_score',
        'accuracy_score',
        'overall_score',
        'scorecard',
        'ai_dependency_score',
        'cyclomatic_complexity',
        'execution_succeeded',
        'execution_cpu_time_ms',
        'execution_memory_bytes',
        'execution_code_hash',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'execution_succeeded' => 'boolean',
            'active_coding_seconds' => 'integer',
            'timer_started_at' => 'datetime',
            'scorecard' => 'array',
        ];
    }

    public function elapsedCodingSeconds(): int
    {
        $elapsedSeconds = $this->active_coding_seconds;

        if ($this->timer_started_at !== null) {
            $elapsedSeconds += max(0, now()->getTimestamp() - $this->timer_started_at->getTimestamp());
        }

        return $elapsedSeconds;
    }

    public function hasCodingTimeExpired(): bool
    {
        $durationSeconds = max(1, (int) ($this->assignment?->task?->benchmark_time_minutes ?? 45)) * 60;

        return $this->elapsedCodingSeconds() >= $durationSeconds;
    }

    public function assignment()
    {
        return $this->belongsTo(Assignment::class);
    }

    public function developer()
    {
        return $this->belongsTo(User::class, 'developer_id');
    }

    public function aiPrompts()
    {
        return $this->hasMany(AiPrompt::class, 'coding_session_id');
    }

    public function aiCodeBlocks(): HasMany
    {
        return $this->hasMany(AiCodeBlock::class, 'coding_session_id');
    }

    public function codeChangeLogs(): HasMany
    {
        return $this->hasMany(CodeChangeLog::class, 'coding_session_id');
    }

    public function codeApplicationEvents(): HasMany
    {
        return $this->hasMany(CodeApplicationEvent::class, 'coding_session_id');
    }

    public function provenanceDocument()
    {
        return $this->hasOne(CodeProvenanceDocument::class, 'coding_session_id');
    }

    public function attributionCorrections(): HasMany
    {
        return $this->hasMany(CodeAttributionCorrection::class, 'coding_session_id');
    }

    public function codeSnapshots(): HasMany
    {
        return $this->hasMany(CodeSnapshot::class, 'coding_session_id');
    }
}
