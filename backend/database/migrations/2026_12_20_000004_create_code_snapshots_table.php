<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('code_snapshots', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('coding_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('developer_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedInteger('document_version');
            $table->string('snapshot_type', 20);
            $table->longText('content');
            $table->char('content_hash', 64);
            $table->json('provenance_ranges');
            $table->timestamp('created_at')->useCurrent();

            $table->unique(
                ['coding_session_id', 'document_version', 'snapshot_type'],
                'cs_session_version_type_uq',
            );
            $table->index(['coding_session_id', 'created_at'], 'cs_session_created_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('code_snapshots');
    }
};
