<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('ai_prompts', function (Blueprint $table) {
          $table->id();
            $table->foreignId('coding_session_id')->constrained('coding_sessions')->onDelete('cascade');
            $table->text('user_prompt');
            $table->text('ai_response');
            $table->string('guidance_level')->default('Intermediate'); 
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_prompts');
    }
};
