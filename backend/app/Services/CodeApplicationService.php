<?php

namespace App\Services;

use App\Models\AiCodeBlock;
use App\Models\CodeApplicationEvent;
use App\Models\CodingSession;
use App\Models\User;

class CodeApplicationService
{
    /**
     * @param  array{operation_id: string, code_block_id: string, start_offset: int, end_offset: int, document_version: int}  $fields
     * @return array{event: CodeApplicationEvent, code_block: AiCodeBlock, created: bool}
     */
    public function record(CodingSession $session, User $developer, array $fields): array
    {
        $codeBlock = AiCodeBlock::query()
            ->where('uuid', $fields['code_block_id'])
            ->where('coding_session_id', $session->id)
            ->where('developer_id', $developer->id)
            ->firstOrFail();

        $event = CodeApplicationEvent::query()->firstOrCreate(
            ['operation_id' => $fields['operation_id']],
            [
                'ai_code_block_id' => $codeBlock->id,
                'coding_session_id' => $session->id,
                'developer_id' => $developer->id,
                'start_offset' => $fields['start_offset'],
                'end_offset' => $fields['end_offset'],
                'document_version' => $fields['document_version'],
                'code_hash' => $codeBlock->code_hash,
                'created_at' => now(),
            ],
        );

        return [
            'event' => $event,
            'code_block' => $codeBlock,
            'created' => $event->wasRecentlyCreated,
        ];
    }
}
