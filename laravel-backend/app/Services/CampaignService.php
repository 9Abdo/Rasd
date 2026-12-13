<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class CampaignService
{
    public function preview(array $input): array
    {
        [$plan, $skipped] = $this->plan($input);
        $byChannel = [];
        foreach ($plan as $item) {
            $byChannel[$item['channel']] = ($byChannel[$item['channel']] ?? 0) + 1;
        }

        return [
            'will_send' => count($plan),
            'by_channel' => $byChannel,
            'skipped' => count($skipped),
            'skipped_examples' => array_slice($skipped, 0, 10),
            'examples' => array_map(
                fn (array $item): array => [
                    'customer_id' => $item['customer']['customer_id'],
                    'channel' => $item['channel'],
                    'to' => $item['recipient'],
                    'body' => $item['body'],
                ],
                array_slice($plan, 0, 3),
            ),
        ];
    }

    public function send(array $input): array
    {
        if (! $input['consent']) {
            throw new HttpResponseException(response()->json([
                'detail' => 'Consent is required: confirm customers agreed to receive messages.',
            ], 400));
        }

        [$plan, $skipped] = $this->plan($input);
        if ($plan === []) {
            throw new HttpResponseException(response()->json([
                'detail' => 'Nobody can be contacted with these settings.',
            ], 422));
        }

        $mode = $this->mode();
        $sent = 0;
        $failed = 0;
        $byChannel = [];
        $messages = [];

        foreach ($plan as $item) {
            $result = $this->deliver(
                $item['channel'],
                $item['recipient'],
                $item['body'],
                $item['subject'],
            );
            $sent += $result['ok'] ? 1 : 0;
            $failed += $result['ok'] ? 0 : 1;
            $byChannel[$item['channel']] = ($byChannel[$item['channel']] ?? 0) + 1;
            $messages[] = [
                'customer_id' => $item['customer']['customer_id'],
                'channel' => $item['channel'],
                'recipient' => $item['recipient'],
                'status' => $result['ok'] ? 'sent' : 'failed',
                'detail' => $result['detail'],
                'body' => $item['body'],
            ];
        }

        $campaignId = bin2hex(random_bytes(6));
        $summary = [
            'recipients' => count($plan),
            'sent' => $sent,
            'failed' => $failed,
            'skipped' => count($skipped),
            'by_channel' => $byChannel,
        ];

        DB::transaction(function () use ($input, $campaignId, $mode, $summary, $messages): void {
            DB::table('campaigns')->insert([
                'id' => $campaignId,
                'created' => now()->toIso8601String(),
                'analysis_id' => $input['analysis_id'],
                'offer_id' => $input['offer_id'] ?: 'per_customer',
                'channel' => $input['channel'],
                'audience' => $input['audience'],
                'lang' => $input['lang'],
                'mode' => $mode,
                'summary' => $this->encode($summary),
            ]);

            DB::table('campaign_messages')->insert(array_map(
                fn (array $message): array => [
                    'campaign_id' => $campaignId,
                    'customer_id' => $message['customer_id'],
                    'channel' => $message['channel'],
                    'recipient' => $message['recipient'],
                    'status' => $message['status'],
                    'detail' => $message['detail'],
                    'body' => $message['body'],
                ],
                $messages,
            ));
        });

        return [
            'campaign_id' => $campaignId,
            'mode' => $mode,
            ...$summary,
            'note' => $mode === 'dryrun'
                ? 'Dry-run: nothing was actually sent.'
                : 'Sent through live providers.',
        ];
    }

    public function autoNotify(string $analysisId): array
    {
        if (! config('services.notifications.auto_enabled', false)) {
            return ['enabled' => false];
        }

        $input = [
            'analysis_id' => $analysisId,
            'audience' => 'high_risk',
            'customer_ids' => [],
            'channel' => 'smart',
            'offer_id' => null,
            'lang' => 'ar',
            'subject' => 'عرض خاص لك من شركتنا 🎁',
            'message' => 'مرحباً {name}، يسعدنا وجودك معنا. نقدم لك هذا العرض الحصري: {offer}.',
            'consent' => true,
        ];

        $preview = $this->preview($input);
        if ($preview['will_send'] === 0) {
            return ['enabled' => true, 'recipients' => 0, 'skipped' => $preview['skipped']];
        }

        return ['enabled' => true, ...$this->send($input)];
    }

    public function index(): array
    {
        return DB::table('campaigns')
            ->orderByDesc('created')
            ->get()
            ->map(function (object $campaign): array {
                return [
                    'id' => $campaign->id,
                    'created' => $campaign->created,
                    'analysis_id' => $campaign->analysis_id,
                    'offer_id' => $campaign->offer_id,
                    'channel' => $campaign->channel,
                    'mode' => $campaign->mode,
                    ...$this->decode($campaign->summary),
                ];
            })
            ->all();
    }

    public function show(string $campaignId, int $page, int $pageSize): array
    {
        $campaign = DB::table('campaigns')->where('id', $campaignId)->first();
        if ($campaign === null) {
            throw new HttpResponseException(response()->json(['detail' => 'Campaign not found.'], 404));
        }

        $messages = DB::table('campaign_messages')
            ->where('campaign_id', $campaignId)
            ->offset(($page - 1) * $pageSize)
            ->limit($pageSize)
            ->get(['customer_id', 'channel', 'recipient', 'status', 'detail'])
            ->map(fn (object $message): array => [
                'customer_id' => $message->customer_id,
                'channel' => $message->channel,
                'to_addr' => $message->recipient,
                'status' => $message->status,
                'detail' => $message->detail,
            ])
            ->all();

        return [
            'id' => $campaign->id,
            'created' => $campaign->created,
            'analysis_id' => $campaign->analysis_id,
            'offer_id' => $campaign->offer_id,
            'channel' => $campaign->channel,
            'mode' => $campaign->mode,
            ...$this->decode($campaign->summary),
            'messages' => $messages,
        ];
    }

    public function unsubscribe(string $address): array
    {
        $normalized = mb_strtolower(trim($address));
        DB::table('suppressions')->upsert(
            [['address' => $normalized, 'created' => now()->toIso8601String()]],
            ['address'],
            ['created'],
        );

        return ['unsubscribed' => $address];
    }

    private function plan(array $input): array
    {
        if (! DB::table('analyses')->where('id', $input['analysis_id'])->exists()) {
            throw new HttpResponseException(response()->json(['detail' => 'Analysis not found.'], 404));
        }

        $offersResponse = app(AiServiceClient::class)->get('/internal/offers')->json();
        $offers = [];
        foreach ($offersResponse as $offer) {
            $offers[$offer['id']] = $offer;
        }

        if ($input['offer_id'] !== null && ! isset($offers[$input['offer_id']])) {
            throw new HttpResponseException(response()->json(['detail' => 'Unknown offer.'], 400));
        }

        if ($input['audience'] === 'selected') {
            if ($input['customer_ids'] === []) {
                throw new HttpResponseException(response()->json(['detail' => 'Select at least one customer.'], 400));
            }

            $customerRows = DB::table('customers')
                ->where('analysis_id', $input['analysis_id'])
                ->whereIn('customer_id', $input['customer_ids'])
                ->get(['data']);
        } else {
            $customerRows = DB::table('customers')
                ->where('analysis_id', $input['analysis_id'])
                ->where('prediction', 'will_leave')
                ->orderByDesc('risk_score')
                ->get(['data']);
        }

        $customers = $customerRows->map(fn (object $row): array => $this->decode($row->data));
        $suppressed = array_fill_keys(
            DB::table('suppressions')->pluck('address')->all(),
            true,
        );
        $plan = [];
        $skipped = [];

        foreach ($customers as $customer) {
            $channel = $input['channel'] === 'smart'
                ? $this->smartChannel($customer)
                : $input['channel'];
            $recipient = in_array($channel, ['sms', 'whatsapp'], true)
                ? (string) ($customer['phone'] ?? '')
                : ($channel === 'email' ? (string) ($customer['email'] ?? '') : '');

            if ($channel === null || $recipient === '') {
                $skipped[] = ['customer_id' => $customer['customer_id'], 'reason' => 'no contact for this channel'];

                continue;
            }
            if (isset($suppressed[mb_strtolower($recipient)])) {
                $skipped[] = ['customer_id' => $customer['customer_id'], 'reason' => 'opted out'];

                continue;
            }

            $offerId = $input['offer_id'] ?: ($customer['suggested_offer'] ?? 'general');
            $offer = $offers[$offerId] ?? $offers['general'] ?? null;
            $offerTitle = $input['lang'] === 'ar'
                ? ($offer['title_ar'] ?? $offer['title'] ?? '')
                : ($offer['title'] ?? '');
            $name = trim((string) ($customer['name'] ?? ''));
            if ($name === '') {
                $name = $input['lang'] === 'ar' ? 'عميلنا العزيز' : 'Customer';
            }
            $body = str_replace(
                ['{name}', '{offer}'],
                [$name, $offerTitle],
                $input['message'],
            );
            $body .= $input['lang'] === 'en'
                ? "\n\nTo stop messages reply STOP / unsubscribe."
                : "\n\nلإيقاف الرسائل ارسل STOP.";
            $subjectName = trim((string) ($customer['name'] ?? ''));
            if ($subjectName === '') {
                $subjectName = $input['lang'] === 'ar' ? 'عميلنا العزيز' : 'Customer';
            }

            $plan[] = [
                'customer' => $customer,
                'channel' => $channel,
                'recipient' => $recipient,
                'body' => $body,
                'subject' => str_replace('{name}', $subjectName, $input['subject']),
            ];
        }

        return [$plan, $skipped];
    }

    private function smartChannel(array $customer): ?string
    {
        if ($this->mode() === 'live') {
            $hasEmail = app(SmtpMailer::class)->isConfigured()
                && (bool) (app(SmtpMailer::class)->settings()['enabled'] ?? false);
            $hasSms = filled(config('services.notifications.twilio_sid'))
                && filled(config('services.notifications.twilio_token'))
                && filled(config('services.notifications.twilio_from'));
            if ($hasEmail && ! $hasSms && ! empty($customer['email'])) {
                return 'email';
            }
            if ($hasSms && ! $hasEmail && ! empty($customer['phone'])) {
                return 'sms';
            }
        }

        return ! empty($customer['phone'])
            ? 'sms'
            : (! empty($customer['email']) ? 'email' : null);
    }

    private function deliver(string $channel, string $recipient, string $body, string $subject): array
    {
        if ($this->mode() === 'dryrun') {
            return ['ok' => true, 'detail' => 'dry-run: not sent'];
        }

        if ($channel === 'email') {
            try {
                app(SmtpMailer::class)->send($recipient, $subject, $body);

                return ['ok' => true, 'detail' => 'sent'];
            } catch (Throwable $error) {
                Log::warning('Campaign email delivery failed.', ['exception' => $error::class]);

                return ['ok' => false, 'detail' => 'Email delivery failed. Check SMTP settings.'];
            }
        }

        $sid = (string) config('services.notifications.twilio_sid');
        $token = (string) config('services.notifications.twilio_token');
        $from = $channel === 'whatsapp'
            ? (string) config('services.notifications.twilio_whatsapp_from')
            : (string) config('services.notifications.twilio_from');

        if ($sid === '' || $token === '' || $from === '') {
            return ['ok' => false, 'detail' => 'Twilio is not configured for this channel.'];
        }

        if ($channel === 'whatsapp') {
            $from = str_starts_with($from, 'whatsapp:') ? $from : 'whatsapp:'.$from;
            $recipient = str_starts_with($recipient, 'whatsapp:') ? $recipient : 'whatsapp:'.$recipient;
        } else {
            $recipient = str_replace('whatsapp:', '', $recipient);
        }

        try {
            $response = Http::asForm()
                ->withBasicAuth($sid, $token)
                ->timeout(15)
                ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", [
                    'From' => $from,
                    'To' => $recipient,
                    'Body' => $body,
                ]);
        } catch (ConnectionException) {
            return ['ok' => false, 'detail' => 'Twilio connection failed.'];
        }

        return $response->successful()
            ? ['ok' => true, 'detail' => 'sent']
            : ['ok' => false, 'detail' => 'Twilio returned HTTP '.$response->status().'.'];
    }

    private function mode(): string
    {
        return config('services.notifications.mode') === 'live' ? 'live' : 'dryrun';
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
