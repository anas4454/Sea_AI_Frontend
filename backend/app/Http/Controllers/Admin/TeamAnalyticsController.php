<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class TeamAnalyticsController extends Controller
{
    public function index(): JsonResponse
    {
        $completedSessionStatuses = ['completed', 'time_up', 'submitted'];

        $sessionStatistics = DB::table('coding_sessions')
            ->select('developer_id')
            ->selectRaw('COUNT(*) as sessions_count')
            ->selectRaw('AVG(efficiency_score) as average_efficiency')
            ->selectRaw('AVG(code_quality_score) as average_quality')
            ->whereIn('status', $completedSessionStatuses)
            ->groupBy('developer_id');

        $promptStatistics = DB::table('coding_sessions')
            ->join('ai_prompts', 'ai_prompts.coding_session_id', '=', 'coding_sessions.id')
            ->select('coding_sessions.developer_id')
            ->selectRaw('COUNT(ai_prompts.id) as prompt_count')
            ->whereIn('coding_sessions.status', $completedSessionStatuses)
            ->groupBy('coding_sessions.developer_id');

        $developers = DB::table('users')
            ->join('roles', 'roles.id', '=', 'users.role_id')
            ->leftJoinSub($sessionStatistics, 'session_statistics', function ($join): void {
                $join->on('session_statistics.developer_id', '=', 'users.id');
            })
            ->leftJoinSub($promptStatistics, 'prompt_statistics', function ($join): void {
                $join->on('prompt_statistics.developer_id', '=', 'users.id');
            })
            ->where('roles.name', 'developer')
            ->select([
                'users.id',
                'users.name',
                'users.email',
                'users.status',
                'session_statistics.sessions_count',
                'session_statistics.average_efficiency',
                'session_statistics.average_quality',
                'prompt_statistics.prompt_count',
            ])
            ->orderBy('users.name')
            ->get()
            ->map(function (object $developer): array {
                $sessionsCount = (int) ($developer->sessions_count ?? 0);
                $promptCount = (int) ($developer->prompt_count ?? 0);

                return [
                    'id' => $developer->id,
                    'name' => $developer->name,
                    'email' => $developer->email,
                    'status' => $developer->status,
                    'sessions' => $sessionsCount,
                    'avg_efficiency' => $developer->average_efficiency === null
                        ? null
                        : round((float) $developer->average_efficiency),
                    'avg_quality' => $developer->average_quality === null
                        ? null
                        : round((float) $developer->average_quality),
                    'ai_prompts_per_session' => $sessionsCount > 0
                        ? round($promptCount / $sessionsCount, 1)
                        : 0,
                ];
            });

        return response()->json([
            'success' => true,
            'total_developers' => $developers->count(),
            'total_sessions' => $developers->sum('sessions'),
            'data' => $developers,
        ]);
    }
}
