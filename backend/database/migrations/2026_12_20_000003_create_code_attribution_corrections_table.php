<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('code_attribution_corrections')) {
            Schema::create('code_attribution_corrections', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('coding_session_id')->constrained()->cascadeOnDelete();
                $table->foreignId('developer_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('ai_code_block_id')->nullable()->constrained()->nullOnDelete();
                $table->unsignedInteger('document_version');
                $table->unsignedInteger('start_offset');
                $table->unsignedInteger('end_offset');
                $table->char('selected_code_hash', 64);
                $table->string('previous_classification', 20);
                $table->string('new_classification', 20);
                $table->string('reason', 500)->nullable();
                $table->timestamp('created_at')->useCurrent();
            });
        }

        Schema::table('code_attribution_corrections', function (Blueprint $table): void {
            $table->index(['coding_session_id', 'document_version'], 'cac_session_version_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('code_attribution_corrections');
    }
};
