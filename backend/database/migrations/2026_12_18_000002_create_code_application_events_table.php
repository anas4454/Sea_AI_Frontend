<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('code_application_events', function (Blueprint $table): void {
            $table->id();
            $table->uuid('operation_id')->unique();
            $table->foreignId('ai_code_block_id')->constrained()->cascadeOnDelete();
            $table->foreignId('coding_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('developer_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedInteger('start_offset');
            $table->unsignedInteger('end_offset');
            $table->unsignedInteger('document_version');
            $table->char('code_hash', 64);
            $table->timestamp('created_at')->useCurrent();

            $table->index(['coding_session_id', 'document_version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('code_application_events');
    }
};
