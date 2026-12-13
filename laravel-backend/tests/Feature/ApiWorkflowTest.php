<?php

namespace Tests\Feature;

use App\Models\ApiToken;
use App\Models\User;
use App\Services\SmtpMailer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class ApiWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private function authenticate(): string
    {
        $user = User::query()->create([
            'name' => 'Test Admin',
            'username' => 'test-admin',
            'email' => 'test-admin@example.test',
            'password' => Hash::make('12345678'),
        ]);
        $plainToken = Str::random(64);
        ApiToken::query()->create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainToken),
        ]);

        return $plainToken;
    }

    public function test_username_password_login_protects_application_routes(): void
    {
        $user = User::query()->create([
            'name' => 'Ali',
            'username' => 'ali',
            'email' => 'ali@example.test',
            'password' => Hash::make('12345678'),
        ]);

        $this->get('/api/model')
            ->assertUnauthorized();

        $login = $this->postJson('/api/auth/login', [
            'username' => 'ali',
            'password' => '12345678',
        ])->assertOk()
            ->assertJsonPath('user.username', 'ali');

        $token = $login->json('token');
        $this->withToken($token)
            ->get('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('username', 'ali');

        $this->withToken($token)
            ->putJson('/api/auth/account', [
                'username' => 'ali-updated',
                'current_password' => '12345678',
                'password' => '87654321',
                'password_confirmation' => '87654321',
            ])
            ->assertOk()
            ->assertJsonPath('username', 'ali-updated');

        $this->postJson('/api/auth/login', [
            'username' => 'ali',
            'password' => '12345678',
        ])->assertUnauthorized();

        $login = $this->postJson('/api/auth/login', [
            'username' => 'ali-updated',
            'password' => '87654321',
        ])->assertOk();

        $token = $login->json('token');

        $this->withToken($token)
            ->post('/api/auth/logout')
            ->assertOk();

        $this->withToken($token)
            ->get('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_authorized_user_can_delete_customers_and_analyses(): void
    {
        $token = $this->authenticate();
        $analysisId = 'delete000001';

        DB::table('analyses')->insert([
            'id' => $analysisId,
            'filename' => 'test.csv',
            'summary' => '{}',
            'check_json' => '{}',
            'created' => now()->toIso8601String(),
        ]);
        DB::table('customers')->insert([
            'analysis_id' => $analysisId,
            'customer_id' => 'C-DELETE',
            'prediction' => 'will_leave',
            'risk_level' => 'high',
            'risk_score' => 0.9,
            'contract' => 'Month-to-month',
            'data' => '{}',
        ]);

        $this->withToken($token)
            ->delete("/api/analyses/{$analysisId}/customers/C-DELETE")
            ->assertOk()
            ->assertJsonPath('deleted_customer_id', 'C-DELETE');
        $this->assertDatabaseMissing('customers', [
            'analysis_id' => $analysisId,
            'customer_id' => 'C-DELETE',
        ]);

        $this->withToken($token)
            ->delete("/api/analyses/{$analysisId}")
            ->assertOk()
            ->assertJsonPath('deleted_analysis_id', $analysisId);
        $this->assertDatabaseMissing('analyses', ['id' => $analysisId]);
    }

    public function test_smtp_password_is_encrypted_and_never_returned_by_settings_api(): void
    {
        $token = $this->authenticate();
        $password = 'smtp-secret-password';

        $response = $this->withToken($token)->putJson('/api/settings/smtp', [
            'host' => 'smtp.example.test',
            'port' => 587,
            'encryption' => 'tls',
            'username' => 'sender@example.test',
            'password' => $password,
            'from_address' => 'sender@example.test',
            'from_name' => 'RASD',
            'enabled' => true,
        ])->assertOk()
            ->assertJsonPath('configured', true)
            ->assertJsonPath('password_configured', true);

        $stored = DB::table('app_settings')
            ->where('key', 'outbound_smtp')
            ->value('value');
        $this->assertStringNotContainsString($password, $stored);
        $this->assertSame($password, app(SmtpMailer::class)->settings()['password']);

        $this->withToken($token)
            ->getJson('/api/settings/smtp')
            ->assertOk()
            ->assertJsonMissingPath('password')
            ->assertJsonPath('username', 'sender@example.test');

        $this->withToken($token)->putJson('/api/settings/smtp', [
            'host' => 'smtp.example.test',
            'port' => 587,
            'encryption' => 'tls',
            'username' => 'sender@example.test',
            'from_address' => 'sender@example.test',
            'from_name' => 'RASD',
            'enabled' => true,
        ])->assertOk();
        $this->assertSame($password, app(SmtpMailer::class)->settings()['password']);

        $this->withToken($token)->putJson('/api/settings/smtp', [
            'host' => 'smtp.example.test',
            'port' => 587,
            'encryption' => 'tls',
            'username' => 'sender@example.test',
            'clear_password' => true,
            'from_address' => 'sender@example.test',
            'from_name' => 'RASD',
            'enabled' => true,
        ])->assertOk()
            ->assertJsonPath('password_configured', false);
    }

    public function test_ai_routes_require_configuration_and_proxy_model_metadata(): void
    {
        $token = $this->authenticate();

        config([
            'services.ai.url' => null,
            'services.ai.token' => null,
        ]);

        $this->withToken($token)->get('/api/model')
            ->assertServiceUnavailable()
            ->assertJsonPath('detail', 'The AI service is not configured.');

        config([
            'services.ai.url' => 'https://ai.example.test',
            'services.ai.token' => 'test-service-token',
        ]);
        Http::fake([
            'https://ai.example.test/internal/model' => Http::response(['accuracy' => 0.8]),
        ]);

        $this->withToken($token)->get('/api/model')
            ->assertOk()
            ->assertJsonPath('accuracy', 0.8);

        Http::assertSent(fn ($request): bool => $request->hasHeader('X-AI-Service-Token', 'test-service-token')
        );
    }

    public function test_analysis_customer_and_campaign_routes_keep_the_api_contract(): void
    {
        $token = $this->authenticate();

        config([
            'services.ai.url' => 'https://ai.example.test',
            'services.ai.token' => 'test-service-token',
            'services.notifications.mode' => 'dryrun',
            'services.notifications.auto_enabled' => false,
        ]);

        Http::fake([
            'https://ai.example.test/internal/analyze' => Http::response([
                'rows' => [[
                    'customer_id' => 'C-100',
                    'name' => 'Customer',
                    'phone' => '+15550000000',
                    'email' => '',
                    'contract' => 'Month-to-month',
                    'risk_score' => 0.92,
                    'risk_level' => 'high',
                    'prediction' => 'will_leave',
                    'reasons' => [],
                    'main_reason' => 'contract',
                    'suggested_offer' => 'general',
                ]],
                'summary' => [
                    'total' => 1,
                    'will_leave' => 1,
                    'will_stay' => 0,
                    'churn_rate' => 1,
                    'risk_levels' => ['low' => 0, 'medium' => 0, 'high' => 1],
                    'by_contract' => [],
                    'high_risk_reachable' => ['sms' => 1, 'email' => 0, 'unreachable' => 0],
                ],
                'contacts' => [
                    'phone_only' => 1,
                    'email_only' => 0,
                    'both' => 0,
                    'neither' => 0,
                    'invalid_phone' => 0,
                    'invalid_email' => 0,
                ],
                'problem_count' => 0,
                'problems' => [],
            ]),
            'https://ai.example.test/internal/offers' => Http::response([
                ['id' => 'general', 'title' => 'Offer', 'title_ar' => 'عرض', 'when' => []],
            ]),
        ]);

        $analysis = $this->withToken($token)->post('/api/analyze', [
            'file' => UploadedFile::fake()->create('customers.csv', 1, 'text/csv'),
        ])->assertOk()
            ->assertJsonPath('summary.total', 1)
            ->assertJsonPath('auto_notification.enabled', false)
            ->json();

        Http::assertSent(fn ($request): bool => $request->hasFile('file', null, 'customers.csv'));

        $analysisId = $analysis['analysis_id'];

        $this->withToken($token)->get('/api/analyses')
            ->assertOk()
            ->assertJsonPath('0.id', $analysisId)
            ->assertJsonPath('0.will_leave', 1);
        $this->withToken($token)->get("/api/analyses/{$analysisId}/customers?contact=phone")
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('items.0.customer_id', 'C-100');

        $campaign = [
            'analysis_id' => $analysisId,
            'audience' => 'high_risk',
            'channel' => 'smart',
            'lang' => 'ar',
            'message' => 'مرحباً {name}، {offer}',
            'consent' => true,
        ];

        $this->withToken($token)->postJson('/api/campaigns/preview', $campaign)
            ->assertOk()
            ->assertJsonPath('will_send', 1)
            ->assertJsonPath('examples.0.customer_id', 'C-100');
        $sent = $this->withToken($token)->postJson('/api/campaigns', $campaign)
            ->assertOk()
            ->assertJsonPath('mode', 'dryrun')
            ->assertJsonPath('sent', 1)
            ->json();
        $this->withToken($token)->get('/api/campaigns')
            ->assertOk()
            ->assertJsonPath('0.id', $sent['campaign_id']);
        $this->withToken($token)->get('/api/campaigns/'.$sent['campaign_id'])
            ->assertOk()
            ->assertJsonPath('messages.0.to_addr', '+15550000000');
    }
}
