<?php

namespace Tests\Feature\Auth;

use App\Models\Role;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_assigns_the_developer_role(): void
    {
        $this->seed(DatabaseSeeder::class);

        $response = $this->postJson('/api/auth/register', [
            'name' => 'New Developer',
            'email' => 'new-developer@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'role' => 'developer',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('user.role', 'developer');

        $this->assertDatabaseHas('users', [
            'email' => 'new-developer@example.com',
            'role_id' => Role::query()->where('name', 'developer')->value('id'),
        ]);
    }

    public function test_public_registration_rejects_privileged_roles(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->postJson('/api/auth/register', [
            'name' => 'New Administrator',
            'email' => 'new-admin@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'role' => 'admin',
        ])
            ->assertUnprocessable()
            ->assertInvalid(['role']);

        $this->assertDatabaseMissing('users', ['email' => 'new-admin@example.com']);
    }
}
