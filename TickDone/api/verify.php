<?php
/**
 * GET /api/verify.php?token=...
 * Verifies an email address, signs the user in and forwards them to the
 * profile completion step.
 */

require __DIR__ . '/bootstrap.php';
require_method('GET');

$token = trim((string) ($_GET['token'] ?? ''));

if ($token === '' || !preg_match('/^[a-f0-9]{64}$/', $token)) {
    render_notice(
        'Invalid link',
        'This verification link is not valid. Request a new one to activate your account.',
        root_url('verify_email.html'),
        'Send a new link'
    );
}

$stmt = $pdo->prepare('SELECT id, profile_completed FROM users WHERE verification_token = ? LIMIT 1');
$stmt->execute([$token]);
$user = $stmt->fetch();

if ($user === false) {
    render_notice(
        'Link already used',
        'This verification link has expired or was already used. If your account is verified you can sign in, otherwise request a fresh link.',
        root_url('login.html'),
        'Go to sign in'
    );
}

$update = $pdo->prepare(
    'UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?'
);
$update->execute([(int) $user['id']]);

sign_in((int) $user['id']);

$destination = (bool) $user['profile_completed'] ? 'app.html' : 'complete_profile.html';

header('Location: ' . root_url($destination), true, 302);
exit;
