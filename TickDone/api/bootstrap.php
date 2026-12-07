<?php
/**
 * Shared bootstrap for every API endpoint.
 *
 * Responsibilities:
 *   - load configuration and expose it as APP_CONFIG
 *   - create/harden the PHP session
 *   - guarantee JSON error responses instead of PHP notices
 *   - provide small helpers used by the endpoints
 */

declare(strict_types=1);

if (defined('TICKDONE_BOOTSTRAPPED')) {
    return;
}
define('TICKDONE_BOOTSTRAPPED', true);

$config = require __DIR__ . '/config.php';
define('APP_CONFIG', $config);

// Never let a PHP warning corrupt a JSON body; log it instead.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

require __DIR__ . '/validators.php';

/* -------------------------------------------------------------------------
 * Responses
 * ---------------------------------------------------------------------- */

function json_response(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Rejects the request with a JSON error. Field level messages can be passed
 * so the UI can highlight the offending input.
 */
function fail(string $message, int $status = 400, array $fields = []): void
{
    $payload = ['error' => $message];
    if ($fields !== []) {
        $payload['fields'] = $fields;
    }

    json_response($payload, $status);
}

/* -------------------------------------------------------------------------
 * Error handling
 * ---------------------------------------------------------------------- */

set_exception_handler(static function (Throwable $exception): void {
    error_log('[TickDone] ' . $exception);

    if (headers_sent()) {
        return;
    }

    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'error' => APP_CONFIG['app']['debug']
            ? 'Internal error: ' . $exception->getMessage()
            : 'Something went wrong on our side. Please try again.',
    ]);
});

register_shutdown_function(static function (): void {
    $error = error_get_last();
    if ($error === null) {
        return;
    }

    $fatal = [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR];
    if (!in_array($error['type'], $fatal, true) || headers_sent()) {
        return;
    }

    error_log('[TickDone] Fatal error: ' . $error['message']);
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Something went wrong on our side. Please try again.']);
});

/* -------------------------------------------------------------------------
 * Request helpers
 * ---------------------------------------------------------------------- */

function is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
        return true;
    }

    if ((int) ($_SERVER['SERVER_PORT'] ?? 0) === 443) {
        return true;
    }

    $forwarded = strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));

    return $forwarded === 'https';
}

function request_method(): string
{
    return strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
}

function require_method(string ...$allowed): void
{
    $method = request_method();

    if (!in_array($method, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        fail('This endpoint does not support ' . $method . ' requests.', 405);
    }
}

/**
 * JSON bodies cannot be produced by a plain cross-site HTML form, so
 * requiring them is a cheap and effective CSRF guard for state changes.
 */
function require_json_request(): void
{
    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));

    if (!str_starts_with($contentType, 'application/json')) {
        fail('Expected an application/json request body.', 415);
    }
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');

    if ($raw === false || trim($raw) === '') {
        return [];
    }

    $decoded = json_decode($raw, true);

    if (!is_array($decoded)) {
        fail('The request body is not valid JSON.');
    }

    return $decoded;
}

/** Trimmed string from the JSON body (never null). */
function body_string(array $body, string $key, string $default = ''): string
{
    $value = $body[$key] ?? $default;

    return is_scalar($value) ? trim((string) $value) : $default;
}

function body_int(array $body, string $key): ?int
{
    $value = $body[$key] ?? null;

    if ($value === null || $value === '') {
        return null;
    }

    if (!is_scalar($value) || !preg_match('/^-?\d+$/', (string) $value)) {
        return null;
    }

    return (int) $value;
}

/* -------------------------------------------------------------------------
 * Session
 * ---------------------------------------------------------------------- */

if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => is_https(),
    ]);

    session_name('TICKDONE_SESSION');
    session_start();
}

function current_user_id(): ?int
{
    $userId = $_SESSION['user_id'] ?? null;

    return is_int($userId) ? $userId : null;
}

function require_user(): int
{
    $userId = current_user_id();

    if ($userId === null) {
        fail('You need to sign in to do that.', 401);
    }

    return $userId;
}

/** Logs the given user in and rotates the session id (session fixation guard). */
function sign_in(int $userId): void
{
    session_regenerate_id(true);
    $_SESSION = [
        'user_id' => $userId,
        'last_activity' => time(),
    ];
}

function sign_out(): void
{
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'],
        ]);
    }

    session_destroy();
}

/* -------------------------------------------------------------------------
 * URLs
 * ---------------------------------------------------------------------- */

/**
 * Absolute URL of the application root, e.g. http://localhost/TickDone
 * (no trailing slash).
 */
function app_base_url(): string
{
    static $base = null;

    if ($base !== null) {
        return $base;
    }

    $configured = APP_CONFIG['app']['base_url'] ?? null;
    if (is_string($configured) && $configured !== '') {
        return $base = rtrim($configured, '/');
    }

    $host = (string) ($_SERVER['HTTP_HOST'] ?? 'localhost');
    if (!preg_match('/^[A-Za-z0-9.\-:\[\]]+$/', $host)) {
        $host = 'localhost';
    }

    $script = str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'));

    // dirname() returns a backslash on Windows, so normalise before trimming.
    $root = str_replace('\\', '/', dirname(dirname($script)));
    $root = rtrim($root, '/');

    if ($root === '.') {
        $root = '';
    }

    return $base = (is_https() ? 'https' : 'http') . '://' . $host . $root;
}

/** URL for a file that lives in the application root (HTML pages, ...). */
function root_url(string $path): string
{
    return app_base_url() . '/' . ltrim($path, '/');
}

/** URL for a file that lives in /api. */
function api_url(string $path): string
{
    return app_base_url() . '/api/' . ltrim($path, '/');
}

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Minimal themed page used by endpoints that answer with HTML (e-mail links).
 */
function render_notice(string $title, string $message, string $linkHref = '', string $linkLabel = ''): void
{
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');

    $link = $linkHref !== ''
        ? '<a class="notice-link" href="' . e($linkHref) . '">' . e($linkLabel) . '</a>'
        : '';

    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<title>' . e($title) . ' - TickDone</title>'
        . '<link rel="icon" type="image/png" href="' . e(root_url('assets/images/logo.png')) . '">'
        . '<style>'
        . 'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;'
        . 'background:#101114;color:#F9F9F9;font-family:"Segoe UI",Tahoma,Geneva,Verdana,sans-serif;padding:24px}'
        . '.notice{max-width:460px;width:100%;background:#1C1D20;border:1px solid #4A4D57;border-radius:16px;'
        . 'padding:40px 32px;text-align:center}'
        . '.notice img{width:72px;height:72px;object-fit:contain;margin-bottom:16px}'
        . '.notice h1{font-size:1.5rem;margin:0 0 12px;color:#00FFC4}'
        . '.notice p{color:#9a9ea8;line-height:1.6;margin:0 0 24px}'
        . '.notice-link{display:inline-block;padding:12px 24px;border-radius:8px;background:#00FFC4;'
        . 'color:#101114;text-decoration:none;font-weight:700}'
        . '</style></head><body><div class="notice">'
        . '<img src="' . e(root_url('assets/images/logo.png')) . '" alt="">'
        . '<h1>' . e($title) . '</h1><p>' . e($message) . '</p>' . $link
        . '</div></body></html>';

    exit;
}

/* -------------------------------------------------------------------------
 * Database
 * ---------------------------------------------------------------------- */

require __DIR__ . '/db.php';
