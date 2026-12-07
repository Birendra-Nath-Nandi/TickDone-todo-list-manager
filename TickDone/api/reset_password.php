<?php
/**
 * POST /api/reset_password.php  { token, password }
 */

require __DIR__ . '/bootstrap.php';
require_method('POST');
require_json_request();

$body = read_json_body();
$token = body_string($body, 'token');
$password = (string) ($body['password'] ?? '');

if ($token === '' || !preg_match('/^[a-f0-9]{64}$/', $token)) {
    fail('This password reset link is not valid.', 422);
}

if (($error = password_error($password)) !== null) {
    fail($error, 422, ['password' => $error]);
}

$stmt = $pdo->prepare(
    'SELECT id, password_reset_expires FROM users WHERE password_reset_token = ? LIMIT 1'
);
$stmt->execute([$token]);
$user = $stmt->fetch();

if ($user === false) {
    fail('This password reset link is invalid or has already been used.', 422);
}

$expiresAt = $user['password_reset_expires'] === null
    ? false
    : strtotime((string) $user['password_reset_expires']);

if ($expiresAt === false || $expiresAt < time()) {
    $clear = $pdo->prepare(
        'UPDATE users SET password_reset_token = NULL, password_reset_expires = NULL WHERE id = ?'
    );
    $clear->execute([(int) $user['id']]);

    fail('This password reset link has expired. Please request a new one.', 410);
}

$update = $pdo->prepare(
    'UPDATE users
        SET password = ?, password_reset_token = NULL, password_reset_expires = NULL
      WHERE id = ?'
);
$update->execute([password_hash($password, PASSWORD_DEFAULT), (int) $user['id']]);

json_response([
    'success' => true,
    'message' => 'Your password has been updated. You can sign in with it now.',
]);
