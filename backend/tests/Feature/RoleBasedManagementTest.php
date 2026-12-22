<?php

namespace Tests\Feature;

use App\Models\AiPrompt;
use App\Models\Assignment;
use App\Models\CodingSession;
use App\Models\Task;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleBasedManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_team_leads_and_admins_can_access_task_management(): void
    {
        $this->seed(DatabaseSeeder::class);
        $teamLead = User::query()->where('email', 'leader@gmail.com')->firstOrFail();
        $admin = User::query()->where('email', 'admin@gmail.com')->firstOrFail();

        $this->getJson('/api/tl/tasks')->assertUnauthorized();

        $this->actingAs($teamLead)
            ->postJson('/api/tl/tasks', [
                'title' => 'Build a paginated API',
                'description' => 'Add pagination to the products endpoint.',
                'acceptance_criteria' => ['Returns requested page results'],
                'difficulty' => 'Intermediate',
                'language' => 'PHP',
                'benchmark_time_minutes' => 45,
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'published');

        $this->assertDatabaseHas('tasks', [
            'title' => 'Build a paginated API',
            'status' => 'published',
            'created_by' => $teamLead->id,
        ]);

        $this->actingAs($admin)
            ->getJson('/api/tl/tasks')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Build a paginated API');
    }

    public function test_team_leads_can_assign_published_tasks_to_developers(): void
    {
        $this->seed(DatabaseSeeder::class);
        $teamLead = User::query()->where('email', 'leader@gmail.com')->firstOrFail();
        $developer = User::query()->where('email', 'user@gmail.com')->firstOrFail();
        $task = Task::query()->create([
            'task_code' => 'TASK-TEST-001',
            'title' => 'Test task',
            'description' => 'Task description',
            'acceptance_criteria' => ['Passes the acceptance test'],
            'difficulty' => 'Beginner',
            'language' => 'PHP',
            'benchmark_time_minutes' => 30,
            'status' => 'published',
        ]);

        $this->actingAs($teamLead)
            ->postJson('/api/tl/assignments', [
                'task_id' => $task->id,
                'developer_id' => $developer->id,
                'due_date' => now()->addDay()->toDateTimeString(),
                'assignment_note' => 'Please review the API requirements.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.developer.id', $developer->id);

        $this->assertDatabaseHas('assignments', [
            'task_id' => $task->id,
            'developer_id' => $developer->id,
            'assigned_by' => $teamLead->id,
            'status' => 'ready',
        ]);

        $assignment = Assignment::query()->firstOrFail();
        $this->actingAs($teamLead)
            ->putJson("/api/tl/assignments/{$assignment->id}/status", ['status' => 'in_progress'])
            ->assertOk()
            ->assertJsonPath('data.status', 'in_progress');

        $this->actingAs($teamLead)
            ->putJson("/api/tl/assignments/{$assignment->id}/status", ['status' => 'pending'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        $this->assertDatabaseHas('tasks', [
            'id' => $task->id,
            'status' => 'published',
        ]);

        $this->actingAs($developer)
            ->getJson('/api/developer/my-tasks')
            ->assertOk()
            ->assertJsonPath('data.0.assignment_status', 'in_progress')
            ->assertJsonPath('data.0.priority', 'medium');

        $this->actingAs($teamLead)
            ->postJson('/api/tl/assignments', [
                'task_id' => $task->id,
                'developer_id' => $developer->id,
                'due_date' => now()->addDay()->toDateTimeString(),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('developer_id');

        $this->actingAs($developer)
            ->putJson("/api/developer/my-tasks/{$assignment->id}/status", ['status' => 'completed'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        $this->actingAs($teamLead)
            ->postJson('/api/tl/assignments', [
                'task_id' => $task->id,
                'developer_id' => $teamLead->id,
                'due_date' => now()->addDay()->toDateTimeString(),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('developer_id');
    }

    public function test_admin_user_creation_filtering_and_updates_use_the_same_contract(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::query()->where('email', 'admin@gmail.com')->firstOrFail();

        $this->actingAs($admin)
            ->postJson('/api/admin/users', [
                'name' => 'New Developer',
                'email' => 'new.developer@example.test',
                'password' => 'a-secure-password',
                'role' => 'developer',
                'job_title' => 'Frontend Developer',
            ])
            ->assertCreated()
            ->assertJsonPath('data.role', 'developer')
            ->assertJsonPath('data.job_title', 'Frontend Developer');

        $newUser = User::query()->where('email', 'new.developer@example.test')->firstOrFail();

        $this->actingAs($admin)
            ->getJson('/api/admin/users?role=developer&search=New%20Developer')
            ->assertOk()
            ->assertJsonPath('data.0.id', $newUser->id)
            ->assertJsonPath('data.0.role_display', 'Developer');

        $this->actingAs($admin)
            ->putJson("/api/admin/users/{$newUser->id}", [
                'name' => 'Updated Developer',
                'status' => 'suspended',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Developer')
            ->assertJsonPath('data.status', 'suspended');
    }

    public function test_team_analytics_is_available_to_admins_and_returns_session_metrics(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::query()->where('email', 'admin@gmail.com')->firstOrFail();
        $teamLead = User::query()->where('email', 'leader@gmail.com')->firstOrFail();
        $developer = User::query()->where('email', 'user@gmail.com')->firstOrFail();
        $task = Task::query()->create([
            'task_code' => 'TASK-TEST-002',
            'title' => 'Analytics task',
            'description' => 'Task description',
            'acceptance_criteria' => ['Completes the task'],
            'difficulty' => 'Beginner',
            'language' => 'PHP',
            'benchmark_time_minutes' => 30,
            'status' => 'published',
        ]);
        $assignment = Assignment::query()->create([
            'task_id' => $task->id,
            'developer_id' => $developer->id,
            'assigned_by' => $teamLead->id,
            'due_date' => now()->addDay(),
            'status' => 'completed',
        ]);
        $session = CodingSession::query()->create([
            'session_code' => 'SESSION-TEST-001',
            'assignment_id' => $assignment->id,
            'developer_id' => $developer->id,
            'active_coding_seconds' => 1800,
            'tests_passed' => 10,
            'total_tests' => 12,
            'efficiency_score' => 90,
            'code_quality_score' => 80,
            'ai_dependency_score' => 3.5,
            'cyclomatic_complexity' => 4.0,
            'status' => 'submitted',
        ]);
        AiPrompt::query()->create([
            'coding_session_id' => $session->id,
            'user_prompt' => 'How should this endpoint be paginated?',
            'ai_response' => 'Use the framework paginator.',
        ]);
        CodingSession::query()->create([
            'session_code' => 'SESSION-ACTIVE-002',
            'assignment_id' => $assignment->id,
            'developer_id' => $developer->id,
            'efficiency_score' => 100,
            'code_quality_score' => 100,
            'status' => 'active',
        ]);

        $this->actingAs($teamLead)
            ->getJson('/api/tl/developers')
            ->assertOk()
            ->assertJsonPath('data.0.completed_sessions', 1)
            ->assertJsonPath('data.0.avg_efficiency', 90)
            ->assertJsonPath('data.0.avg_quality', 80);

        $this->actingAs($teamLead)
            ->getJson("/api/tl/developers/{$developer->id}")
            ->assertOk()
            ->assertJsonPath('data.completed_sessions', 1)
            ->assertJsonPath('data.avg_efficiency', 90)
            ->assertJsonPath('data.avg_quality', 80)
            ->assertJsonCount(2, 'data.sessions_history');

        $this->actingAs($admin)
            ->getJson('/api/admin/analytics/overview')
            ->assertOk()
            ->assertJsonPath('total_developers', 1)
            ->assertJsonPath('total_sessions', 1)
            ->assertJsonPath('data.0.sessions', 1)
            ->assertJsonPath('data.0.avg_efficiency', 90)
            ->assertJsonPath('data.0.avg_quality', 80)
            ->assertJsonPath('data.0.ai_prompts_per_session', 1);

        $this->actingAs($teamLead)
            ->getJson('/api/admin/analytics/overview')
            ->assertForbidden();
    }
}
