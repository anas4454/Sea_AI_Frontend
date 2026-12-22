<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('coding_sessions', function (Blueprint $table) {
            $table->longText('final_code')->nullable();
            $table->string('language', 30)->nullable();
            $table->unsignedInteger('prompts_count')->default(0);
            $table->unsignedInteger('time_taken_seconds')->default(0);
            $table->boolean('execution_succeeded')->nullable();
            $table->unsignedBigInteger('execution_cpu_time_ms')->nullable();
            $table->unsignedBigInteger('execution_memory_bytes')->nullable();
            $table->string('execution_code_hash', 64)->nullable();
            $table->string('status', 20)->default('active')->change();
        });
    }

    public function down(): void
    {
        DB::table('coding_sessions')
            ->where('status', '!=', 'active')
            ->update(['status' => 'submitted']);

        Schema::table('coding_sessions', function (Blueprint $table) {
            $table->dropColumn([
                'final_code',
                'language',
                'prompts_count',
                'time_taken_seconds',
                'execution_succeeded',
                'execution_cpu_time_ms',
                'execution_memory_bytes',
                'execution_code_hash',
            ]);
            $table->enum('status', ['active', 'submitted'])->default('active')->change();
        });
    }
};
