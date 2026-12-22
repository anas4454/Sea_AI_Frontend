<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class BenchmarkControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_code_execution_is_rejected(): void
    {
        Http::preventStrayRequests();

        $this->postJson('/api/execute-benchmark', [
            'language' => 'python',
            'code' => 'print(1)',
        ])->assertUnauthorized();
    }

    public function test_non_developer_cannot_execute_code(): void
    {
        $this->developer();
        $teamLead = User::query()->where('email', 'leader@gmail.com')->firstOrFail();
        Http::preventStrayRequests();

        $this->actingAs($teamLead)
            ->postJson('/api/execute-benchmark', [
                'language' => 'python',
                'code' => 'print(1)',
            ])
            ->assertForbidden();
    }

    public function test_authenticated_code_runs_through_rapidapi_judge0_and_returns_decoded_output(): void
    {
        $developer = $this->developer();
        config([
            'services.judge0.rapidapi_key' => 'test-rapidapi-key',
            'services.judge0.url' => 'https://judge0-ce.p.rapidapi.com/submissions',
            'services.judge0.rapidapi_host' => 'judge0-ce.p.rapidapi.com',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'https://judge0-ce.p.rapidapi.com/submissions*' => Http::response([
                'stdout' => base64_encode("Hello, SEA.AI!\n"),
                'stderr' => null,
                'compile_output' => null,
                'message' => null,
                'time' => '0.012',
                'memory' => 2048,
                'status' => ['id' => 3, 'description' => 'Accepted'],
            ]),
        ]);

        $code = "print('Hello, SEA.AI!')";
        $this->actingAs($developer)
            ->postJson('/api/execute-benchmark', [
                'language' => 'python',
                'code' => $code,
                'stdin' => "input value\n",
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.stdout', "Hello, SEA.AI!\n")
            ->assertJsonPath('data.stderr', '')
            ->assertJsonPath('data.status', 'Accepted')
            ->assertJsonPath('data.isSuccess', true)
            ->assertJsonPath('data.executionTimeMs', 12)
            ->assertJsonPath('data.memoryKb', 2048);

        Http::assertSent(fn (ClientRequest $request): bool => $request->hasHeader('X-RapidAPI-Key', 'test-rapidapi-key'));
        Http::assertSent(fn (ClientRequest $request): bool => $request->hasHeader('X-RapidAPI-Host', 'judge0-ce.p.rapidapi.com'));
        Http::assertSent(fn (ClientRequest $request): bool => str_contains($request->url(), 'base64_encoded=true'));
        Http::assertSent(fn (ClientRequest $request): bool => $request['language_id'] === 71);
        $recordedRequest = Http::recorded()->first()[0];
        $this->assertSame(base64_encode($code), $recordedRequest->data()['source_code']);
        $this->assertSame(base64_encode("input value\n"), $recordedRequest->data()['stdin']);
    }

    public function test_compile_errors_are_returned_as_execution_results_instead_of_successful_runs(): void
    {
        $developer = $this->developer();
        config(['services.judge0.rapidapi_key' => 'test-rapidapi-key']);
        Http::fake([
            'https://judge0-ce.p.rapidapi.com/submissions*' => Http::response([
                'stdout' => null,
                'stderr' => null,
                'compile_output' => base64_encode('Syntax error on line 1'),
                'message' => null,
                'status' => ['id' => 6, 'description' => 'Compilation Error'],
            ]),
        ]);

        $this->actingAs($developer)
            ->postJson('/api/execute-benchmark', ['language' => 'cpp', 'code' => 'invalid code'])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.compileOutput', 'Syntax error on line 1')
            ->assertJsonPath('data.status', 'Compilation Error')
            ->assertJsonPath('data.isSuccess', false);
    }

    public function test_missing_rapidapi_key_is_reported_and_unknown_language_is_rejected(): void
    {
        $developer = $this->developer();
        config(['services.judge0.rapidapi_key' => null]);
        Http::preventStrayRequests();

        $this->actingAs($developer)
            ->postJson('/api/execute-benchmark', ['language' => 'python', 'code' => 'print(1)'])
            ->assertStatus(503)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error', fn (string $message): bool => str_contains($message, 'RAPIDAPI_KEY'));

        $this->actingAs($developer)
            ->postJson('/api/execute-benchmark', ['language' => 'not-a-language', 'code' => 'print(1)'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('language');
    }

    private function developer(): User
    {
        $this->seed(DatabaseSeeder::class);

        return User::query()->where('email', 'user@gmail.com')->firstOrFail();
    }
}
