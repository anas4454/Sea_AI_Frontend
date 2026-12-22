<?php

namespace App\Http\Controllers\Developer;

use App\Http\Controllers\Controller;
use App\Models\Assignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeveloperTaskController extends Controller
{
    public function getMyAssignments(Request $request): JsonResponse
    {
        $assignments = Assignment::query()
            ->with(['task', 'assigner:id,name'])
            ->where('developer_id', $request->user()->id)
            ->latest()
            ->get()
            ->map(static function (Assignment $assignment): array {
                return array_merge($assignment->task?->toArray() ?? [], [
                    'assignment_id' => $assignment->id,
                    'assignment_status' => $assignment->status,
                    'due_date' => $assignment->due_date,
                    'assignment_note' => $assignment->assignment_note,
                ]);
            });

        return response()->json(['success' => true, 'data' => $assignments]);
    }

    public function show(Request $request, Assignment $assignment): JsonResponse
    {
        abort_unless($assignment->developer_id === $request->user()->id, 404);

        return response()->json([
            'success' => true,
            'data' => $assignment->load(['task', 'assigner:id,name']),
        ]);
    }

    public function updateStatus(Request $request, Assignment $assignment): JsonResponse
    {
        abort_unless($assignment->developer_id === $request->user()->id, 404);
        abort_if($assignment->status === 'completed', 409, 'Completed assignments cannot be reopened.');

        $fields = $request->validate([
            'status' => ['required', 'in:ready,in_progress'],
        ]);
        $assignment->update(['status' => $fields['status']]);

        return response()->json([
            'success' => true,
            'message' => 'Assignment status updated.',
            'data' => $assignment->fresh()->load(['task', 'assigner:id,name']),
        ]);
    }
}
