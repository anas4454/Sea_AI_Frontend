<?php

namespace App\Http\Controllers;

use App\Services\Judge0ExecutionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class BenchmarkController extends Controller
{
    public function executeCode(Request $request, Judge0ExecutionService $executionService): JsonResponse
    {
        $fields = $request->validate([
            'code' => ['required', 'string', 'max:100000'],
            'language' => ['required', 'string', 'max:30'],
            'stdin' => ['nullable', 'string', 'max:10000'],
        ]);

        try {
            $execution = $executionService->execute(
                $fields['language'],
                $fields['code'],
                $fields['stdin'] ?? '',
            );
        } catch (RuntimeException $exception) {
            $status = $exception->getCode();
            $status = $status >= 400 && $status <= 599 ? $status : 500;
            $body = ['success' => false, 'error' => $exception->getMessage()];

            if ($status === 422) {
                $body['errors'] = ['language' => [$exception->getMessage()]];
            }

            return response()->json($body, $status);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'stdout' => $execution['stdout'],
                'stderr' => $execution['stderr'],
                'compileOutput' => $execution['compile_output'],
                'message' => $execution['message'],
                'status' => $execution['status'],
                'exitCode' => $execution['exit_code'],
                'executionTimeMs' => $execution['execution_time_ms'],
                'memoryKb' => $execution['memory_kb'],
                'isSuccess' => $execution['is_success'],
            ],
        ]);
    }
}
