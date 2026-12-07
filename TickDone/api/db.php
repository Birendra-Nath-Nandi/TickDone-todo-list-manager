<?php
/**
 * PDO connection factory.
 *
 * Included by bootstrap.php, which leaves the resulting connection in the
 * $pdo variable for the calling endpoint.
 */

declare(strict_types=1);

if (!defined('APP_CONFIG')) {
    http_response_code(500);
    exit('Configuration was not loaded.');
}

$db = APP_CONFIG['db'];
$dsn = sprintf(
    'mysql:host=%s;port=%s;dbname=%s;charset=%s',
    $db['host'],
    $db['port'],
    $db['name'],
    $db['charset']
);

$pdoOptions = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

// Makes rowCount() report matched (not only changed) rows, so endpoints can
// tell a 404 apart from a harmless no-op update.
if (defined('PDO::MYSQL_ATTR_FOUND_ROWS')) {
    $pdoOptions[PDO::MYSQL_ATTR_FOUND_ROWS] = true;
}

try {
    $pdo = new PDO($dsn, $db['user'], $db['pass'], $pdoOptions);
} catch (PDOException $exception) {
    error_log('[TickDone] Database connection failed: ' . $exception->getMessage());

    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'error' => 'The database is unavailable right now. Please try again in a moment.',
    ]);
    exit;
}
