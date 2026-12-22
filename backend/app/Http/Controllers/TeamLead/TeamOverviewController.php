<?php

namespace App\Http\Controllers\TeamLead;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class TeamOverviewController extends Controller
{
    private const COMPLETED_SESSION_STATUSES = ['completed', 'time_up', 'submitted'];

    /**
     * Team Lead: Fetch list of all developers in the workspace
     */
    public function getTeamDevelopers(): JsonResponse
    {
        $developers = User::query()
            ->select(['id', 'name', 'email', 'job_title', 'status'])
            ->whereHas('role', function (Builder $query): void {
                $query->where('name', 'developer');
            })
            ->withCount([
                'codingSessions as completed_sessions_count' => fn (Builder $query): Builder => $query
                    ->whereIn('status', self::COMPLETED_SESSION_STATUSES),
            ])
            ->withAvg([
                'codingSessions as avg_efficiency_score' => fn (Builder $query): Builder => $query
                    ->whereIn('status', self::COMPLETED_SESSION_STATUSES),
            ], 'efficiency_score')
            ->withAvg([
                'codingSessions as avg_quality_score' => fn (Builder $query): Builder => $query
                    ->whereIn('status', self::COMPLETED_SESSION_STATUSES),
            ], 'code_quality_score')
            ->get()
            ->map(static function (User $developer): array {
                return [
                    'id' => $developer->id,
                    'name' => $developer->name,
                    'email' => $developer->email,
                    'job_title' => $developer->job_title ?? 'Backend Developer',
                    'status' => $developer->status,
                    'completed_sessions' => $developer->completed_sessions_count,
                    'avg_efficiency' => $developer->avg_efficiency_score === null
                        ? null
                        : round((float) $developer->avg_efficiency_score),
                    'avg_quality' => $developer->avg_quality_score === null
                        ? null
                        : round((float) $developer->avg_quality_score),
                ];
            });

        return response()->json([
            'success' => true,
            'total_developers' => $developers->count(),
            'data' => $developers,
        ]);
    }

    /**
     * Team Lead / Admin: Single Developer detailed profile view
     */
    public function getDeveloperProfile(int $id): JsonResponse
    {
        $developer = User::query()
            ->whereKey($id)
            ->whereHas('role', fn (Builder $query): Builder => $query->where('name', 'developer'))
            ->with(['assignments.task', 'codingSessions'])
            ->firstOrFail();
        $completedSessions = $developer->codingSessions
            ->whereIn('status', self::COMPLETED_SESSION_STATUSES);
        $efficiencyScores = $completedSessions->pluck('efficiency_score')->filter(
            static fn (mixed $score): bool => $score !== null,
        );
        $qualityScores = $completedSessions->pluck('code_quality_score')->filter(
            static fn (mixed $score): bool => $score !== null,
        );
        $completedCount = $completedSessions->count();
        $activeAssignments = $developer->assignments->where('status', 'in_progress')->count();
        $readyAssignments = $developer->assignments->where('status', 'ready')->count();

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $developer->id,
                'name' => $developer->name,
                'email' => $developer->email,
                'job_title' => $developer->job_title,
                'joined_at' => $developer->created_at?->format('M d, Y'),
                'completed_sessions' => $completedCount,
                'avg_efficiency' => $efficiencyScores->isEmpty() ? null : round((float) $efficiencyScores->avg()),
                'avg_quality' => $qualityScores->isEmpty() ? null : round((float) $qualityScores->avg()),
                'active_assignments' => $activeAssignments,
                'ready_assignments' => $readyAssignments,
                'sessions_history' => $developer->codingSessions->map(function ($session) {
                    return [
                        'session_code' => $session->session_code,
                        'efficiency' => $session->efficiency_score,
                        'quality' => $session->code_quality_score,
                        'status' => $session->status,
                        'date' => $session->created_at?->format('M d, Y'),
                    ];
                }),
            ],
        ]);
    }
}
