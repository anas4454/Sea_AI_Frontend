<?php

namespace Tests\Feature;

use App\Models\AiCodeBlock;
use App\Models\AiPrompt;
use App\Models\Assignment;
use App\Models\CodingSession;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class CodingWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_developer_can_start_save_and_execute_a_workspace_session(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config(['services.judge0.rapidapi_key' => 'test-rapidapi-key']);
        config(['services.openai.api_key' => 'test-openai-key']);
        Http::preventStrayRequests();
        Http::fake([
            'https://judge0-ce.p.rapidapi.com/submissions*' => Http::response([
                'stdout' => base64_encode("42\n"),
                'stderr' => null,
                'compile_output' => null,
                'message' => null,
                'status' => ['id' => 3, 'description' => 'Accepted'],
                'time' => '0.012',
                'memory' => 1,
            ]),
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'choices' => [[
                    'message' => [
                        'content' => $this->aiReviewContent(),
                    ],
                ]],
            ]),
        ]);

        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->assertOk()
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.task.title', 'Workspace test')
            ->json('data');

        $this->actingAs($developer)
            ->putJson("/api/developer/workspace/session/{$session['id']}/draft", [
                'code' => 'print(42)',
                'language' => 'python',
            ])
            ->assertOk();

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/execute', [
                'session_id' => $session['id'],
                'language' => 'python',
                'code' => 'print(42)',
            ])
            ->assertOk()
            ->assertJsonPath('execution_succeeded', true)
            ->assertJsonPath('output', "42\n")
            ->assertJsonPath('execution_time_ms', 12);

        $this->assertDatabaseHas('coding_sessions', [
            'id' => $session['id'],
            'final_code' => 'print(42)',
            'execution_succeeded' => true,
            'execution_cpu_time_ms' => 12,
        ]);

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/submit', [
                'session_id' => $session['id'],
                'code' => 'print(43)',
                'language' => 'python',
                'is_time_up' => false,
            ])
            ->assertOk();

        $this->actingAs($developer)
            ->getJson("/api/developer/workspace/session/{$session['id']}")
            ->assertOk()
            ->assertJsonPath('data.final_code', 'print(43)')
            ->assertJsonPath('data.execution_succeeded', false)
            ->assertJsonPath('data.execution_time_ms', null);

        $this->actingAs($developer)
            ->putJson("/api/developer/my-tasks/{$assignment->id}/status", ['status' => 'in_progress'])
            ->assertConflict();

        $this->assertDatabaseHas('assignments', [
            'id' => $assignment->id,
            'status' => 'completed',
        ]);

        Http::assertSent(fn (ClientRequest $request): bool => $request->url() === 'https://api.openai.com/v1/chat/completions');
    }

    public function test_multiline_python_code_with_quotes_and_commas_is_executed_without_modification(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        $code = <<<'PYTHON'
import time
import random

class Product:
    def __init__(self, product_id, name, price, stock):
        self.product_id = product_id
        self.name = name
        self.price = price
        self.stock = stock

class OrderSystem:
    def __init__(self):
        self.products = {}
        self.orders_processed = 0
        self.total_revenue = 0.0

    def add_product(self, product):
        self.products[product.product_id] = product

    def process_bulk_orders(self, order_list):
        for order in order_list:
            p_id = order['product_id']
            qty = order['quantity']
            if p_id in self.products and self.products[p_id].stock >= qty:
                self.products[p_id].stock -= qty
                cost = self.products[p_id].price * qty
                self.total_revenue += cost
                self.orders_processed += 1

def run_inventory_benchmark(num_products=1000, num_orders=50000):
    system = OrderSystem()
    for i in range(num_products):
        system.add_product(Product(f"P-{i}", f"Item {i}", random.uniform(10.0, 500.0), random.randint(50, 500)))

    orders = []
    for _ in range(num_orders):
        orders.append({
            'product_id': f"P-{random.randint(0, num_products-1)}",
            'quantity': random.randint(1, 5)
        })

    start_time = time.perf_counter()
    system.process_bulk_orders(orders)
    end_time = time.perf_counter()

    execution_time = end_time - start_time
    throughput = system.orders_processed / execution_time if execution_time > 0 else 0

    return {
        "Total Orders Processed": system.orders_processed,
        "Total Revenue Generated": round(system.total_revenue, 2),
        "Execution Time (Sec)": round(execution_time, 4),
        "Throughput (Orders/Sec)": round(throughput, 2)
    }

if __name__ == "__main__":
    result = run_inventory_benchmark()
    print("--- INVENTORY SYSTEM BENCHMARK OUTPUT ---")
    for key, val in result.items():
        print(f"{key}: {val}")
PYTHON;
        $expectedOutput = "--- INVENTORY SYSTEM BENCHMARK OUTPUT ---\n"
            ."Total Orders Processed: 1000\n"
            ."Total Revenue Generated: 12345.67\n"
            ."Execution Time (Sec): 0.0123\n"
            ."Throughput (Orders/Sec): 81234.56\n";
        config(['services.judge0.rapidapi_key' => 'test-rapidapi-key']);
        Http::preventStrayRequests();
        Http::fake([
            'https://judge0-ce.p.rapidapi.com/submissions*' => Http::response([
                'stdout' => base64_encode($expectedOutput),
                'stderr' => null,
                'compile_output' => null,
                'message' => null,
                'status' => ['id' => 3, 'description' => 'Accepted'],
                'time' => '0.012',
                'memory' => 1,
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/execute', [
                'session_id' => $session['id'],
                'language' => 'python',
                'code' => $code,
            ])
            ->assertOk()
            ->assertJsonPath('execution_succeeded', true)
            ->assertJsonPath('output', $expectedOutput);

        $this->assertDatabaseHas('coding_sessions', [
            'id' => $session['id'],
            'final_code' => $code,
        ]);
        Http::assertSent(fn (ClientRequest $request): bool => $request->hasHeader('X-RapidAPI-Key', 'test-rapidapi-key')
            && str_contains($request->url(), 'base64_encoded=true')
            && $request->data()['language_id'] === 71
            && $request->data()['source_code'] === base64_encode($code));
    }

    public function test_an_empty_code_string_remains_a_string_when_saving_a_draft(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->putJson("/api/developer/workspace/session/{$session['id']}/draft", [
                'code' => '',
                'language' => 'python',
            ])
            ->assertOk();

        $this->assertDatabaseHas('coding_sessions', [
            'id' => $session['id'],
            'final_code' => '',
        ]);
    }

    public function test_workspace_timer_stops_when_paused_and_resumes_from_the_saved_time(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        $this->freezeTime();
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->assertOk()
            ->json('data');

        $this->travel(90)->seconds();

        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/pause")
            ->assertOk()
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.remaining_seconds', 1710);

        $this->assertDatabaseHas('coding_sessions', [
            'id' => $session['id'],
            'active_coding_seconds' => 90,
            'timer_started_at' => null,
        ]);

        $this->travel(120)->seconds();

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->assertOk()
            ->assertJsonPath('data.id', $session['id'])
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.remaining_seconds', 1710);

        $this->travel(10)->seconds();

        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/pause")
            ->assertOk()
            ->assertJsonPath('data.remaining_seconds', 1700);

        $this->assertDatabaseHas('coding_sessions', [
            'id' => $session['id'],
            'active_coding_seconds' => 100,
            'timer_started_at' => null,
        ]);

        $this->travel(120)->seconds();

        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/resume")
            ->assertOk()
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.remaining_seconds', 1700);

        $this->assertNotNull(CodingSession::query()->findOrFail($session['id'])->timer_started_at);
    }

    public function test_ai_answers_are_logged_and_counted_for_the_active_session(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config(['services.openai.api_key' => 'test-api-key']);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'choices' => [['message' => ['content' => 'Use a loop to process each item.']]],
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/ask', [
                'session_id' => $session['id'],
                'question' => 'How can I process these items?',
                'code_context' => 'items = [1, 2, 3]',
                'language' => 'python',
                'task_context' => 'Process an item list.',
                'conversation_history' => [
                    ['role' => 'user', 'content' => 'How do I process each item?'],
                    ['role' => 'assistant', 'content' => 'Iterate over the list.'],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('answer', 'Use a loop to process each item.')
            ->assertJsonPath('prompts_used', 1);

        $this->assertSame(1, AiPrompt::query()->where('coding_session_id', $session['id'])->count());
        Http::assertSent(fn (ClientRequest $request): bool => str_contains(
            $request->data()['messages'][1]['content'] ?? '',
            'Iterate over the list.',
        ));
    }

    public function test_ai_response_code_fences_are_saved_as_linked_blocks(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.groq.api_key' => 'test-groq-key',
            'services.groq.model' => 'test-model',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.groq.com/openai/v1/chat/completions' => Http::response([
                'choices' => [['message' => ['content' => "Explanation.\n\n```js\nconsole.log('first');\n```\n\n```python\nprint(2)\n```"]]],
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $response = $this->actingAs($developer)
            ->postJson('/api/developer/ai/ask', [
                'session_id' => $session['id'],
                'question' => 'Show examples.',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(2, 'code_blocks')
            ->assertJsonPath('code_blocks.0.language', 'javascript')
            ->assertJsonPath('code_blocks.0.code', "console.log('first');")
            ->assertJsonPath('code_blocks.1.language', 'python')
            ->assertJsonPath('code_blocks.1.code', 'print(2)')
            ->json();

        $this->assertDatabaseHas('ai_prompts', [
            'coding_session_id' => $session['id'],
            'user_prompt' => 'Show examples.',
            'ai_response' => $response['answer'],
        ]);
        $this->assertDatabaseHas('ai_code_blocks', [
            'ai_prompt_id' => AiPrompt::query()->where('coding_session_id', $session['id'])->value('id'),
            'coding_session_id' => $session['id'],
            'developer_id' => $developer->id,
            'assignment_id' => $assignment->id,
            'task_id' => $assignment->task_id,
            'block_index' => 1,
            'language' => 'python',
            'original_code' => 'print(2)',
            'provider' => 'groq',
            'model' => 'test-model',
        ]);
        $this->assertSame(2, AiCodeBlock::query()->where('coding_session_id', $session['id'])->count());
    }

    public function test_ai_assistant_uses_recent_history_and_requests_separated_code_formatting(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.groq.api_key' => 'test-groq-key',
            'services.groq.model' => 'test-model',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.groq.com/openai/v1/chat/completions' => Http::response([
                'choices' => [[
                    'message' => [
                        'content' => "```python\nprint(42)\n```",
                    ],
                    'finish_reason' => 'stop',
                ]],
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/ask', [
                'session_id' => $session['id'],
                'question' => 'Code only: print 42.',
                'language' => 'python',
                'conversation_history' => [
                    ['role' => 'user', 'content' => 'Use Python.'],
                    ['role' => 'assistant', 'content' => 'I will keep the answer in Python.'],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('answer', "```python\nprint(42)\n```")
            ->assertJsonCount(1, 'code_blocks');

        Http::assertSent(function (ClientRequest $request): bool {
            $messages = $request->data()['messages'] ?? [];

            return count($messages) === 4
                && $messages[0]['role'] === 'system'
                && str_contains($messages[0]['content'], 'Never mix explanation text into a code block')
                && str_contains($messages[0]['content'], 'return only the fenced code block(s)')
                && $messages[1] === ['role' => 'user', 'content' => 'Use Python.']
                && $messages[2] === ['role' => 'assistant', 'content' => 'I will keep the answer in Python.']
                && $messages[3]['role'] === 'user'
                && str_contains($messages[3]['content'], 'Code only: print 42.');
        });
    }

    public function test_code_application_events_are_owner_scoped_and_idempotent(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');
        $prompt = AiPrompt::query()->create([
            'coding_session_id' => $session['id'],
            'user_prompt' => 'Give me a function.',
            'ai_response' => "```php\nfunction answer() { return 42; }\n```",
        ]);
        $block = AiCodeBlock::query()->create([
            'uuid' => (string) Str::uuid(),
            'ai_prompt_id' => $prompt->id,
            'coding_session_id' => $session['id'],
            'developer_id' => $developer->id,
            'assignment_id' => $assignment->id,
            'task_id' => $assignment->task_id,
            'block_index' => 0,
            'language' => 'php',
            'original_code' => 'function answer() { return 42; }',
            'code_hash' => hash('sha256', 'function answer() { return 42; }'),
            'provider' => 'groq',
            'model' => 'test-model',
        ]);
        $payload = [
            'operation_id' => (string) Str::uuid(),
            'code_block_id' => $block->uuid,
            'start_offset' => 8,
            'end_offset' => 8,
            'document_version' => 4,
        ];

        $firstResponse = $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/code-applications", $payload)
            ->assertCreated()
            ->assertJsonPath('duplicate', false)
            ->json();
        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/code-applications", $payload)
            ->assertOk()
            ->assertJsonPath('duplicate', true)
            ->assertJsonPath('data.id', $firstResponse['data']['id']);

        $this->assertDatabaseCount('code_application_events', 1);
        $this->assertDatabaseHas('code_application_events', [
            'operation_id' => $payload['operation_id'],
            'ai_code_block_id' => $block->id,
            'coding_session_id' => $session['id'],
            'developer_id' => $developer->id,
            'start_offset' => 8,
            'end_offset' => 8,
            'document_version' => 4,
        ]);

        $otherDeveloper = User::factory()->create(['role_id' => $developer->role_id]);
        $this->actingAs($otherDeveloper)
            ->postJson("/api/developer/workspace/session/{$session['id']}/code-applications", [
                ...$payload,
                'operation_id' => (string) Str::uuid(),
            ])
            ->assertNotFound();

        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/code-applications", [
                ...$payload,
                'end_offset' => 9,
            ])
            ->assertStatus(409);
    }

    public function test_provenance_tracks_ai_modification_unicode_offsets_and_audited_correction(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');
        $this->actingAs($developer)
            ->putJson("/api/developer/workspace/session/{$session['id']}/draft", [
                'code' => '😀x',
                'language' => 'javascript',
            ])
            ->assertOk();
        $provenance = $this->actingAs($developer)
            ->getJson("/api/developer/workspace/session/{$session['id']}/provenance")
            ->assertOk()
            ->assertJsonPath('data.ranges.0.start', 0)
            ->assertJsonPath('data.ranges.0.end', 3)
            ->assertJsonPath('data.ranges.0.classification', 'unknown')
            ->json('data');

        $prompt = AiPrompt::query()->create([
            'coding_session_id' => $session['id'],
            'user_prompt' => 'Give me a word.',
            'ai_response' => "```text\nfoo\n```",
        ]);
        $block = AiCodeBlock::query()->create([
            'uuid' => (string) Str::uuid(),
            'ai_prompt_id' => $prompt->id,
            'coding_session_id' => $session['id'],
            'developer_id' => $developer->id,
            'assignment_id' => $assignment->id,
            'task_id' => $assignment->task_id,
            'block_index' => 0,
            'language' => 'text',
            'original_code' => 'foo',
            'code_hash' => hash('sha256', 'foo'),
            'provider' => 'groq',
            'model' => 'test-model',
        ]);

        $content = '😀xfoo';
        $aiChange = [
            'operation_id' => (string) Str::uuid(),
            'start_offset' => 3,
            'deleted_text' => '',
            'inserted_text' => 'foo',
            'source_type' => 'ai',
            'code_block_id' => $block->uuid,
        ];
        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/changes", [
                'content' => $content,
                'editor_version' => 2,
                'changes' => [$aiChange],
            ])
            ->assertOk()
            ->assertJsonPath('data.ranges.1.classification', 'ai')
            ->assertJsonPath('data.ranges.1.start', 3)
            ->assertJsonPath('data.ranges.1.end', 6);

        $content = '😀xfao';
        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/changes", [
                'content' => $content,
                'editor_version' => 3,
                'changes' => [[
                    'operation_id' => (string) Str::uuid(),
                    'start_offset' => 4,
                    'deleted_text' => 'o',
                    'inserted_text' => 'a',
                    'source_type' => 'developer',
                ]],
            ])
            ->assertOk()
            ->assertJsonPath('data.ranges.1.classification', 'ai')
            ->assertJsonPath('data.ranges.1.start', 3)
            ->assertJsonPath('data.ranges.1.end', 4)
            ->assertJsonPath('data.ranges.2.classification', 'modified_ai')
            ->assertJsonPath('data.ranges.2.start', 4)
            ->assertJsonPath('data.ranges.2.end', 5)
            ->assertJsonPath('data.ranges.3.classification', 'ai');

        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/attribution-corrections", [
                'start_offset' => 4,
                'end_offset' => 5,
                'classification' => 'developer',
                'document_version' => $provenance['document_version'] + 2,
                'reason' => 'Verified as independently rewritten.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.previous_classification', 'modified_ai')
            ->assertJsonPath('data.classification', 'developer');

        $this->assertDatabaseHas('code_attribution_corrections', [
            'coding_session_id' => $session['id'],
            'developer_id' => $developer->id,
            'start_offset' => 4,
            'end_offset' => 5,
            'previous_classification' => 'modified_ai',
            'new_classification' => 'developer',
            'reason' => 'Verified as independently rewritten.',
        ]);
        $this->assertDatabaseCount('code_change_logs', 2);
    }

    public function test_ai_code_origin_survives_editor_undo_and_redo(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');
        $this->actingAs($developer)
            ->getJson("/api/developer/workspace/session/{$session['id']}/provenance")
            ->assertOk();
        $prompt = AiPrompt::query()->create([
            'coding_session_id' => $session['id'],
            'user_prompt' => 'Write a variable.',
            'ai_response' => "```javascript\nconst answer = 42;\n```",
        ]);
        $code = 'const answer = 42;';
        $block = AiCodeBlock::query()->create([
            'uuid' => (string) Str::uuid(),
            'ai_prompt_id' => $prompt->id,
            'coding_session_id' => $session['id'],
            'developer_id' => $developer->id,
            'assignment_id' => $assignment->id,
            'task_id' => $assignment->task_id,
            'block_index' => 0,
            'language' => 'javascript',
            'original_code' => $code,
            'code_hash' => hash('sha256', $code),
            'provider' => 'groq',
            'model' => 'test-model',
        ]);

        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/changes", [
                'content' => $code,
                'editor_version' => 2,
                'changes' => [[
                    'operation_id' => (string) Str::uuid(),
                    'start_offset' => 0,
                    'deleted_text' => '',
                    'inserted_text' => $code,
                    'source_type' => 'ai',
                    'code_block_id' => $block->uuid,
                ]],
            ])
            ->assertOk()
            ->assertJsonPath('data.ranges.0.classification', 'ai');

        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/changes", [
                'content' => '',
                'editor_version' => 3,
                'changes' => [[
                    'operation_id' => (string) Str::uuid(),
                    'start_offset' => 0,
                    'deleted_text' => $code,
                    'inserted_text' => '',
                    'source_type' => 'unknown',
                    'is_undoing' => true,
                ]],
            ])
            ->assertOk()
            ->assertJsonPath('data.ranges', []);

        $this->actingAs($developer)
            ->postJson("/api/developer/workspace/session/{$session['id']}/changes", [
                'content' => $code,
                'editor_version' => 4,
                'changes' => [[
                    'operation_id' => (string) Str::uuid(),
                    'start_offset' => 0,
                    'deleted_text' => '',
                    'inserted_text' => $code,
                    'source_type' => 'unknown',
                    'is_redoing' => true,
                ]],
            ])
            ->assertOk()
            ->assertJsonPath('data.ranges.0.classification', 'ai')
            ->assertJsonPath('data.ranges.0.start', 0)
            ->assertJsonPath('data.ranges.0.end', strlen($code));
    }

    public function test_gemini_assistant_uses_the_shared_provider_and_preserves_conversation_history(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'gemini',
            'services.gemini.api_key' => 'test-gemini-key',
            'services.gemini.model' => 'gemini-2.0-flash',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent' => Http::response([
                'candidates' => [[
                    'content' => ['parts' => [['text' => 'Check the input before processing it.']]],
                ]],
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/ask', [
                'session_id' => $session['id'],
                'question' => 'What should I do next?',
                'language' => 'python',
                'conversation_history' => [
                    ['role' => 'user', 'content' => 'How do I validate input?'],
                    ['role' => 'assistant', 'content' => 'Check its type and range.'],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('ai_available', true)
            ->assertJsonPath('answer', 'Check the input before processing it.')
            ->assertJsonPath('prompts_used', 1);

        Http::assertSent(fn (ClientRequest $request): bool => $request->url()
            === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'
            && $request->hasHeader('x-goog-api-key', 'test-gemini-key')
            && ! str_contains($request->url(), 'key=')
            && str_contains($request->data()['contents'][0]['parts'][0]['text'] ?? '', 'Check its type and range.'));
    }

    public function test_ai_assistant_returns_and_logs_local_guidance_when_provider_quota_is_exhausted(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'openai',
            'services.openai.api_key' => 'test-openai-key',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'error' => [
                    'type' => 'insufficient_quota',
                    'code' => 'insufficient_quota',
                ],
            ], 429),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/ask', [
                'session_id' => $session['id'],
                'question' => 'How do I fix this error?',
                'code_context' => 'print(42)',
                'language' => 'python',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('ai_available', false)
            ->assertJsonPath('prompts_used', 1)
            ->assertJsonPath('answer', fn (string $answer): bool => str_contains($answer, 'general guidance'))
            ->assertJsonPath('notice', fn (string $notice): bool => str_contains($notice, 'account quota is exhausted'));

        $this->assertDatabaseHas('ai_prompts', [
            'coding_session_id' => $session['id'],
            'user_prompt' => 'How do I fix this error?',
        ]);
    }

    public function test_gemini_assistant_keeps_fallback_explicit_when_provider_returns_service_unavailable(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'gemini',
            'services.gemini.api_key' => 'test-gemini-key',
            'services.gemini.model' => 'gemini-2.0-flash',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent' => Http::response([
                'error' => ['message' => 'Service unavailable.'],
            ], 503),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/ask', [
                'session_id' => $session['id'],
                'question' => 'How can I fix this error?',
                'language' => 'python',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('ai_available', false)
            ->assertJsonPath('answer', fn (string $answer): bool => str_contains($answer, 'AI provider is unavailable'))
            ->assertJsonPath('notice', 'Gemini is temporarily unavailable (HTTP 503). Retry shortly or check the provider status page.');
    }

    public function test_ai_assistant_returns_a_clear_fallback_when_provider_is_temporarily_unavailable(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'openai',
            'services.openai.api_key' => 'test-openai-key',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'error' => ['message' => 'Service unavailable.'],
            ], 503),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/ask', [
                'session_id' => $session['id'],
                'question' => 'How should I handle this error?',
                'language' => 'python',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('ai_available', false)
            ->assertJsonPath('prompts_used', 1)
            ->assertJsonPath('notice', 'OpenAI is temporarily unavailable (HTTP 503). Retry shortly or check the provider status page.');

        Http::assertSent(fn (ClientRequest $request): bool => $request->url() === 'https://api.openai.com/v1/chat/completions'
            && $request->hasHeader('Authorization', 'Bearer test-openai-key'));
    }

    public function test_code_completion_returns_an_inline_suggestion_without_counting_a_chat_prompt(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config(['services.openai.api_key' => 'test-api-key']);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'choices' => [['message' => ['content' => 'return items.length;']]],
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/complete', [
                'session_id' => $session['id'],
                'code_prefix' => 'function count(items) {',
                'code_suffix' => '',
                'language' => 'javascript',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('suggestion', 'return items.length;');

        $this->assertSame(0, AiPrompt::query()->where('coding_session_id', $session['id'])->count());
    }

    public function test_inline_completion_reports_provider_quota_errors_to_the_client(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'openai',
            'services.openai.api_key' => 'test-openai-key',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'error' => [
                    'type' => 'insufficient_quota',
                    'code' => 'insufficient_quota',
                ],
            ], 429),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/complete', [
                'session_id' => $session['id'],
                'code_prefix' => 'function count(items) {',
                'language' => 'javascript',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('suggestion', '')
            ->assertJsonPath('ai_available', false)
            ->assertJsonPath('notice', fn (string $notice): bool => str_contains($notice, 'account quota is exhausted'));
    }

    public function test_gemini_provider_can_generate_inline_completion(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'gemini',
            'services.gemini.api_key' => 'test-gemini-key',
            'services.gemini.model' => 'gemini-2.0-flash',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent' => Http::response([
                'candidates' => [[
                    'content' => ['parts' => [['text' => 'return items.length;']]],
                ]],
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/ai/complete', [
                'session_id' => $session['id'],
                'code_prefix' => 'function count(items) {',
                'language' => 'javascript',
            ])
            ->assertOk()
            ->assertJsonPath('suggestion', 'return items.length;');

        Http::assertSent(
            fn (ClientRequest $request): bool => $request->hasHeader('x-goog-api-key', 'test-gemini-key'),
        );
    }

    public function test_submission_persists_ai_scores_and_detailed_review(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config(['services.openai.api_key' => 'test-openai-key']);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'choices' => [['message' => ['content' => $this->aiReviewContent()]]],
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');
        AiPrompt::query()->create([
            'coding_session_id' => $session['id'],
            'user_prompt' => 'How should I approach this task?',
            'ai_response' => 'Break the problem into steps.',
        ]);

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/submit', [
                'session_id' => $session['id'],
                'code' => 'print(42)',
                'language' => 'python',
            ])
            ->assertOk()
            ->assertJsonPath('data.accuracy_score', 92)
            ->assertJsonPath('data.efficiency_score', 80)
            ->assertJsonPath('data.code_quality_score', 88)
            ->assertJsonPath('data.overall_score', 87);

        $this->actingAs($developer)
            ->getJson("/api/developer/workspace/session/{$session['id']}")
            ->assertOk()
            ->assertJsonPath('data.prompts_used', 1)
            ->assertJsonPath('data.scorecard.summary', 'The solution addresses the stated task.')
            ->assertJsonPath('data.scorecard.ai_detection_score', 18)
            ->assertJsonPath('data.scorecard.ai_detection_note', 'Model estimate only; code style cannot prove who authored the submission.')
            ->assertJsonPath('data.scorecard.criteria_analysis.0.status', 'met');

        $savedSession = CodingSession::query()->findOrFail($session['id']);
        $this->assertSame(92, $savedSession->accuracy_score);
        $this->assertSame(87, $savedSession->overall_score);
        $this->assertSame('completed', $savedSession->status);
    }

    public function test_submission_succeeds_with_a_fallback_scorecard_when_ai_is_not_configured(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'auto',
            'services.openai.api_key' => null,
            'services.gemini.api_key' => null,
        ]);
        Http::preventStrayRequests();
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/submit', [
                'session_id' => $session['id'],
                'code' => 'print(42)',
                'language' => 'python',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.evaluation_source', 'automated_fallback')
            ->assertJsonPath('data.ai_review_available', false);

        $this->assertDatabaseHas('coding_sessions', [
            'id' => $session['id'],
            'status' => 'completed',
            'final_code' => 'print(42)',
        ]);
        $this->assertDatabaseHas('code_snapshots', [
            'coding_session_id' => $session['id'],
            'developer_id' => $developer->id,
            'snapshot_type' => 'submitted',
            'content' => 'print(42)',
            'content_hash' => hash('sha256', 'print(42)'),
        ]);
    }

    public function test_submission_succeeds_with_a_fallback_scorecard_when_ai_rejects_the_key(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'openai',
            'services.openai.api_key' => 'invalid-test-key',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'error' => ['message' => 'Invalid API key.'],
            ], 401),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/submit', [
                'session_id' => $session['id'],
                'code' => 'print(42)',
                'language' => 'python',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.ai_review_available', false)
            ->assertJsonPath('data.review_notice', fn (string $notice): bool => str_contains($notice, 'OpenAI rejected the configured API key.'));

        $this->assertDatabaseHas('coding_sessions', [
            'id' => $session['id'],
            'status' => 'completed',
            'final_code' => 'print(42)',
        ]);
    }

    public function test_submission_succeeds_with_a_fallback_scorecard_when_openai_quota_is_exhausted(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config([
            'services.ai.provider' => 'openai',
            'services.openai.api_key' => 'test-openai-key',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'error' => [
                    'message' => 'Quota exceeded.',
                    'type' => 'insufficient_quota',
                    'code' => 'insufficient_quota',
                ],
            ], 429),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/submit', [
                'session_id' => $session['id'],
                'code' => 'print(42)',
                'language' => 'python',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.evaluation_source', 'automated_fallback')
            ->assertJsonPath('data.ai_review_available', false)
            ->assertJsonPath('data.review_notice', fn (string $notice): bool => str_contains($notice, 'account quota is exhausted'));

        $this->assertDatabaseHas('coding_sessions', [
            'id' => $session['id'],
            'status' => 'completed',
            'final_code' => 'print(42)',
        ]);
        $this->assertDatabaseHas('assignments', [
            'id' => $assignment->id,
            'status' => 'completed',
        ]);
    }

    public function legacy_piston_authentication_error_test(): void
    {
        [$developer, $assignment] = $this->createAssignment();
        config(['services.judge0.rapidapi_key' => 'test-rapidapi-key']);
        Http::fake([
            'https://judge0-ce.p.rapidapi.com/submissions*' => Http::response(['message' => 'Invalid RapidAPI key.'], 401),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/execute', [
                'session_id' => $session['id'],
                'language' => 'python',
                'code' => 'print(42)',
            ])
            ->assertStatus(503)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', fn (string $message): bool => str_contains($message, 'RAPIDAPI_KEY'));

        Http::assertSent(fn (ClientRequest $request): bool => $request->hasHeader('Authorization', 'Bearer test-piston-token'));
    }

    public function test_server_marks_an_expired_submission_as_time_up_and_returns_its_results(): void
    {
        [$developer, $assignment] = $this->createAssignment(1);
        config(['services.openai.api_key' => 'test-openai-key']);
        Http::preventStrayRequests();
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'choices' => [['message' => ['content' => $this->aiReviewContent()]]],
            ]),
        ]);
        $session = $this->actingAs($developer)
            ->postJson('/api/developer/workspace/start', ['assignment_id' => $assignment->id])
            ->json('data');

        $this->travel(61)->seconds();

        $this->actingAs($developer)
            ->postJson('/api/developer/workspace/submit', [
                'session_id' => $session['id'],
                'code' => 'print(42)',
                'language' => 'python',
                'is_time_up' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'time_up');

        $this->actingAs($developer)
            ->getJson("/api/developer/workspace/session/{$session['id']}")
            ->assertOk()
            ->assertJsonPath('data.status', 'time_up')
            ->assertJsonPath('data.time_taken_seconds', 60)
            ->assertJsonPath('data.final_code', 'print(42)');

        $this->assertSame('time_up', CodingSession::query()->findOrFail($session['id'])->status);
    }

    private function createAssignment(int $benchmarkMinutes = 30): array
    {
        $this->seed(DatabaseSeeder::class);
        $developer = User::query()->where('email', 'user@gmail.com')->firstOrFail();
        $teamLead = User::query()->where('email', 'leader@gmail.com')->firstOrFail();
        $task = Task::query()->create([
            'task_code' => 'TASK-'.uniqid(),
            'title' => 'Workspace test',
            'description' => 'Print the answer.',
            'acceptance_criteria' => ['Prints 42'],
            'difficulty' => 'Beginner',
            'language' => 'Python',
            'benchmark_time_minutes' => $benchmarkMinutes,
            'status' => 'published',
        ]);
        $assignment = Assignment::query()->create([
            'task_id' => $task->id,
            'developer_id' => $developer->id,
            'assigned_by' => $teamLead->id,
            'due_date' => now()->addDay(),
            'status' => 'in_progress',
        ]);

        return [$developer, $assignment];
    }

    private function aiReviewContent(): string
    {
        return json_encode([
            'accuracy_score' => 92,
            'efficiency_score' => 80,
            'code_quality_score' => 88,
            'ai_detection_score' => 18,
            'summary' => 'The solution addresses the stated task.',
            'strengths' => ['The output matches the acceptance criterion.'],
            'issues' => [],
            'recommendations' => ['Consider adding a test for empty input.'],
            'criteria_analysis' => [[
                'criterion' => 'Prints 42',
                'status' => 'met',
                'explanation' => 'The submitted program prints 42.',
            ]],
        ], JSON_THROW_ON_ERROR);
    }
}
