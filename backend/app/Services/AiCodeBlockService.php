<?php

namespace App\Services;

use App\Models\AiCodeBlock;
use App\Models\AiPrompt;
use App\Models\CodingSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use LogicException;

class AiCodeBlockService
{
    public function __construct(private readonly AiResponseParserService $parser) {}

    /**
     * @return array<int, array{id: string, prompt_id: int, block_index: int, language: string|null, code: string, code_hash: string}>
     */
    public function storeResponse(
        CodingSession $session,
        string $question,
        string $response,
        bool $aiGenerated,
        string $provider,
        ?string $model,
    ): array {
        return DB::transaction(function () use ($session, $question, $response, $aiGenerated, $provider, $model): array {
            $session->loadMissing('assignment.task');
            $assignment = $session->assignment;
            $task = $assignment?->task;

            $prompt = AiPrompt::query()->create([
                'coding_session_id' => $session->id,
                'user_prompt' => $question,
                'ai_response' => $response,
                'guidance_level' => 'Intermediate',
            ]);

            if (! $aiGenerated) {
                return [];
            }
            if ($assignment === null || $task === null) {
                throw new LogicException('An AI response cannot be linked to a missing assignment or task.');
            }

            $codeBlocks = $this->parser->extractCodeBlocks($response);

            return collect($codeBlocks)
                ->values()
                ->map(function (array $block, int $index) use ($session, $assignment, $task, $prompt, $provider, $model): array {
                    $codeHash = hash('sha256', $block['code']);
                    $codeBlock = AiCodeBlock::query()->create([
                        'uuid' => (string) Str::uuid(),
                        'ai_prompt_id' => $prompt->id,
                        'coding_session_id' => $session->id,
                        'developer_id' => $session->developer_id,
                        'assignment_id' => $assignment->id,
                        'task_id' => $task->id,
                        'block_index' => $index,
                        'language' => $block['language'],
                        'original_code' => $block['code'],
                        'code_hash' => $codeHash,
                        'provider' => $provider,
                        'model' => $model,
                    ]);

                    return [
                        'id' => $codeBlock->uuid,
                        'prompt_id' => $prompt->id,
                        'block_index' => $index,
                        'language' => $codeBlock->language,
                        'code' => $codeBlock->original_code,
                        'code_hash' => $codeBlock->code_hash,
                    ];
                })
                ->all();
        });
    }
}
