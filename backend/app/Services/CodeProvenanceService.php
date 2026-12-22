<?php

namespace App\Services;

use App\Models\AiCodeBlock;
use App\Models\CodeAttributionCorrection;
use App\Models\CodeChangeLog;
use App\Models\CodeProvenanceDocument;
use App\Models\CodingSession;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CodeProvenanceService
{
    private const CLASSIFICATIONS = ['ai', 'modified_ai', 'developer', 'unknown'];

    public function __construct(private readonly CodeSnapshotService $snapshots) {}

    public function getOrCreate(CodingSession $session): CodeProvenanceDocument
    {
        $document = CodeProvenanceDocument::query()->firstOrCreate(
            ['coding_session_id' => $session->id],
            [
                'developer_id' => $session->developer_id,
                'content' => $session->final_code ?? '',
                'content_hash' => hash('sha256', $session->final_code ?? ''),
                'document_version' => 1,
                'provenance_ranges' => $this->initialRanges($session->final_code ?? ''),
            ],
        );

        return $document;
    }

    /**
     * @param  array<int, array<string, mixed>>  $changes
     * @return array{document: CodeProvenanceDocument, duplicate_count: int}
     */
    public function recordChanges(
        CodingSession $session,
        User $developer,
        string $content,
        int $editorVersion,
        array $changes,
    ): array {
        return DB::transaction(function () use ($session, $developer, $content, $editorVersion, $changes): array {
            $document = CodeProvenanceDocument::query()
                ->where('coding_session_id', $session->id)
                ->lockForUpdate()
                ->firstOrFail();
            $ranges = $document->provenance_ranges ?? [];
            $currentContent = $document->content;
            $nextRevision = $document->document_version;
            $startingRevision = $nextRevision;
            $duplicateCount = 0;
            $storedDraft = CodingSession::query()
                ->whereKey($session->id)
                ->lockForUpdate()
                ->value('final_code');
            $updateDraft = ($storedDraft ?? '') === $document->content;

            foreach ($changes as $change) {
                $existing = CodeChangeLog::query()
                    ->where('operation_id', $change['operation_id'])
                    ->first();
                if ($existing !== null) {
                    if ($existing->coding_session_id !== $session->id || $existing->developer_id !== $developer->id) {
                        throw ValidationException::withMessages([
                            'changes' => 'An operation ID belongs to another workspace.',
                        ]);
                    }
                    $duplicateCount++;

                    continue;
                }

                $start = $change['start_offset'];
                $deletedText = $change['deleted_text'];
                $insertedText = $change['inserted_text'];
                if ($this->utf16Substring($currentContent, $start, $this->utf16Length($deletedText)) !== $deletedText) {
                    throw ValidationException::withMessages([
                        'changes' => 'The recorded edit does not match the current document. Reload the workspace before syncing.',
                    ]);
                }

                $deletedLength = $this->utf16Length($deletedText);
                $insertedLength = $this->utf16Length($insertedText);
                $end = $start + $deletedLength;
                $overlapsAi = $this->overlapsAi($ranges, $start, $end);
                $source = $change['source_type'];
                $codeBlockId = null;
                $restoredChange = null;
                if ($change['is_redoing'] && $insertedText !== '') {
                    $undoneChange = CodeChangeLog::query()
                        ->where('coding_session_id', $session->id)
                        ->where('deleted_text', $insertedText)
                        ->where('inserted_text', $deletedText)
                        ->where('is_undoing', true)
                        ->latest('id')
                        ->first();
                    if ($undoneChange !== null) {
                        $restoredChange = CodeChangeLog::query()
                            ->where('coding_session_id', $session->id)
                            ->where('deleted_text', $undoneChange->inserted_text)
                            ->where('inserted_text', $undoneChange->deleted_text)
                            ->where('is_undoing', false)
                            ->where('is_redoing', false)
                            ->latest('id')
                            ->first();
                    }
                }

                if ($restoredChange !== null) {
                    $source = $restoredChange->source_type;
                    $codeBlockId = $restoredChange->ai_code_block_id;
                } elseif ($source === 'ai') {
                    $block = AiCodeBlock::query()
                        ->where('uuid', $change['code_block_id'])
                        ->where('coding_session_id', $session->id)
                        ->where('developer_id', $developer->id)
                        ->first();
                    if ($block === null || $block->original_code !== $insertedText) {
                        throw ValidationException::withMessages([
                            'changes' => 'AI-originated edits must match a stored code block for this workspace.',
                        ]);
                    }
                    $codeBlockId = $block->id;
                } elseif ($overlapsAi) {
                    $source = $insertedText !== ''
                        ? 'modified_ai'
                        : $this->classificationAt($ranges, $start, max($end, $start + 1));
                    $codeBlockId = $this->overlappedCodeBlockId($ranges, $start, $end);
                    if ($change['is_undoing'] && $insertedText !== '' && $codeBlockId !== null) {
                        $block = AiCodeBlock::query()->find($codeBlockId);
                        if ($block !== null && str_contains($block->original_code, $insertedText)) {
                            $source = 'ai';
                        }
                    }
                } elseif ($source === 'developer' && ! $change['is_undoing'] && ! $change['is_redoing']) {
                    $source = 'developer';
                }

                $ranges = $this->transformRanges($ranges, $start, $deletedLength, $insertedLength, $source, $codeBlockId);
                $currentContent = $this->utf16Replace($currentContent, $start, $deletedLength, $insertedText);
                $nextRevision++;

                CodeChangeLog::query()->create([
                    'operation_id' => $change['operation_id'],
                    'coding_session_id' => $session->id,
                    'developer_id' => $developer->id,
                    'ai_code_block_id' => $codeBlockId,
                    'document_version' => $editorVersion,
                    'start_offset' => $start,
                    'deleted_length' => $deletedLength,
                    'change_type' => $deletedText === '' ? 'insert' : ($insertedText === '' ? 'delete' : 'replace'),
                    'source_type' => $source,
                    'deleted_text' => $deletedText,
                    'inserted_text' => $insertedText,
                    'is_undoing' => $change['is_undoing'],
                    'is_redoing' => $change['is_redoing'],
                    'created_at' => now(),
                ]);
            }

            if ($currentContent !== $content) {
                throw ValidationException::withMessages([
                    'content' => 'The change batch does not produce the submitted editor content.',
                ]);
            }

            $document->update([
                'content' => $content,
                'content_hash' => hash('sha256', $content),
                'document_version' => $nextRevision,
                'provenance_ranges' => $this->normalizeRanges($ranges, $this->utf16Length($content)),
            ]);
            if ($updateDraft) {
                $session->update(['final_code' => $content]);
            }
            if (intdiv($startingRevision, 25) < intdiv($document->document_version, 25)) {
                $this->snapshots->captureCheckpoint($document);
            }

            return ['document' => $document->refresh(), 'duplicate_count' => $duplicateCount];
        });
    }

    /**
     * @return array{document: CodeProvenanceDocument, correction: CodeAttributionCorrection}
     */
    public function correctAttribution(
        CodingSession $session,
        User $developer,
        int $start,
        int $end,
        string $classification,
        ?string $codeBlockUuid,
        ?string $reason,
        int $expectedVersion,
    ): array {
        if (! in_array($classification, self::CLASSIFICATIONS, true)) {
            throw ValidationException::withMessages(['classification' => 'Select a valid code classification.']);
        }

        return DB::transaction(function () use ($session, $developer, $start, $end, $classification, $codeBlockUuid, $reason, $expectedVersion): array {
            $document = CodeProvenanceDocument::query()
                ->where('coding_session_id', $session->id)
                ->lockForUpdate()
                ->firstOrFail();
            if ($document->document_version !== $expectedVersion) {
                throw ValidationException::withMessages(['document_version' => 'The document changed. Refresh attribution before correcting it.']);
            }
            if ($start >= $end || $end > $this->utf16Length($document->content)) {
                throw ValidationException::withMessages(['range' => 'Select a non-empty range within the current document.']);
            }

            $codeBlock = null;
            if ($classification === 'ai' || $classification === 'modified_ai') {
                $codeBlock = AiCodeBlock::query()
                    ->where('uuid', $codeBlockUuid)
                    ->where('coding_session_id', $session->id)
                    ->where('developer_id', $developer->id)
                    ->first();
                if ($codeBlock === null) {
                    throw ValidationException::withMessages(['code_block_id' => 'Select an AI code block from this workspace.']);
                }
                if ($classification === 'ai' && ! str_contains(
                    $codeBlock->original_code,
                    $this->utf16Substring($document->content, $start, $end - $start),
                )) {
                    throw ValidationException::withMessages(['classification' => 'The selected text does not match the selected original AI code block.']);
                }
            }

            $ranges = $document->provenance_ranges ?? [];
            $previous = $this->classificationAt($ranges, $start, $end);
            $ranges = $this->replaceRange($ranges, $start, $end, $classification, $codeBlock?->id);
            $document->update([
                'document_version' => $document->document_version + 1,
                'provenance_ranges' => $this->normalizeRanges($ranges, $this->utf16Length($document->content)),
            ]);
            $correction = CodeAttributionCorrection::query()->create([
                'coding_session_id' => $session->id,
                'developer_id' => $developer->id,
                'ai_code_block_id' => $codeBlock?->id,
                'document_version' => $document->document_version,
                'start_offset' => $start,
                'end_offset' => $end,
                'selected_code_hash' => hash('sha256', $this->utf16Substring($document->content, $start, $end - $start)),
                'previous_classification' => $previous,
                'new_classification' => $classification,
                'reason' => $reason,
                'created_at' => now(),
            ]);
            if ($document->document_version % 25 === 0) {
                $this->snapshots->captureCheckpoint($document);
            }

            return ['document' => $document->refresh(), 'correction' => $correction];
        });
    }

    private function initialRanges(string $content): array
    {
        return $content === '' ? [] : [[
            'start' => 0,
            'end' => $this->utf16Length($content),
            'classification' => 'unknown',
            'code_block_id' => null,
        ]];
    }

    private function utf16Length(string $value): int
    {
        return intdiv(strlen(mb_convert_encoding($value, 'UTF-16LE', 'UTF-8')), 2);
    }

    private function utf16Substring(string $value, int $offset, int $length): string
    {
        $utf16 = mb_convert_encoding($value, 'UTF-16LE', 'UTF-8');
        $slice = substr($utf16, $offset * 2, $length * 2);

        return mb_convert_encoding($slice, 'UTF-8', 'UTF-16LE');
    }

    private function utf16Replace(string $value, int $offset, int $deletedLength, string $insertedText): string
    {
        $utf16 = mb_convert_encoding($value, 'UTF-16LE', 'UTF-8');
        $updated = substr($utf16, 0, $offset * 2)
            .mb_convert_encoding($insertedText, 'UTF-16LE', 'UTF-8')
            .substr($utf16, ($offset + $deletedLength) * 2);

        return mb_convert_encoding($updated, 'UTF-8', 'UTF-16LE');
    }

    private function overlapsAi(array $ranges, int $start, int $end): bool
    {
        foreach ($ranges as $range) {
            $overlaps = $start === $end
                ? $range['start'] < $start && $range['end'] > $start
                : $range['start'] < $end && $range['end'] > $start;
            if ($overlaps && in_array($range['classification'], ['ai', 'modified_ai'], true)) {
                return true;
            }
        }

        return false;
    }

    private function overlappedCodeBlockId(array $ranges, int $start, int $end): ?int
    {
        foreach ($ranges as $range) {
            $overlaps = $start === $end
                ? $range['start'] < $start && $range['end'] > $start
                : $range['start'] < $end && $range['end'] > $start;
            if ($overlaps && in_array($range['classification'], ['ai', 'modified_ai'], true)) {
                return $range['code_block_id'];
            }
        }

        return null;
    }

    private function transformRanges(array $ranges, int $start, int $deletedLength, int $insertedLength, string $source, ?int $codeBlockId): array
    {
        $end = $start + $deletedLength;
        $delta = $insertedLength - $deletedLength;
        $transformed = [];

        foreach ($ranges as $range) {
            if ($range['end'] <= $start) {
                $transformed[] = $range;

                continue;
            }
            if ($range['start'] >= $end && ($deletedLength > 0 || $range['start'] > $start)) {
                $range['start'] += $delta;
                $range['end'] += $delta;
                $transformed[] = $range;

                continue;
            }
            if ($range['start'] < $start) {
                $left = $range;
                $left['end'] = $start;
                $transformed[] = $left;
            }
            if ($range['end'] > $end) {
                $right = $range;
                $right['start'] = $start + $insertedLength;
                $right['end'] += $delta;
                $transformed[] = $right;
            }
        }

        if ($insertedLength > 0) {
            $transformed[] = [
                'start' => $start,
                'end' => $start + $insertedLength,
                'classification' => $source,
                'code_block_id' => $codeBlockId,
            ];
        }

        return $this->normalizeRanges($transformed);
    }

    private function replaceRange(array $ranges, int $start, int $end, string $classification, ?int $codeBlockId): array
    {
        $replaced = [];
        foreach ($ranges as $range) {
            if ($range['end'] <= $start || $range['start'] >= $end) {
                $replaced[] = $range;

                continue;
            }
            if ($range['start'] < $start) {
                $left = $range;
                $left['end'] = $start;
                $replaced[] = $left;
            }
            if ($range['end'] > $end) {
                $right = $range;
                $right['start'] = $end;
                $replaced[] = $right;
            }
        }
        $replaced[] = [
            'start' => $start,
            'end' => $end,
            'classification' => $classification,
            'code_block_id' => $codeBlockId,
        ];

        return $this->normalizeRanges($replaced);
    }

    private function classificationAt(array $ranges, int $start, int $end): string
    {
        $classes = [];
        foreach ($ranges as $range) {
            if ($range['start'] < $end && $range['end'] > $start) {
                $classes[$range['classification']] = true;
            }
        }

        return count($classes) === 1 ? (string) array_key_first($classes) : 'mixed';
    }

    private function normalizeRanges(array $ranges, ?int $contentLength = null): array
    {
        usort($ranges, static fn (array $left, array $right): int => $left['start'] <=> $right['start']);
        $normalized = [];
        foreach ($ranges as $range) {
            $range['start'] = max(0, (int) $range['start']);
            $range['end'] = min($contentLength ?? PHP_INT_MAX, (int) $range['end']);
            if ($range['start'] >= $range['end']) {
                continue;
            }
            $lastIndex = count($normalized) - 1;
            if (
                $lastIndex >= 0
                && $normalized[$lastIndex]['end'] === $range['start']
                && $normalized[$lastIndex]['classification'] === $range['classification']
                && $normalized[$lastIndex]['code_block_id'] === $range['code_block_id']
            ) {
                $normalized[$lastIndex]['end'] = $range['end'];
            } else {
                $normalized[] = $range;
            }
        }

        return $normalized;
    }
}
