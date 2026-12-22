<?php

namespace App\Http\Controllers\TeamLead;

use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    /**
     * Get all tasks created in the system.
     */
    public function index(): JsonResponse
    {
        $tasks = Task::query()
            ->with(['creator:id,name,email'])
            ->withCount('assignments')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $tasks,
        ]);
    }

    /**
     * Create a new task by Team Lead.
     */
    public function store(Request $request): JsonResponse
    {
        $fields = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'acceptance_criteria' => ['required', 'array', 'min:1'],
            'acceptance_criteria.*' => ['required', 'string', 'max:1000'],
            'difficulty' => ['required', Rule::in(['Beginner', 'Intermediate', 'Expert'])],
            'priority' => ['sometimes', 'required', Rule::in(['low', 'medium', 'high', 'critical'])],
            'language' => ['required', 'string', 'max:100'],
            'benchmark_time_minutes' => ['required', 'integer', 'min:1'],
            'status' => ['sometimes', 'required', Rule::in(['draft', 'published', 'archived'])],
        ]);

        $task = Task::query()->create([
            ...$fields,
            'task_code' => 'TASK-'.Str::upper((string) Str::ulid()),
            'status' => $fields['status'] ?? 'published',
            'created_by' => $request->user()->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Task created successfully.',
            'data' => $task->load('creator:id,name,email')->loadCount('assignments'),
        ], 201);
    }

    /**
     * Show single task details.
     */
    public function show(Task $task): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $task->load(['creator:id,name,email', 'assignments.developer:id,name,email']),
        ]);
    }

    /**
     * Update task details.
     */
    public function update(Request $request, Task $task): JsonResponse
    {
        $fields = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'required', 'string'],
            'acceptance_criteria' => ['sometimes', 'required', 'array', 'min:1'],
            'acceptance_criteria.*' => ['required', 'string', 'max:1000'],
            'difficulty' => ['sometimes', 'required', Rule::in(['Beginner', 'Intermediate', 'Expert'])],
            'priority' => ['sometimes', 'required', Rule::in(['low', 'medium', 'high', 'critical'])],
            'language' => ['sometimes', 'required', 'string', 'max:100'],
            'benchmark_time_minutes' => ['sometimes', 'required', 'integer', 'min:1'],
            'status' => ['sometimes', 'required', Rule::in(['draft', 'published', 'archived'])],
        ]);

        $task->update($fields);

        return response()->json([
            'success' => true,
            'message' => 'Task updated successfully.',
            'data' => $task->fresh()->load('creator:id,name,email'),
        ]);
    }

    /**
     * Delete or archive a task.
     */
    public function destroy(Task $task): JsonResponse
    {
        $task->delete();

        return response()->json([
            'success' => true,
            'message' => 'Task deleted successfully.',
        ]);
    }
}
