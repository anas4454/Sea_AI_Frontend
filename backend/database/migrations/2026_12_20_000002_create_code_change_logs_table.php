<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('code_change_logs', function (Blueprint $table): void {
            $table->id();
            $table->uuid('operation_id')->unique();
            $table->foreignId('coding_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('developer_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('ai_code_block_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('document_version');
            $table->unsignedInteger('start_offset');
            $table->unsignedInteger('deleted_length');
            $table->string('change_type', 20);
            $table->string('source_type', 20);
            $table->longText('deleted_text');
            $table->longText('inserted_text');
            $table->boolean('is_undoing')->default(false);
            $table->boolean('is_redoing')->default(false);
            $table->timestamp('created_at')->useCurrent();

            $table->index(['coding_session_id', 'document_version']);
            $table->index(['coding_session_id', 'source_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('code_change_logs');
    }
};
