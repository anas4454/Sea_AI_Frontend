<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_code_blocks', function (Blueprint $table): void {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('ai_prompt_id')->constrained()->cascadeOnDelete();
            $table->foreignId('coding_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('developer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('assignment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('task_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('block_index');
            $table->string('language', 50)->nullable();
            $table->longText('original_code');
            $table->char('code_hash', 64);
            $table->string('provider', 40);
            $table->string('model', 120)->nullable();
            $table->timestamps();

            $table->unique(['ai_prompt_id', 'block_index']);
            $table->index(['developer_id', 'coding_session_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_code_blocks');
    }
};
