<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    /**
     * Admin: Fetch all users or filter by role
     */
    public function index(Request $request)
    {
        $query = User::with('role:id,name,display_name');

        // Optional filter by role name
        if ($request->has('role')) {
            $query->whereHas('role', function ($q) use ($request) {
                $q->where('name', $request->role);
            });
        }

        // Optional search by name or email
        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $users = $query->latest()->get()->map(function ($user) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->name ?? 'developer',
                'role_display' => $user->role->display_name ?? 'Developer',
                'job_title' => $user->job_title,
                'status' => $user->status,
                'created_at' => $user->created_at?->format('M d, Y'),
            ];
        });

        return response()->json([
            'success' => true,
            'total_users' => $users->count(),
            'data' => $users,
        ]);
    }

    /**
     * Admin: Create / Invite new user (Team Lead or Developer)
     */
    public function store(Request $request)
    {
        $fields = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|unique:users,email',
            'password' => 'required|string|min:8',
            'role' => 'required|string|in:developer,team_lead,admin',
            'job_title' => 'nullable|string',
        ]);

        $role = Role::where('name', $fields['role'])->firstOrFail();

        $user = User::create([
            'name' => $fields['name'],
            'email' => $fields['email'],
            'password' => Hash::make($fields['password']),
            'role_id' => $role->id,
            'job_title' => $fields['job_title'] ?? match ($fields['role']) {
                'team_lead' => 'Engineering Team Lead',
                'admin' => 'System Administrator',
                default => 'Software Engineer',
            },
            'status' => 'active',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'User created successfully',
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $role->name,
                'role_display' => $role->display_name,
                'job_title' => $user->job_title,
                'status' => $user->status,
                'created_at' => $user->created_at?->format('M d, Y'),
            ],
        ], 201);
    }

    /**
     * Admin: Update user details or role
     */
    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $fields = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|email|unique:users,email,'.$user->id,
            'role' => 'sometimes|required|string|in:developer,team_lead,admin',
            'status' => 'sometimes|required|in:active,suspended',
            'job_title' => 'nullable|string',
        ]);

        if (isset($fields['role'])) {
            $role = Role::where('name', $fields['role'])->firstOrFail();
            $user->role_id = $role->id;
        }

        if (isset($fields['name'])) {
            $user->name = $fields['name'];
        }
        if (isset($fields['email'])) {
            $user->email = $fields['email'];
        }
        if (isset($fields['status'])) {
            $user->status = $fields['status'];
        }
        if (array_key_exists('job_title', $fields)) {
            $user->job_title = $fields['job_title'];
        }

        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'User updated successfully',
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->name,
                'role_display' => $user->role->display_name,
                'job_title' => $user->job_title,
                'status' => $user->status,
                'created_at' => $user->created_at?->format('M d, Y'),
            ],
        ]);
    }
}
