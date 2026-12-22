<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('code_provenance_documents', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('coding_session_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('developer_id')->constrained('users')->cascadeOnDelete();
            $table->longText('content');
            $table->char('content_hash', 64);
            $table->unsignedInteger('document_version')->default(1);
            $table->json('provenance_ranges');
            $table->timestamps();

            $table->index(['developer_id', 'updated_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('code_provenance_documents');
    }
};
