<?php

function sendAuthJson(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');

    echo json_encode(
        $payload,
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
    );
}

function configureAuthCors(array $allowedMethods): void
{
    header('Vary: Origin');

    $configuredOrigins = getenv('FRONTEND_ORIGINS');
    if ($configuredOrigins === false || trim($configuredOrigins) === '') {
        $configuredOrigins = 'http://localhost:3000,http://127.0.0.1:3000';
    }

    $allowedOrigins = array_values(array_filter(
        array_map('trim', explode(',', $configuredOrigins)),
        static function (string $origin): bool {
            return $origin !== ''
                && $origin !== '*'
                && preg_match('~\Ahttps?://[^/]+\z~i', $origin) === 1;
        }
    ));

    $requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($requestOrigin !== '') {
        if (!in_array($requestOrigin, $allowedOrigins, true)) {
            sendAuthJson(403, ['message' => 'Origin is not allowed.']);
            exit;
        }

        header('Access-Control-Allow-Origin: ' . $requestOrigin);
        header('Access-Control-Allow-Credentials: true');
    }

    $methods = array_merge($allowedMethods, ['OPTIONS']);
    header('Access-Control-Allow-Methods: ' . implode(', ', $methods));
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Max-Age: 600');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function requireAuthMethod(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method . ', OPTIONS');
        sendAuthJson(405, ['message' => $method . ' is required.']);
        exit;
    }
}

function startAuthSession(bool $rememberMe = false): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $isHttps = !empty($_SERVER['HTTPS'])
        && strtolower((string) $_SERVER['HTTPS']) !== 'off';
    $sameSite = getenv('SESSION_COOKIE_SAMESITE');

    if ($sameSite === false || $sameSite === '') {
        $sameSite = 'Lax';
    } else {
        $sameSite = ucfirst(strtolower($sameSite));
    }

    if (!in_array($sameSite, ['Lax', 'Strict', 'None'], true)) {
        throw new RuntimeException('Invalid session cookie SameSite configuration.');
    }

    if ($sameSite === 'None' && !$isHttps) {
        throw new RuntimeException('SameSite=None requires HTTPS.');
    }

    $rememberLifetime = 60 * 60 * 24 * 30;
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');
    ini_set('session.gc_maxlifetime', (string) $rememberLifetime);
    session_name('EWURESEARCHHUBSESSID');
    session_set_cookie_params([
        'lifetime' => $rememberMe ? $rememberLifetime : 0,
        'path' => '/',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => $sameSite,
    ]);

    if (!session_start()) {
        throw new RuntimeException('Unable to start an authentication session.');
    }
}

function destroyAuthSession(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        return;
    }

    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $cookieParams = session_get_cookie_params();
        $cookieOptions = [
            'expires' => time() - 42000,
            'path' => $cookieParams['path'] ?: '/',
            'secure' => $cookieParams['secure'],
            'httponly' => $cookieParams['httponly'],
            'samesite' => $cookieParams['samesite'] ?? 'Lax',
        ];

        if (!empty($cookieParams['domain'])) {
            $cookieOptions['domain'] = $cookieParams['domain'];
        }

        setcookie(session_name(), '', $cookieOptions);
    }

    session_destroy();
}

function allowedUserRoles(): array
{
    return ['ADMIN', 'FACULTY', 'STUDENT'];
}
