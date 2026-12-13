<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\CampaignService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignController extends Controller
{
    public function preview(Request $request, CampaignService $campaigns): JsonResponse
    {
        return response()->json($campaigns->preview($this->validatedInput($request)));
    }

    public function send(Request $request, CampaignService $campaigns): JsonResponse
    {
        return response()->json($campaigns->send($this->validatedInput($request)));
    }

    public function index(CampaignService $campaigns): JsonResponse
    {
        return response()->json($campaigns->index());
    }

    public function show(Request $request, CampaignService $campaigns, string $campaignId): JsonResponse
    {
        $pagination = $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
            'page_size' => ['nullable', 'integer', 'min:1', 'max:500'],
        ]);

        return response()->json($campaigns->show(
            $campaignId,
            (int) ($pagination['page'] ?? 1),
            (int) ($pagination['page_size'] ?? 50),
        ));
    }

    public function unsubscribe(Request $request, CampaignService $campaigns): JsonResponse
    {
        $validated = $request->validate([
            'address' => ['required', 'string', 'max:320'],
        ]);

        return response()->json($campaigns->unsubscribe($validated['address']));
    }

    private function validatedInput(Request $request): array
    {
        $input = $request->validate([
            'analysis_id' => ['required', 'string', 'max:12'],
            'audience' => ['nullable', 'in:high_risk,selected'],
            'customer_ids' => ['nullable', 'array'],
            'customer_ids.*' => ['string', 'max:100'],
            'channel' => ['nullable', 'in:sms,whatsapp,email,smart'],
            'offer_id' => ['nullable', 'string', 'max:100'],
            'lang' => ['nullable', 'in:en,ar'],
            'subject' => ['nullable', 'string', 'max:200'],
            'message' => ['required', 'string', 'max:1000'],
            'consent' => ['nullable', 'boolean'],
        ]);

        return [
            'analysis_id' => $input['analysis_id'],
            'audience' => $input['audience'] ?? 'high_risk',
            'customer_ids' => $input['customer_ids'] ?? [],
            'channel' => $input['channel'] ?? 'smart',
            'offer_id' => $input['offer_id'] ?? null,
            'lang' => $input['lang'] ?? 'ar',
            'subject' => $input['subject'] ?? 'عرض خاص لك من شركتنا 🎁',
            'message' => $input['message'],
            'consent' => $request->boolean('consent'),
        ];
    }
}
