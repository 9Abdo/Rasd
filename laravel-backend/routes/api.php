<?php

use App\Http\Controllers\Api\AnalysisController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\MailSettingsController;
use App\Http\Controllers\Api\ModelController;
use App\Http\Controllers\Api\SystemController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/unsubscribe', [CampaignController::class, 'unsubscribe']);

Route::middleware('api.token')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::put('/auth/account', [AuthController::class, 'updateAccount']);
    Route::get('/settings/smtp', [MailSettingsController::class, 'show']);
    Route::put('/settings/smtp', [MailSettingsController::class, 'update']);
    Route::post('/settings/smtp/test', [MailSettingsController::class, 'sendTest']);
    Route::get('/health', [SystemController::class, 'health']);
    Route::get('/model', [ModelController::class, 'show']);
    Route::get('/model/factors', [ModelController::class, 'factors']);
    Route::get('/offers', [ModelController::class, 'offers']);
    Route::get('/sample', [ModelController::class, 'sample']);

    Route::post('/validate', [AnalysisController::class, 'validateUpload']);
    Route::post('/analyze', [AnalysisController::class, 'analyze']);
    Route::get('/analyses', [AnalysisController::class, 'index']);
    Route::get('/analyses/{analysisId}', [AnalysisController::class, 'show']);
    Route::get('/analyses/{analysisId}/customers', [AnalysisController::class, 'customers']);
    Route::get('/analyses/{analysisId}/export.csv', [AnalysisController::class, 'export']);
    Route::delete('/analyses', [AnalysisController::class, 'destroyAll']);
    Route::delete('/analyses/{analysisId}/customers/{customerId}', [AnalysisController::class, 'deleteCustomer']);
    Route::delete('/analyses/{analysisId}', [AnalysisController::class, 'destroy']);

    Route::post('/campaigns/preview', [CampaignController::class, 'preview']);
    Route::post('/campaigns', [CampaignController::class, 'send']);
    Route::get('/campaigns', [CampaignController::class, 'index']);
    Route::get('/campaigns/{campaignId}', [CampaignController::class, 'show']);
});
