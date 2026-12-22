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
        Schema::create('coding_sessions', function (Blueprint $table) {
           $table->id();
            $table->string('session_code')->unique(); // e.g. 'S-025'
            $table->foreignId('assignment_id')->constrained('assignments')->onDelete('cascade');
            $table->foreignId('developer_id')->constrained('users')->onDelete('cascade');
            $table->integer('active_coding_seconds')->default(0);
            $table->integer('tests_passed')->default(0);
            $table->integer('total_tests')->default(12);
            $table->integer('efficiency_score')->default(86); // Out of 100
            $table->integer('code_quality_score')->default(88);
            $table->float('ai_dependency_score', 3, 1)->default(4.0);
            $table->float('cyclomatic_complexity', 3, 1)->default(3.8);
            $table->enum('status', ['active', 'submitted'])->default('active');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('coding_sessions');
    }
};
