<?php
/**
 * POST /api/login.php  { username, password }
 * The "username" field accepts either the username or the email address.
 */

require __DIR__ . '/bootstrap.php';
require_method('POST');
require_json_request();

$body = read_json_body();
$identifier = body_string($body, 'username');
$password = (string) ($body['password'] ?? '');

if ($identifier === '' || $password === '') {
    fail('Enter your username (or email) and your password.', 422);
}

$stmt = $pdo->prepare(
    'SELECT id, password, is_verified, profile_completed
       FROM users
      WHERE username = :username OR email = :email
      LIMIT 1'
);
$stmt->execute([':username' => $identifier, ':email' => $identifier]);
$user = $stmt->fetch();

if ($user === false) {
    // Spend roughly the same time as a real verification so response times
    // do not reveal whether an account exists.
    password_verify($password, password_hash('not-a-real-password', PASSWORD_DEFAULT));
    fail('Incorrect username or password.', 401);
}

if (!password_verify($password, $user['password'])) {
    fail('Incorrect username or password.', 401);
}

if (!(bool) $user['is_verified']) {
    fail('Please verify your email address before signing in.', 403);
}

sign_in((int) $user['id']);

if (password_needs_rehash($user['password'], PASSWORD_DEFAULT)) {
    $update = $pdo->prepare('UPDATE users SET password = ? WHERE id = ?');
    $update->execute([password_hash($password, PASSWORD_DEFAULT), (int) $user['id']]);
}

json_response([
    'success' => true,
    'redirect' => (bool) $user['profile_completed'] ? 'app.html' : 'complete_profile.html',
]);
