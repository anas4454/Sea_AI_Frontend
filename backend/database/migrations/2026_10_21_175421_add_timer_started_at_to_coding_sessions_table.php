<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('coding_sessions', function (Blueprint $table) {
            $table->timestamp('timer_started_at')->nullable();
        });

        DB::table('coding_sessions')
            ->where('status', 'active')
            ->whereNull('timer_started_at')
            ->update(['timer_started_at' => DB::raw('created_at')]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('coding_sessions', function (Blueprint $table) {
            $table->dropColumn('timer_started_at');
        });
    }
};
