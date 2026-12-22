<?php

namespace App\Http\Controllers\TeamLead;

use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AssignmentController extends Controller
{
    /**
     * Get all active assignments for Team Lead & Admin.
     */
    public function index(): JsonResponse
    {
        $assignments = Assignment::with([
            'task:id,task_code,title,difficulty,priority,status',
            'developer:id,name,email,job_title',
            'assigner:id,name,email',
        ])
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $assignments,
        ]);
    }

    /**
     * Assign a task to a developer.
     */
    public function store(Request $request): JsonResponse
    {
        $fields = $request->validate([
            'task_id' => ['required', 'exists:tasks,id'],
            'developer_id' => ['required', 'exists:users,id'],
            'due_date' => ['required', 'date', 'after:now'],
            'assignment_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $developer = User::query()->with('role')->findOrFail($fields['developer_id']);
        if ($developer->role?->name !== 'developer' || $developer->status !== 'active') {
            throw ValidationException::withMessages([
                'developer_id' => 'Choose an active developer.',
            ]);
        }

        $assignment = DB::transaction(function () use ($fields, $request): Assignment {
            $task = Task::query()->lockForUpdate()->findOrFail($fields['task_id']);
            if ($task->status !== 'published') {
                throw ValidationException::withMessages([
                    'task_id' => 'Only published tasks can be assigned.',
                ]);
            }

            $alreadyAssigned = Assignment::query()
                ->where('task_id', $task->id)
                ->where('developer_id', $fields['developer_id'])
                ->whereIn('status', ['ready', 'in_progress'])
                ->exists();

            if ($alreadyAssigned) {
                throw ValidationException::withMessages([
                    'developer_id' => 'This task is already assigned to this developer.',
                ]);
            }

            return Assignment::query()->create([
                'task_id' => $task->id,
                'developer_id' => $fields['developer_id'],
                'assigned_by' => $request->user()->id,
                'due_date' => $fields['due_date'],
                'assignment_note' => $fields['assignment_note'] ?? null,
                'status' => 'ready',
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => 'Task assigned to developer successfully.',
            'data' => $assignment->load([
                'task:id,task_code,title,difficulty,priority,status',
                'developer:id,name,email,job_title',
                'assigner:id,name,email',
            ]),
        ], 201);
    }

    /**
     * Update assignment status.
     */
    public function updateStatus(Request $request, Assignment $assignment): JsonResponse
    {
        $fields = $request->validate([
            'status' => ['required', 'in:ready,in_progress,completed,overdue'],
        ]);

        $assignment->update(['status' => $fields['status']]);

        return response()->json([
            'success' => true,
            'message' => 'Assignment status updated.',
            'data' => $assignment->fresh()->load([
                'task:id,task_code,title,difficulty,priority,status',
                'developer:id,name,email,job_title',
                'assigner:id,name,email',
            ]),
        ]);
    }
}
