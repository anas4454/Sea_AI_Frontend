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
        Schema::create('skill_profiles', function (Blueprint $table) {
          $table->id();
            $table->foreignId('developer_id')->constrained('users')->onDelete('cascade');
            $table->string('skill_name');
            $table->integer('score')->default(50);
            $table->string('level')->default('Developing'); 
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('skill_profiles');
    }
};
