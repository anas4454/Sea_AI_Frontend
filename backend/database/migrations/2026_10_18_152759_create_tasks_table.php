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
        Schema::create('tasks', function (Blueprint $table) {
           $table->id();
            $table->string('task_code')->unique();
            $table->string('title');
            $table->text('description');
            $table->json('acceptance_criteria');
            $table->enum('difficulty', ['Beginner', 'Intermediate', 'Expert'])->default('Intermediate');
            $table->string('language');
            $table->integer('benchmark_time_minutes')->default(45);
            $table->enum('status', ['draft', 'published', 'archived'])->default('published');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
