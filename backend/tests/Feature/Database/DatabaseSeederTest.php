<?php

namespace Tests\Feature\Database;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_roles_and_users_are_seeded_without_duplicates_on_repeat_runs(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseCount('roles', 3);
        $this->assertDatabaseCount('users', 3);
        $this->assertDatabaseHas('roles', [
            'name' => 'admin',
            'display_name' => 'Administrator',
        ]);

        foreach ([
            'admin@gmail.com' => 'admin',
            'leader@gmail.com' => 'team_lead',
            'user@gmail.com' => 'developer',
        ] as $email => $roleName) {
            $user = User::query()->with('role')->where('email', $email)->firstOrFail();

            $this->assertSame($roleName, $user->role->name);
        }
    }
}
