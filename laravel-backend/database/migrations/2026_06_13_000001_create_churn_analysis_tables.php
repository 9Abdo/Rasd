<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('analyses', function (Blueprint $table) {
            $table->string('id', 12)->primary();
            $table->string('filename');
            $table->json('summary');
            $table->json('check_json');
            $table->string('created', 40);
        });

        Schema::create('customers', function (Blueprint $table) {
            $table->string('analysis_id', 12);
            $table->string('customer_id', 100);
            $table->string('prediction', 50)->nullable();
            $table->string('risk_level', 30)->nullable();
            $table->decimal('risk_score', 8, 6)->nullable();
            $table->string('contract', 100)->nullable();
            $table->json('data');
            $table->primary(['analysis_id', 'customer_id']);
            $table->index(['analysis_id', 'risk_score']);
            $table->index(['analysis_id', 'risk_level']);
        });

        Schema::create('campaigns', function (Blueprint $table) {
            $table->string('id', 12)->primary();
            $table->string('analysis_id', 12)->nullable()->index();
            $table->string('channel', 30);
            $table->string('audience', 40);
            $table->string('offer_id')->nullable();
            $table->string('lang', 2)->default('ar');
            $table->string('mode', 20);
            $table->json('summary');
            $table->string('created', 40);
        });

        Schema::create('campaign_messages', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('campaign_id', 12)->index();
            $table->string('customer_id', 100);
            $table->string('channel', 30);
            $table->string('recipient', 320)->nullable();
            $table->string('status', 30);
            $table->text('detail');
            $table->text('body');
        });

        Schema::create('suppressions', function (Blueprint $table) {
            $table->string('address', 320)->primary();
            $table->string('created', 40);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('suppressions');
        Schema::dropIfExists('campaign_messages');
        Schema::dropIfExists('campaigns');
        Schema::dropIfExists('customers');
        Schema::dropIfExists('analyses');
    }
};
