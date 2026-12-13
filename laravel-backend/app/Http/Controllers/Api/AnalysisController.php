<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AiServiceClient;
use App\Services\CampaignService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class AnalysisController extends Controller
{
    public function validateUpload(Request $request, AiServiceClient $ai): JsonResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'file', 'max:15360', 'mimes:csv,txt,xlsx,xls'],
        ]);

        return response()->json($ai->upload('/internal/validate', $validated['file'])->json());
    }

    public function analyze(Request $request, AiServiceClient $ai, CampaignService $campaigns): JsonResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'file', 'max:15360', 'mimes:csv,txt,xlsx,xls'],
        ]);
        $result = $ai->upload('/internal/analyze', $validated['file'])->json();
        $analysisId = bin2hex(random_bytes(6));
        $created = now()->toIso8601String();

        DB::transaction(function () use ($result, $validated, $analysisId, $created): void {
            DB::table('analyses')->insert([
                'id' => $analysisId,
                'created' => $created,
                'filename' => $validated['file']->getClientOriginalName(),
                'summary' => $this->encode($result['summary']),
                'check_json' => $this->encode([
                    'contacts' => $result['contacts'],
                    'problem_count' => $result['problem_count'],
                    'problems' => $result['problems'],
                ]),
            ]);

            $customerRows = array_map(
                fn (array $row): array => [
                    'analysis_id' => $analysisId,
                    'customer_id' => (string) $row['customer_id'],
                    'prediction' => $row['prediction'] ?? null,
                    'risk_level' => $row['risk_level'] ?? null,
                    'risk_score' => $row['risk_score'] ?? null,
                    'contract' => $row['contract'] ?? null,
                    'data' => $this->encode($row),
                ],
                $result['rows'],
            );

            foreach (array_chunk($customerRows, 100) as $batch) {
                DB::table('customers')->upsert(
                    $batch,
                    ['analysis_id', 'customer_id'],
                    ['prediction', 'risk_level', 'risk_score', 'contract', 'data'],
                );
            }
        });
        $autoNotification = $campaigns->autoNotify($analysisId);

        return response()->json([
            'analysis_id' => $analysisId,
            'summary' => $result['summary'],
            'contacts' => $result['contacts'],
            'problem_count' => $result['problem_count'],
            'problems' => $result['problems'],
            'auto_notification' => $autoNotification,
        ]);
    }

    public function index(): JsonResponse
    {
        $analyses = DB::table('analyses')
            ->select(['id', 'created', 'filename', 'summary'])
            ->orderByDesc('created')
            ->limit(20)
            ->get()
            ->map(function (object $analysis): array {
                $summary = $this->decode($analysis->summary);

                return [
                    'id' => $analysis->id,
                    'created' => $analysis->created,
                    'filename' => $analysis->filename,
                    'total' => $summary['total'] ?? 0,
                    'will_leave' => $summary['will_leave'] ?? 0,
                ];
            });

        return response()->json($analyses);
    }

    public function show(string $analysisId): JsonResponse
    {
        $analysis = DB::table('analyses')->where('id', $analysisId)->first();

        if ($analysis === null) {
            abort(404, 'Analysis not found.');
        }

        return response()->json([
            'id' => $analysis->id,
            'created' => $analysis->created,
            'filename' => $analysis->filename,
            'summary' => $this->decode($analysis->summary),
        ]);
    }

    public function customers(Request $request, string $analysisId): JsonResponse
    {
        $this->ensureAnalysisExists($analysisId);
        $filters = $request->validate([
            'risk' => ['nullable', 'in:low,medium,high'],
            'prediction' => ['nullable', 'in:will_leave,will_stay'],
            'contract' => ['nullable', 'string'],
            'contact' => ['nullable', 'in:phone,email,both,none'],
            'q' => ['nullable', 'string'],
            'page' => ['nullable', 'integer', 'min:1'],
            'page_size' => ['nullable', 'integer', 'min:1', 'max:500'],
        ]);

        $query = DB::table('customers')->where('analysis_id', $analysisId);
        foreach (['risk' => 'risk_level', 'prediction' => 'prediction', 'contract' => 'contract'] as $filter => $column) {
            if (! empty($filters[$filter])) {
                $query->where($column, $filters[$filter]);
            }
        }
        if (! empty($filters['q'])) {
            $query->where('customer_id', 'like', '%'.$filters['q'].'%');
        }

        $rows = $query->orderByDesc('risk_score')
            ->orderBy('customer_id')
            ->get(['data'])
            ->map(fn (object $row): array => $this->decode($row->data));

        if (! empty($filters['contact'])) {
            $rows = $rows->filter(fn (array $row): bool => match ($filters['contact']) {
                'phone' => ! empty($row['phone']) && empty($row['email']),
                'email' => empty($row['phone']) && ! empty($row['email']),
                'both' => ! empty($row['phone']) && ! empty($row['email']),
                'none' => empty($row['phone']) && empty($row['email']),
            })->values();
        }

        $page = (int) ($filters['page'] ?? 1);
        $pageSize = (int) ($filters['page_size'] ?? 50);

        return response()->json([
            'total' => $rows->count(),
            'page' => $page,
            'page_size' => $pageSize,
            'items' => $rows->slice(($page - 1) * $pageSize, $pageSize)->values(),
        ]);
    }

    public function export(Request $request, string $analysisId): Response
    {
        $this->ensureAnalysisExists($analysisId);
        $filters = $request->validate([
            'prediction' => ['nullable', 'in:will_leave,will_stay'],
        ]);
        $query = DB::table('customers')->where('analysis_id', $analysisId);
        if (! empty($filters['prediction'])) {
            $query->where('prediction', $filters['prediction']);
        }

        $stream = fopen('php://temp', 'r+');
        fputcsv($stream, ['customer_id', 'prediction', 'risk_score', 'risk_level', 'main_reason', 'suggested_offer', 'phone', 'email']);

        foreach ($query->orderByDesc('risk_score')->orderBy('customer_id')->get(['data']) as $row) {
            $customer = $this->decode($row->data);
            fputcsv($stream, [
                $customer['customer_id'] ?? '',
                $customer['prediction'] ?? '',
                $customer['risk_score'] ?? '',
                $customer['risk_level'] ?? '',
                $customer['main_reason'] ?? '',
                $customer['suggested_offer'] ?? '',
                $customer['phone'] ?? '',
                $customer['email'] ?? '',
            ]);
        }

        rewind($stream);
        $csv = stream_get_contents($stream);
        fclose($stream);

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="churn_results_'.$analysisId.'.csv"',
        ]);
    }

    public function deleteCustomer(string $analysisId, string $customerId): JsonResponse
    {
        $this->ensureAnalysisExists($analysisId);
        $deleted = DB::table('customers')
            ->where('analysis_id', $analysisId)
            ->where('customer_id', $customerId)
            ->delete();

        if ($deleted === 0) {
            abort(404, 'Customer not found.');
        }

        return response()->json([
            'deleted_customer_id' => $customerId,
        ]);
    }

    public function destroy(string $analysisId): JsonResponse
    {
        $this->ensureAnalysisExists($analysisId);

        DB::transaction(function () use ($analysisId): void {
            $campaignIds = DB::table('campaigns')
                ->where('analysis_id', $analysisId)
                ->pluck('id');
            if ($campaignIds->isNotEmpty()) {
                DB::table('campaign_messages')
                    ->whereIn('campaign_id', $campaignIds)
                    ->delete();
            }
            DB::table('campaigns')->where('analysis_id', $analysisId)->delete();
            DB::table('customers')->where('analysis_id', $analysisId)->delete();
            DB::table('analyses')->where('id', $analysisId)->delete();
        });

        return response()->json([
            'deleted_analysis_id' => $analysisId,
        ]);
    }

    public function destroyAll(): JsonResponse
    {
        $analysisCount = DB::table('analyses')->count();

        DB::transaction(function (): void {
            DB::table('campaign_messages')->delete();
            DB::table('campaigns')->delete();
            DB::table('customers')->delete();
            DB::table('analyses')->delete();
        });

        return response()->json([
            'deleted_analyses' => $analysisCount,
        ]);
    }

    private function ensureAnalysisExists(string $analysisId): void
    {
        if (! DB::table('analyses')->where('id', $analysisId)->exists()) {
            abort(404, 'Analysis not found.');
        }
    }

    private function encode(array $value): string
    {
        return json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    private function decode(string|array $value): array
    {
        return is_array($value)
            ? $value
            : json_decode($value, true, 512, JSON_THROW_ON_ERROR);
    }
}
