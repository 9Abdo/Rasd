<?php

namespace App\Services;

use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use RuntimeException;

class SmtpMailer
{
    public function settings(): array
    {
        $stored = DB::table('app_settings')
            ->where('key', 'outbound_smtp')
            ->value('value');

        if (! $stored) {
            return [];
        }

        $settings = json_decode(Crypt::decryptString($stored), true, 512, JSON_THROW_ON_ERROR);

        return is_array($settings) ? $settings : [];
    }

    public function publicSettings(): array
    {
        $settings = $this->settings();

        return [
            'configured' => $this->isConfigured($settings),
            'host' => $settings['host'] ?? '',
            'port' => $settings['port'] ?? 587,
            'encryption' => $settings['encryption'] ?? 'tls',
            'username' => $settings['username'] ?? '',
            'from_address' => $settings['from_address'] ?? '',
            'from_name' => $settings['from_name'] ?? '',
            'password_configured' => ! empty($settings['password']),
            'enabled' => (bool) ($settings['enabled'] ?? false),
        ];
    }

    public function save(array $input): array
    {
        $current = $this->settings();
        $settings = [
            'host' => trim($input['host']),
            'port' => (int) $input['port'],
            'encryption' => $input['encryption'],
            'username' => trim($input['username']),
            'password' => ! empty($input['clear_password'])
                ? ''
                : (($input['password'] ?? '') !== '' ? $input['password'] : ($current['password'] ?? '')),
            'from_address' => strtolower(trim($input['from_address'])),
            'from_name' => trim($input['from_name']),
            'enabled' => (bool) $input['enabled'],
        ];

        $now = now();
        $record = [
            'value' => Crypt::encryptString(json_encode($settings, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE)),
            'updated_at' => $now,
        ];
        if (! DB::table('app_settings')->where('key', 'outbound_smtp')->exists()) {
            $record['created_at'] = $now;
        }
        DB::table('app_settings')->updateOrInsert(['key' => 'outbound_smtp'], $record);

        return $this->publicSettings();
    }

    public function isConfigured(?array $settings = null): bool
    {
        $settings ??= $this->settings();

        return ! empty($settings['host'])
            && ! empty($settings['port'])
            && ! empty($settings['username'])
            && ! empty($settings['password'])
            && ! empty($settings['from_address']);
    }

    public function send(string $recipient, string $subject, string $body): void
    {
        $settings = $this->settings();
        if (! $this->isConfigured($settings) || empty($settings['enabled'])) {
            throw new RuntimeException('Outgoing SMTP is not configured or enabled.');
        }

        $scheme = match ($settings['encryption'] ?? 'tls') {
            'ssl' => 'smtps',
            'none' => 'smtp',
            default => 'smtp',
        };

        Mail::build([
            'name' => 'outbound-smtp',
            'transport' => 'smtp',
            'scheme' => $scheme,
            'host' => $settings['host'],
            'port' => (int) $settings['port'],
            'username' => $settings['username'],
            'password' => $settings['password'],
            'auto_tls' => ($settings['encryption'] ?? 'tls') !== 'none',
            'timeout' => 15,
            'from' => [
                'address' => $settings['from_address'],
                'name' => $settings['from_name'] ?: config('app.name'),
            ],
        ])->raw($body, function ($message) use ($recipient, $subject): void {
            $message->to($recipient)->subject($subject);
        });
    }
}
