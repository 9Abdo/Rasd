<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AiServiceClient;
use Illuminate\Http\JsonResponse;

class SystemController extends Controller
{
    public function health(AiServiceClient $ai): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'notify_mode' => config('services.notifications.mode', 'dryrun'),
            'model' => $ai->get('/internal/model')->json(),
        ]);
    }
}
