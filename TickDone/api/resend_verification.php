<?php
/**
 * POST /api/resend_verification.php  { email }
 * Sends a fresh verification link. The response never reveals whether the
 * address belongs to an account.
 */

require __DIR__ . '/bootstrap.php';
require_method('POST');
require_json_request();

$body = read_json_body();
$email = strtolower(body_string($body, 'email'));

if (($error = email_error($email)) !== null) {
    fail($error, 422, ['email' => $error]);
}

$stmt = $pdo->prepare('SELECT id, username, is_verified FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

$response = [
    'success' => true,
    'message' => 'If that address belongs to an unverified account, a new link is on its way.',
];

if ($user !== false && !(bool) $user['is_verified']) {
    $token = bin2hex(random_bytes(32));

    $update = $pdo->prepare('UPDATE users SET verification_token = ? WHERE id = ?');
    $update->execute([$token, (int) $user['id']]);

    require_once __DIR__ . '/mailer.php';

    $verifyLink = api_url('verify.php?token=' . $token);
    $mail = send_verification_email($email, $user['username'], $verifyLink);

    if (APP_CONFIG['app']['debug'] && !$mail['sent']) {
        $response['debug_verification_url'] = $verifyLink;
    }
}

json_response($response);
