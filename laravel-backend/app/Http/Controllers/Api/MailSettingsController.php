<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\SmtpMailer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Throwable;

class MailSettingsController extends Controller
{
    public function show(SmtpMailer $smtp): JsonResponse
    {
        return response()->json($smtp->publicSettings());
    }

    public function update(Request $request, SmtpMailer $smtp): JsonResponse
    {
        $validated = $request->validate([
            'host' => ['required', 'string', 'max:255'],
            'port' => ['required', 'integer', 'between:1,65535'],
            'encryption' => ['required', Rule::in(['tls', 'ssl', 'none'])],
            'username' => ['required', 'string', 'max:255'],
            'password' => ['nullable', 'string', 'max:4096'],
            'clear_password' => ['sometimes', 'boolean'],
            'from_address' => ['required', 'email', 'max:255'],
            'from_name' => ['nullable', 'string', 'max:255'],
            'enabled' => ['required', 'boolean'],
        ]);

        return response()->json($smtp->save($validated));
    }

    public function sendTest(Request $request, SmtpMailer $smtp): JsonResponse
    {
        $validated = $request->validate([
            'recipient' => ['required', 'email', 'max:255'],
        ]);

        try {
            $smtp->send(
                $validated['recipient'],
                'اختبار إعدادات البريد - رَصْد',
                'تم إرسال هذه الرسالة لاختبار إعدادات SMTP في منصة رَصْد.',
            );
        } catch (Throwable $error) {
            Log::warning('SMTP test email failed.', ['exception' => $error::class]);

            return response()->json([
                'detail' => 'فشل إرسال رسالة الاختبار. تحقق من إعدادات SMTP وبيانات الدخول.',
            ], 422);
        }

        return response()->json(['status' => 'sent']);
    }
}
