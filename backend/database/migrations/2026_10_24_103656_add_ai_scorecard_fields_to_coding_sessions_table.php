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
        Schema::table('coding_sessions', function (Blueprint $table) {
            $table->unsignedTinyInteger('accuracy_score')->nullable();
            $table->unsignedTinyInteger('overall_score')->nullable();
            $table->json('scorecard')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('coding_sessions', function (Blueprint $table) {
            $table->dropColumn(['accuracy_score', 'overall_score', 'scorecard']);
        });
    }
};
