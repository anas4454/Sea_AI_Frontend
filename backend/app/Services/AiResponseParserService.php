<?php

namespace App\Services;

class AiResponseParserService
{
    /**
     * @return array<int, array{language: string|null, code: string}>
     */
    public function extractCodeBlocks(string $response): array
    {
        preg_match_all(
            '/```([a-zA-Z0-9_+#.\-]*)[ \t]*\r?\n([\s\S]*?)\r?\n?```/',
            $response,
            $matches,
            PREG_SET_ORDER,
        );

        $blocks = [];
        foreach ($matches as $match) {
            $code = preg_replace('/(?:\r\n|\n|\r)\z/', '', $match[2]) ?? $match[2];
            $language = strtolower(trim($match[1]));
            $blocks[] = [
                'language' => $this->normalizeLanguage($language),
                'code' => $code,
            ];
        }

        return $blocks;
    }

    private function normalizeLanguage(string $language): ?string
    {
        if ($language === '') {
            return null;
        }

        return match ($language) {
            'js', 'jsx' => 'javascript',
            'ts', 'tsx' => 'typescript',
            'py' => 'python',
            'c++' => 'cpp',
            'c#' => 'csharp',
            default => $language,
        };
    }
}
