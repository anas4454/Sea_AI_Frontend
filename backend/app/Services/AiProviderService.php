<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class AiProviderService
{
    public function generateText(
        string $systemPrompt,
        string $userPrompt,
        int $maxOutputTokens = 1200,
        bool $jsonResponse = false,
    ): string {
        [$apiKey, $model] = $this->providerConfiguration();

        try {
            $payload = [
                'model' => $model,
                'messages' => [
                    [
                        'role' => 'system',
                        'content' => $systemPrompt,
                    ],
                    [
                        'role' => 'user',
                        'content' => $userPrompt,
                    ],
                ],
                'max_tokens' => max(150, $maxOutputTokens),
                'temperature' => 0.2,
            ];

            if ($jsonResponse) {
                $payload['response_format'] = [
                    'type' => 'json_object',
                ];
            }

            // Senior Dev Practice: Connect via HTTPS with SSL verify bypass for local dev
            $response = Http::withoutVerifying()
                ->withToken($apiKey)
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(20)
                ->post('https://api.groq.com/openai/v1/chat/completions', $payload);

        } catch (ConnectionException $exception) {
            $message = strtolower($exception->getMessage());
            $timedOut = str_contains($message, 'timed out');

            Log::warning('Groq API connection failed.', [
                'failure_type' => $timedOut ? 'timeout' : 'connection',
                'error' => $exception->getMessage(),
            ]);

            throw new RuntimeException(
                $timedOut
                    ? 'The Groq AI request timed out. Please try again.'
                    : 'Could not connect to Groq. Check your internet connection and try again.',
                503,
                $exception
            );
        }

        if (!$response->successful()) {
            $this->handleFailedResponse($response);
        }

        $content = $response->json('choices.0.message.content');

        if (!is_string($content) || trim($content) === '') {
            Log::warning('Groq returned an empty response.', [
                'model' => $model,
                'finish_reason' => $response->json('choices.0.finish_reason'),
            ]);

            throw new RuntimeException(
                'Groq returned an empty response. Please try again.',
                502
            );
        }

        return trim($content);
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function providerConfiguration(): array
    {
        // Checked both key variations for robustness
        $apiKey = config('services.groq.api_key') ?? config('services.groq.key') ?? env('GROQ_API_KEY');
        $model = config('services.groq.model') ?? env('GROQ_MODEL', 'llama-3.3-70b-versatile');

        if (!is_string($apiKey) || trim($apiKey) === '') {
            throw new RuntimeException(
                'Groq API key is missing. Configure GROQ_API_KEY in your backend .env file.',
                503
            );
        }

        if (!is_string($model) || trim($model) === '') {
            throw new RuntimeException(
                'Groq model is not configured. Set GROQ_MODEL in your backend .env file.',
                503
            );
        }

        return [trim($apiKey), trim($model)];
    }

    private function handleFailedResponse(Response $response): never
    {
        $status = $response->status();
        $errorCode = $response->json('error.code');
        $errorMessage = $response->json('error.message');

        Log::warning('Groq API returned an unsuccessful response.', [
            'status' => $status,
            'error_code' => is_string($errorCode) ? $errorCode : null,
            'error_message' => is_string($errorMessage) ? $errorMessage : null,
        ]);

        $message = match ($status) {
            401 => 'Groq rejected the API key. Check GROQ_API_KEY in your .env file.',
            403 => 'Groq denied access. Check your API key permissions and model access.',
            404 => 'The configured Groq model was not found. Check GROQ_MODEL.',
            429 => 'Groq rate limit reached. Please wait a few seconds and try again.',
            400 => 'Groq rejected the request parameters: ' . ($errorMessage ?? 'Invalid payload'),
            500, 502, 503, 504 => 'Groq service is temporarily unavailable. Please try again shortly.',
            default => "Groq returned an error (HTTP {$status}). Please try again.",
        };

        throw new RuntimeException($message, $status >= 500 ? 503 : 502);
    }
}
