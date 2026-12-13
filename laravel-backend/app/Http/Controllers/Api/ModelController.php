<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AiServiceClient;
use Illuminate\Http\Response;

class ModelController extends Controller
{
    public function show(AiServiceClient $ai): Response
    {
        return response($ai->get('/internal/model')->body(), 200, [
            'Content-Type' => 'application/json',
        ]);
    }

    public function factors(AiServiceClient $ai): Response
    {
        return response($ai->get('/internal/model/factors')->body(), 200, [
            'Content-Type' => 'application/json',
        ]);
    }

    public function offers(AiServiceClient $ai): Response
    {
        return response($ai->get('/internal/offers')->body(), 200, [
            'Content-Type' => 'application/json',
        ]);
    }

    public function sample(AiServiceClient $ai): Response
    {
        $sample = $ai->get('/internal/sample');

        return response($sample->body(), 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="sample_customers.csv"',
        ]);
    }
}
