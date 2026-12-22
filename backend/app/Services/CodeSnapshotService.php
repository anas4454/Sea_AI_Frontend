<?php

namespace App\Services;

use App\Models\CodeProvenanceDocument;
use App\Models\CodeSnapshot;
use App\Models\CodingSession;

class CodeSnapshotService
{
    public function captureCheckpoint(CodeProvenanceDocument $document): CodeSnapshot
    {
        return $this->store(
            $document->coding_session_id,
            $document->developer_id,
            $document->document_version,
            'checkpoint',
            $document->content,
            $document->provenance_ranges ?? [],
        );
    }

    public function captureSubmission(CodingSession $session, string $submittedCode): CodeSnapshot
    {
        $document = CodeProvenanceDocument::query()
            ->where('coding_session_id', $session->id)
            ->first();

        $sameContent = $document !== null && $document->content === $submittedCode;
        $ranges = $sameContent
            ? ($document->provenance_ranges ?? [])
            : ($submittedCode === '' ? [] : [[
                'start' => 0,
                'end' => intdiv(strlen(mb_convert_encoding($submittedCode, 'UTF-16LE', 'UTF-8')), 2),
                'classification' => 'unknown',
                'code_block_id' => null,
            ]]);

        return $this->store(
            $session->id,
            $session->developer_id,
            $document?->document_version ?? 1,
            'submitted',
            $submittedCode,
            $ranges,
        );
    }

    private function store(
        int $sessionId,
        int $developerId,
        int $documentVersion,
        string $type,
        string $content,
        array $ranges,
    ): CodeSnapshot {
        return CodeSnapshot::query()->firstOrCreate(
            [
                'coding_session_id' => $sessionId,
                'document_version' => $documentVersion,
                'snapshot_type' => $type,
            ],
            [
                'developer_id' => $developerId,
                'content' => $content,
                'content_hash' => hash('sha256', $content),
                'provenance_ranges' => $ranges,
                'created_at' => now(),
            ],
        );
    }
}
