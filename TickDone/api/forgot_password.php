<?php
/**
 * POST /api/forgot_password.php  { email }
 * Sends a one-hour password reset link. The answer is always the same so the
 * endpoint cannot be used to discover which addresses have accounts.
 */

require __DIR__ . '/bootstrap.php';
require_method('POST');
require_json_request();

$body = read_json_body();
$email = strtolower(body_string($body, 'email'));

if (($error = email_error($email)) !== null) {
    fail($error, 422, ['email' => $error]);
}

$response = [
    'success' => true,
    'message' => 'If an account with that email exists, we have sent a password reset link.',
];

$stmt = $pdo->prepare('SELECT id, username FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if ($user !== false) {
    $token = bin2hex(random_bytes(32));
    $expires = (new DateTimeImmutable('+1 hour'))->format('Y-m-d H:i:s');

    $update = $pdo->prepare(
        'UPDATE users SET password_reset_token = ?, password_reset_expires = ? WHERE id = ?'
    );
    $update->execute([$token, $expires, (int) $user['id']]);

    require_once __DIR__ . '/mailer.php';

    $resetLink = root_url('reset_password.html?token=' . $token);
    $mail = send_password_reset_email($email, $user['username'], $resetLink);

    if (APP_CONFIG['app']['debug'] && !$mail['sent']) {
        $response['debug_reset_url'] = $resetLink;
        $response['mail_error'] = $mail['error'];
    }
}

json_response($response);
