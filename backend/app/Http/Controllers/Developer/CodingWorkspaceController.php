<?php

namespace App\Http\Controllers\Developer;

use App\Http\Controllers\Controller;
use App\Models\AiPrompt;
use App\Models\Assignment;
use App\Models\CodeChangeLog;
use App\Models\CodingSession;
use App\Services\CodeApplicationService;
use App\Services\CodeProvenanceService;
use App\Services\CodeReviewService;
use App\Services\CodeSnapshotService;
use App\Services\Judge0ExecutionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class CodingWorkspaceController extends Controller
{
    public function startSession(Request $request): JsonResponse
    {
        $fields = $request->validate([
            'assignment_id' => ['required', 'integer', 'exists:assignments,id'],
        ]);

        $assignment = Assignment::with('task')
            ->where('developer_id', $request->user()->id)
            ->findOrFail($fields['assignment_id']);

        if ($assignment->status === 'completed') {
            return response()->json(['success' => false, 'message' => 'This assignment has already been completed.'], 409);
        }

        $session = DB::transaction(function () use ($assignment, $request): CodingSession {
            $session = CodingSession::query()
                ->where('assignment_id', $assignment->id)
                ->where('developer_id', $request->user()->id)
                ->where('status', 'active')
                ->latest('id')
                ->first();

            if ($session === null) {
                $session = CodingSession::query()->create([
                    'session_code' => 'S-'.Str::upper(Str::random(8)),
                    'assignment_id' => $assignment->id,
                    'developer_id' => $request->user()->id,
                    'status' => 'active',
                    'timer_started_at' => now(),
                    'language' => $assignment->task?->language,
                ]);
            } elseif ($session->timer_started_at === null) {
                $session->update(['timer_started_at' => now()]);
            }

            return $session->load('assignment.task');
        });

        return response()->json([
            'success' => true,
            'data' => $this->workspaceSessionPayload($session),
        ]);
    }

    public function pauseSession(Request $request, int $id): JsonResponse
    {
        $session = $this->activeSession($request, $id)->load('assignment.task');
        $durationSeconds = max(1, (int) ($session->assignment?->task?->benchmark_time_minutes ?? 45)) * 60;
        $elapsedSeconds = min($durationSeconds, $session->elapsedCodingSeconds());

        $session->update([
            'active_coding_seconds' => $elapsedSeconds,
            'timer_started_at' => null,
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $session->id,
                'status' => $session->status,
                'remaining_seconds' => max(0, $durationSeconds - $elapsedSeconds),
            ],
        ]);
    }

    public function resumeSession(Request $request, int $id): JsonResponse
    {
        $session = $this->activeSession($request, $id)->load('assignment.task');
        $remainingSeconds = $this->remainingSeconds($session);

        if ($remainingSeconds === 0) {
            return response()->json(['success' => false, 'message' => 'The task time limit has expired.'], 409);
        }

        if ($session->timer_started_at === null) {
            $session->update(['timer_started_at' => now()]);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $session->id,
                'status' => $session->status,
                'remaining_seconds' => $remainingSeconds,
            ],
        ]);
    }

    public function saveDraft(Request $request, int $id): JsonResponse
    {
        $fields = $request->validate([
            'code' => ['present', 'string', 'max:100000'],
            'language' => ['required', 'string', 'max:30'],
        ]);

        $session = $this->activeSession($request, $id);
        $session->update([
            'final_code' => $fields['code'],
            'language' => $fields['language'],
        ]);

        return response()->json(['success' => true, 'message' => 'Draft saved.']);
    }

    public function getProvenance(Request $request, int $id, CodeProvenanceService $provenanceService): JsonResponse
    {
        $session = $this->activeSession($request, $id);
        $document = $provenanceService->getOrCreate($session);
        $codeBlocks = $session->aiCodeBlocks()
            ->with('prompt:id,user_prompt,created_at')
            ->orderBy('id')
            ->get(['id', 'uuid', 'language', 'original_code', 'ai_prompt_id', 'created_at'])
            ->map(static fn ($block): array => [
                'id' => $block->uuid,
                'language' => $block->language,
                'code' => $block->original_code,
                'prompt' => $block->prompt?->user_prompt,
                'created_at' => $block->created_at,
            ]);

        return response()->json([
            'success' => true,
            'data' => [
                'content' => $document->content,
                'content_hash' => $document->content_hash,
                'document_version' => $document->document_version,
                'ranges' => $document->provenance_ranges,
                'code_blocks' => $codeBlocks,
            ],
        ]);
    }

    public function codeChangeOperationStatus(Request $request, int $id): JsonResponse
    {
        $fields = $request->validate([
            'operation_ids' => ['required', 'array', 'min:1', 'max:500'],
            'operation_ids.*' => ['required', 'uuid'],
        ]);
        $session = $this->activeSession($request, $id);
        $knownOperationIds = CodeChangeLog::query()
            ->where('coding_session_id', $session->id)
            ->whereIn('operation_id', $fields['operation_ids'])
            ->pluck('operation_id')
            ->all();

        return response()->json(['success' => true, 'data' => ['known_operation_ids' => $knownOperationIds]]);
    }

    public function recordCodeChanges(Request $request, int $id, CodeProvenanceService $provenanceService): JsonResponse
    {
        $fields = $request->validate([
            'content' => ['present', 'nullable', 'string', 'max:100000'],
            'editor_version' => ['required', 'integer', 'min:1'],
            'changes' => ['required', 'array', 'min:1', 'max:100'],
            'changes.*.operation_id' => ['required', 'uuid'],
            'changes.*.start_offset' => ['required', 'integer', 'min:0'],
            'changes.*.deleted_text' => ['present', 'nullable', 'string', 'max:100000'],
            'changes.*.inserted_text' => ['present', 'nullable', 'string', 'max:100000'],
            'changes.*.source_type' => ['required', 'in:ai,modified_ai,developer,unknown'],
            'changes.*.code_block_id' => ['nullable', 'uuid'],
            'changes.*.is_undoing' => ['sometimes', 'boolean'],
            'changes.*.is_redoing' => ['sometimes', 'boolean'],
        ]);

        $fields['content'] = $fields['content'] ?? '';
        foreach ($fields['changes'] as &$change) {
            $change['deleted_text'] = $change['deleted_text'] ?? '';
            $change['inserted_text'] = $change['inserted_text'] ?? '';
            $change['is_undoing'] = $change['is_undoing'] ?? false;
            $change['is_redoing'] = $change['is_redoing'] ?? false;
            if ($change['source_type'] === 'ai' && empty($change['code_block_id'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'An AI code block reference is required for AI-originated changes.',
                ], 422);
            }
        }
        unset($change);

        $session = $this->activeSession($request, $id);
        $result = $provenanceService->recordChanges(
            $session,
            $request->user(),
            $fields['content'],
            $fields['editor_version'],
            $fields['changes'],
        );

        return response()->json([
            'success' => true,
            'data' => [
                'content_hash' => $result['document']->content_hash,
                'document_version' => $result['document']->document_version,
                'ranges' => $result['document']->provenance_ranges,
                'duplicate_count' => $result['duplicate_count'],
            ],
        ]);
    }

    public function correctAttribution(Request $request, int $id, CodeProvenanceService $provenanceService): JsonResponse
    {
        $fields = $request->validate([
            'start_offset' => ['required', 'integer', 'min:0'],
            'end_offset' => ['required', 'integer', 'min:1'],
            'classification' => ['required', 'in:ai,modified_ai,developer,unknown'],
            'code_block_id' => ['nullable', 'uuid'],
            'reason' => ['nullable', 'string', 'max:500'],
            'document_version' => ['required', 'integer', 'min:1'],
        ]);

        $session = $this->activeSession($request, $id);
        $result = $provenanceService->correctAttribution(
            $session,
            $request->user(),
            $fields['start_offset'],
            $fields['end_offset'],
            $fields['classification'],
            $fields['code_block_id'] ?? null,
            $fields['reason'] ?? null,
            $fields['document_version'],
        );

        return response()->json([
            'success' => true,
            'data' => [
                'correction_id' => $result['correction']->id,
                'document_version' => $result['document']->document_version,
                'ranges' => $result['document']->provenance_ranges,
                'previous_classification' => $result['correction']->previous_classification,
                'classification' => $result['correction']->new_classification,
            ],
        ], 201);
    }

    public function recordCodeApplication(
        Request $request,
        int $id,
        CodeApplicationService $codeApplicationService,
    ): JsonResponse {
        $fields = $request->validate([
            'operation_id' => ['required', 'uuid'],
            'code_block_id' => ['required', 'uuid'],
            'start_offset' => ['required', 'integer', 'min:0'],
            'end_offset' => ['required', 'integer', 'min:0'],
            'document_version' => ['required', 'integer', 'min:1'],
        ]);

        if ($fields['end_offset'] < $fields['start_offset']) {
            return response()->json([
                'success' => false,
                'message' => 'The code application range is invalid.',
            ], 422);
        }

        $session = $this->activeSession($request, $id);
        $result = $codeApplicationService->record($session, $request->user(), $fields);
        $event = $result['event'];
        $codeBlock = $result['code_block'];

        if (! $result['created'] && (
            $event->ai_code_block_id !== $codeBlock->id
            || $event->coding_session_id !== $session->id
            || $event->developer_id !== $request->user()->id
            || $event->start_offset !== $fields['start_offset']
            || $event->end_offset !== $fields['end_offset']
            || $event->document_version !== $fields['document_version']
        )) {
            return response()->json([
                'success' => false,
                'message' => 'This operation ID was already used for a different code application.',
            ], 409);
        }

        return response()->json([
            'success' => true,
            'duplicate' => ! $result['created'],
            'data' => [
                'id' => $event->id,
                'operation_id' => $event->operation_id,
                'code_block_id' => $codeBlock->uuid,
                'start_offset' => $event->start_offset,
                'end_offset' => $event->end_offset,
                'document_version' => $event->document_version,
                'applied_at' => $event->created_at,
            ],
        ], $result['created'] ? 201 : 200);
    }

    public function executeCode(
        Request $request,
        Judge0ExecutionService $executionService,
    ): JsonResponse {
        $fields = $request->validate([
            'session_id' => ['required', 'integer', 'exists:coding_sessions,id'],
            'code' => ['required', 'string', 'max:100000'],
            'language' => ['required', 'string', 'max:30'],
            'stdin' => ['nullable', 'string', 'max:10000'],
        ]);

        $session = $this->activeSession($request, $fields['session_id']);

        try {
            $execution = $executionService->execute(
                $fields['language'],
                $fields['code'],
                $fields['stdin'] ?? '',
            );
        } catch (RuntimeException $exception) {
            $status = $exception->getCode();
            $status = $status >= 400 && $status <= 599 ? $status : 500;

            return response()->json([
                'success' => false,
                'message' => $exception->getMessage(),
            ], $status);
        }

        $session->update([
            'final_code' => $fields['code'],
            'language' => $fields['language'],
            'execution_succeeded' => $execution['is_success'],
            'execution_cpu_time_ms' => $execution['execution_time_ms'],
            'execution_memory_bytes' => $execution['memory_kb'] === null
                ? null
                : $execution['memory_kb'] * 1024,
            'execution_code_hash' => hash('sha256', $fields['code']),
        ]);

        return response()->json([
            'success' => true,
            'output' => $execution['output'],
            'execution_succeeded' => $execution['is_success'],
            'execution_time_ms' => $execution['execution_time_ms'],
            'memory_bytes' => $session->execution_memory_bytes,
            'data' => $execution,
        ]);
    }

    public function submitSession(
        Request $request,
        CodeReviewService $codeReview,
        CodeSnapshotService $codeSnapshots,
    ): JsonResponse {
        $fields = $request->validate([
            'session_id' => ['required', 'integer', 'exists:coding_sessions,id'],
            'code' => ['present', 'string', 'max:100000'],
            'language' => ['required', 'string', 'max:30'],
            'is_time_up' => ['sometimes', 'boolean'],
        ]);

        $session = $this->activeSession($request, $fields['session_id'])->load('assignment.task');
        $assignment = $session->assignment;
        $task = $assignment?->task;
        $durationSeconds = max(1, (int) ($task?->benchmark_time_minutes ?? 45)) * 60;
        $elapsedSeconds = min($durationSeconds, $session->elapsedCodingSeconds());
        $timeUp = ($fields['is_time_up'] ?? false) || $elapsedSeconds >= $durationSeconds;
        $promptCount = AiPrompt::query()->where('coding_session_id', $session->id)->count();

        $scorecard = $codeReview->review(
            $fields['code'],
            $fields['language'],
            $task?->only(['title', 'description', 'acceptance_criteria', 'difficulty']) ?? [],
            $promptCount,
            $elapsedSeconds,
            $durationSeconds,
            $timeUp,
        );
        $executionMatchesSubmission = $session->execution_code_hash === hash('sha256', $fields['code']);

        DB::transaction(function () use ($session, $assignment, $fields, $promptCount, $elapsedSeconds, $timeUp, $scorecard, $executionMatchesSubmission, $codeSnapshots): void {
            $session->update([
                'final_code' => $fields['code'],
                'language' => $fields['language'],
                'prompts_count' => $promptCount,
                'time_taken_seconds' => $elapsedSeconds,
                'active_coding_seconds' => $elapsedSeconds,
                'timer_started_at' => null,
                'accuracy_score' => $scorecard['accuracy_score'],
                'efficiency_score' => $scorecard['efficiency_score'],
                'code_quality_score' => $scorecard['code_quality_score'],
                'overall_score' => $scorecard['overall_score'],
                'scorecard' => $scorecard,
                'status' => $timeUp ? 'time_up' : 'completed',
                'execution_succeeded' => $executionMatchesSubmission ? $session->execution_succeeded : false,
                'execution_cpu_time_ms' => $executionMatchesSubmission ? $session->execution_cpu_time_ms : null,
                'execution_memory_bytes' => $executionMatchesSubmission ? $session->execution_memory_bytes : null,
                'execution_code_hash' => $executionMatchesSubmission ? $session->execution_code_hash : null,
            ]);
            $assignment?->update(['status' => 'completed']);
            $codeSnapshots->captureSubmission($session, $fields['code']);
        });
        $message = $scorecard['ai_review_available']
            ? 'Task submitted and evaluated by AI.'
            : 'Task submitted successfully. The AI review was unavailable, so a limited fallback scorecard was saved.';

        return response()->json([
            'success' => true,
            'message' => $timeUp ? 'Session ended: Time Up!' : $message,
            'data' => [
                'id' => $session->id,
                'status' => $session->status,
                'accuracy_score' => $scorecard['accuracy_score'],
                'efficiency_score' => $scorecard['efficiency_score'],
                'code_quality_score' => $scorecard['code_quality_score'],
                'overall_score' => $scorecard['overall_score'],
                'evaluation_source' => $scorecard['evaluation_source'],
                'ai_review_available' => $scorecard['ai_review_available'],
                'review_notice' => $scorecard['review_notice'],
            ],
        ]);
    }

    public function getSessionResult(Request $request, int $id): JsonResponse
    {
        $session = CodingSession::with(['assignment.task', 'developer:id,name'])
            ->where('developer_id', $request->user()->id)
            ->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $session->id,
                'session_code' => $session->session_code,
                'task_title' => $session->assignment?->task?->title ?? 'Coding Task',
                'developer_name' => $session->developer?->name,
                'accuracy_score' => $session->accuracy_score,
                'efficiency_score' => $session->efficiency_score,
                'code_quality_score' => $session->code_quality_score,
                'overall_score' => $session->overall_score,
                'scorecard' => $session->scorecard,
                'prompts_used' => $session->prompts_count,
                'time_taken_seconds' => $session->time_taken_seconds,
                'time_taken_formatted' => gmdate('H:i:s', $session->time_taken_seconds ?? 0),
                'status' => $session->status,
                'final_code' => $session->final_code,
                'language' => $session->language,
                'execution_succeeded' => $session->execution_succeeded,
                'execution_time_ms' => $session->execution_cpu_time_ms,
                'memory_bytes' => $session->execution_memory_bytes,
                'created_at' => $session->created_at?->format('M d, Y H:i A'),
            ],
        ]);
    }

    private function activeSession(Request $request, int $id): CodingSession
    {
        return CodingSession::query()
            ->where('developer_id', $request->user()->id)
            ->where('status', 'active')
            ->findOrFail($id);
    }

    private function remainingSeconds(CodingSession $session): int
    {
        $durationSeconds = max(1, (int) ($session->assignment?->task?->benchmark_time_minutes ?? 45)) * 60;

        return max(0, $durationSeconds - min($durationSeconds, $session->elapsedCodingSeconds()));
    }

    /**
     * @return array<string, mixed>
     */
    private function workspaceSessionPayload(CodingSession $session): array
    {
        return [
            'id' => $session->id,
            'session_code' => $session->session_code,
            'assignment_id' => $session->assignment_id,
            'status' => $session->status,
            'remaining_seconds' => $this->remainingSeconds($session),
            'code' => $session->final_code ?? '',
            'language' => $session->language ?? 'javascript',
            'task' => $session->assignment?->task,
        ];
    }
}
