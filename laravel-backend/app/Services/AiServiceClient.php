<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;

class AiServiceClient
{
    public function get(string $path): Response
    {
        return $this->request($path);
    }

    public function upload(string $path, UploadedFile $file): Response
    {
        return $this->request($path, $file);
    }

    private function request(string $path, ?UploadedFile $file = null): Response
    {
        $baseUrl = rtrim((string) config('services.ai.url'), '/');
        $token = (string) config('services.ai.token');

        if ($baseUrl === '' || $token === '') {
            throw new HttpResponseException(response()->json([
                'detail' => 'The AI service is not configured.',
            ], 503));
        }

        $request = Http::acceptJson()
            ->withHeader('X-AI-Service-Token', $token)
            ->timeout((int) config('services.ai.timeout', 120));

        if ($file !== null) {
            $contents = file_get_contents($file->getRealPath());

            if ($contents === false) {
                throw new HttpResponseException(response()->json([
                    'detail' => 'The uploaded file could not be read.',
                ], 422));
            }

            $request = $request->attach(
                'file',
                $contents,
                $file->getClientOriginalName(),
                ['Content-Type' => $file->getMimeType() ?: 'application/octet-stream'],
            );
        }

        try {
            $response = $file === null
                ? $request->get($baseUrl.$path)
                : $request->post($baseUrl.$path);
        } catch (ConnectionException) {
            throw new HttpResponseException(response()->json([
                'detail' => 'The AI service is unavailable.',
            ], 503));
        }

        if (! $response->successful()) {
            throw new HttpResponseException(response()->json(
                $response->json() ?? ['detail' => 'The AI service rejected the request.'],
                $response->status(),
            ));
        }

        return $response;
    }
}
