<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $adminRole = Role::updateOrCreate(
            ['name' => 'admin'],
            ['display_name' => 'Administrator'],
        );
        $tlRole = Role::updateOrCreate(
            ['name' => 'team_lead'],
            ['display_name' => 'Team Lead / Supervisor'],
        );
        $devRole = Role::updateOrCreate(
            ['name' => 'developer'],
            ['display_name' => 'Developer'],
        );

        User::updateOrCreate(
            ['email' => 'admin@gmail.com'],
            [
                'name' => 'Admin',
                'password' => Hash::make('password'),
                'role_id' => $adminRole->id,
                'job_title' => 'System Administrator',
                'status' => 'active',
            ],
        );

        User::updateOrCreate(
            ['email' => 'leader@gmail.com'],
            [
                'name' => 'Team Leader',
                'password' => Hash::make('password'),
                'role_id' => $tlRole->id,
                'job_title' => 'Engineering Team Lead',
                'status' => 'active',
            ],
        );

        User::updateOrCreate(
            ['email' => 'user@gmail.com'],
            [
                'name' => 'user',
                'password' => Hash::make('password'),
                'role_id' => $devRole->id,
                'job_title' => 'Backend Developer',
                'status' => 'active',
            ],
        );
    }
}
