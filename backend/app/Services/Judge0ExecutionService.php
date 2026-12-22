<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class Judge0ExecutionService
{
    private const LANGUAGES = [
        'c' => 50,
        'csharp' => 51,
        'c#' => 51,
        'cpp' => 54,
        'c++' => 54,
        'go' => 60,
        'java' => 62,
        'javascript' => 63,
        'js' => 63,
        'php' => 68,
        'python' => 71,
        'py' => 71,
        'ruby' => 72,
        'rust' => 73,
        'typescript' => 74,
    ];

    public function execute(string $language, string $code, string $stdin = ''): array
    {
        $language = strtolower($language);
        if (! isset(self::LANGUAGES[$language])) {
            throw new RuntimeException('This programming language is not supported.', 422);
        }

        $apiKey = config('services.judge0.rapidapi_key');
        if (! is_string($apiKey) || trim($apiKey) === '') {
            throw new RuntimeException(
                'Judge0 is not configured. Add your RapidAPI key as RAPIDAPI_KEY in backend/.env.',
                503
            );
        }

        $apiUrl = config('services.judge0.url');
        if (! is_string($apiUrl) || trim($apiUrl) === '') {
            throw new RuntimeException(
                'Judge0 is not configured. Set JUDGE0_API_URL in backend/.env.',
                503
            );
        }

        try {
            $response = Http::withHeaders([
                'X-RapidAPI-Key' => $apiKey,
                'X-RapidAPI-Host' => config('services.judge0.rapidapi_host'),
                'Accept' => 'application/json',
            ])
                ->connectTimeout(5)
                ->timeout(30)
                ->post(rtrim($apiUrl, '/').'?base64_encoded=true&wait=true', [
                    'language_id' => self::LANGUAGES[$language],
                    'source_code' => base64_encode($code),
                    'stdin' => base64_encode($stdin),
                    'cpu_time_limit' => 5,
                    'wall_time_limit' => 10,
                ]);
        } catch (ConnectionException $exception) {
            Log::warning('Judge0 connection failed.', ['message' => $exception->getMessage()]);

            throw new RuntimeException(
                'Could not connect to Judge0. Check the Judge0 RapidAPI subscription and try again.',
                503,
                $exception
            );
        }

        if (! $response->successful()) {
            $status = $response->status();
            Log::warning('Judge0 returned an unsuccessful response.', ['status' => $status]);

            $message = match ($status) {
                401, 403 => 'Judge0 rejected the RapidAPI key. Check RAPIDAPI_KEY and confirm the Judge0 API is subscribed in RapidAPI.',
                429 => 'Judge0/RapidAPI request limit reached. Wait a moment and try again.',
                default => 'Judge0 could not execute this request. Please try again.',
            };

            throw new RuntimeException($message, $status === 429 ? 429 : ($status === 401 || $status === 403 ? 503 : 502));
        }

        $result = $response->json();
        if (! is_array($result) || ! is_array($result['status'] ?? null)) {
            Log::warning('Judge0 returned an invalid submission response.');

            throw new RuntimeException('Judge0 returned an invalid response. Please try again.', 502);
        }

        $statusId = (int) ($result['status']['id'] ?? 0);
        if ($statusId === 0 || in_array($statusId, [1, 2], true)) {
            throw new RuntimeException('Judge0 has not finished executing this program. Please run it again.', 504);
        }

        $stdout = $this->decodeOutput($result['stdout'] ?? null);
        $stderr = $this->decodeOutput($result['stderr'] ?? null);
        $compileOutput = $this->decodeOutput($result['compile_output'] ?? null);
        $message = $this->decodeOutput($result['message'] ?? null);
        if ($stdout === null || $stderr === null || $compileOutput === null || $message === null) {
            Log::warning('Judge0 returned invalid base64-encoded output.');

            throw new RuntimeException('Judge0 returned unreadable program output. Please try again.', 502);
        }

        $statusDescription = (string) ($result['status']['description'] ?? 'Unknown status');
        $executionTimeMs = isset($result['time']) && is_numeric($result['time'])
            ? (int) round((float) $result['time'] * 1000)
            : null;
        $memoryKb = isset($result['memory']) ? (int) $result['memory'] : null;

        return [
            'stdout' => $stdout,
            'stderr' => $stderr,
            'compile_output' => $compileOutput,
            'message' => $message,
            'status' => $statusDescription,
            'exit_code' => $statusId === 3 ? 0 : ($result['exit_code'] ?? null),
            'execution_time_ms' => $executionTimeMs,
            'memory_kb' => $memoryKb,
            'is_success' => $statusId === 3,
            'output' => implode('', array_filter([
                $stdout,
                $compileOutput,
                $stderr,
                $message,
            ], static fn (string $part): bool => $part !== '')),
        ];
    }

    private function decodeOutput(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return '';
        }
        if (! is_string($value)) {
            return null;
        }

        $decoded = base64_decode($value, true);

        return $decoded === false ? null : $decoded;
    }
}
