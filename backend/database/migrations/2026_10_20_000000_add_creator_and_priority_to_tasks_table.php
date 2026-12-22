<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            $table->foreignId('created_by')
                ->nullable()
                ->after('task_code')
                ->constrained('users')
                ->nullOnDelete();
            $table->enum('priority', ['low', 'medium', 'high', 'critical'])
                ->default('medium')
                ->after('difficulty');
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table): void {
            $table->dropForeign(['created_by']);
            $table->dropColumn(['created_by', 'priority']);
        });
    }
};
