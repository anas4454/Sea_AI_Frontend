<?php

use App\Http\Controllers\Admin\TeamAnalyticsController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\BenchmarkController;
use App\Http\Controllers\Developer\AiAssistantController;
use App\Http\Controllers\Developer\CodingWorkspaceController;
use App\Http\Controllers\Developer\DeveloperTaskController;
use App\Http\Controllers\TeamLead\AssignmentController;
use App\Http\Controllers\TeamLead\TaskController;
use App\Http\Controllers\TeamLead\TeamOverviewController;
use Illuminate\Support\Facades\Route;

// Public Auth Routes
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
});

// Authenticated Routes
Route::middleware(['auth:sanctum'])->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // 💻 DEVELOPER ROUTES
    Route::middleware(['role:developer'])->prefix('developer')->group(function () {
        Route::get('/my-tasks', [DeveloperTaskController::class, 'getMyAssignments']);
        Route::get('/my-tasks/{assignment}', [DeveloperTaskController::class, 'show']);
        Route::put('/my-tasks/{assignment}/status', [DeveloperTaskController::class, 'updateStatus']);
    });

    // 👔 TEAM LEAD & ADMIN SHARED ROUTES (Tasks & Assignments)
    Route::middleware(['role:team_lead,admin'])->prefix('tl')->group(function () {
        Route::get('/developers', [TeamOverviewController::class, 'getTeamDevelopers']);
        Route::get('/developers/{id}', [TeamOverviewController::class, 'getDeveloperProfile']);

        // Tasks Endpoints (TeamLead\TaskController)
        Route::get('/tasks', [TaskController::class, 'index']);
        Route::post('/tasks', [TaskController::class, 'store']);
        Route::get('/tasks/{task}', [TaskController::class, 'show']);
        Route::put('/tasks/{task}', [TaskController::class, 'update']);

        // Assignments Endpoints (TeamLead\AssignmentController)
        Route::get('/assignments', [AssignmentController::class, 'index']);
        Route::post('/assignments', [AssignmentController::class, 'store']);
        Route::put('/assignments/{assignment}/status', [AssignmentController::class, 'updateStatus']);
    });

    // 🛡️ ADMIN ROUTES
    Route::middleware(['role:admin'])->prefix('admin')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::put('/users/{id}', [UserController::class, 'update']);

        Route::get('/analytics/overview', [TeamAnalyticsController::class, 'index']);
    });

    Route::middleware(['role:developer'])->prefix('developer')->group(function () {
        Route::post('/workspace/start', [CodingWorkspaceController::class, 'startSession']);
        Route::post('/workspace/session/{id}/pause', [CodingWorkspaceController::class, 'pauseSession']);
        Route::post('/workspace/session/{id}/resume', [CodingWorkspaceController::class, 'resumeSession']);
        Route::put('/workspace/session/{id}/draft', [CodingWorkspaceController::class, 'saveDraft']);
        Route::get('/workspace/session/{id}/provenance', [CodingWorkspaceController::class, 'getProvenance']);
        Route::post('/workspace/session/{id}/provenance/operation-status', [CodingWorkspaceController::class, 'codeChangeOperationStatus']);
        Route::post('/workspace/session/{id}/changes', [CodingWorkspaceController::class, 'recordCodeChanges']);
        Route::post('/workspace/session/{id}/attribution-corrections', [CodingWorkspaceController::class, 'correctAttribution']);
        Route::post('/workspace/session/{id}/code-applications', [CodingWorkspaceController::class, 'recordCodeApplication']);
        Route::post('/workspace/execute', [CodingWorkspaceController::class, 'executeCode'])->middleware('throttle:20,1');
        Route::post('/workspace/submit', [CodingWorkspaceController::class, 'submitSession']);
        Route::get('/workspace/session/{id}', [CodingWorkspaceController::class, 'getSessionResult']);
        Route::post('/ai/ask', [AiAssistantController::class, 'askAssistant'])->middleware('throttle:20,1');
        Route::post('/ai/complete', [AiAssistantController::class, 'completeCode'])->middleware('throttle:30,1');
    });

    Route::post('/execute-benchmark', [BenchmarkController::class, 'executeCode'])
        ->middleware(['role:developer', 'throttle:20,1']);
});
