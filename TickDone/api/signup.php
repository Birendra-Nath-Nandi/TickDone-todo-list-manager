<?php
/**
 * POST /api/signup.php  { username, email, password }
 * Creates the account and sends the verification email.
 */

require __DIR__ . '/bootstrap.php';
require_method('POST');
require_json_request();

$body = read_json_body();
$username = body_string($body, 'username');
$email = strtolower(body_string($body, 'email'));
$password = (string) ($body['password'] ?? '');

$fields = [];
if (($error = username_error($username)) !== null) {
    $fields['username'] = $error;
}
if (($error = email_error($email)) !== null) {
    $fields['email'] = $error;
}
if (($error = password_error($password)) !== null) {
    $fields['password'] = $error;
}

if ($fields !== []) {
    fail('Please check the highlighted fields.', 422, $fields);
}

$existingUsername = $pdo->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
$existingUsername->execute([$username]);
if ($existingUsername->fetch() !== false) {
    fail('That username is already taken.', 409, ['username' => 'That username is already taken.']);
}

$existingEmail = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$existingEmail->execute([$email]);
if ($existingEmail->fetch() !== false) {
    fail('An account with that email already exists.', 409, ['email' => 'An account with that email already exists.']);
}

$verificationToken = bin2hex(random_bytes(32));
$passwordHash = password_hash($password, PASSWORD_DEFAULT);

$insert = $pdo->prepare(
    'INSERT INTO users (username, email, password, verification_token) VALUES (?, ?, ?, ?)'
);

try {
    $insert->execute([$username, $email, $passwordHash, $verificationToken]);
} catch (PDOException $exception) {
    // Unique constraint - someone registered the same value a moment earlier.
    if ($exception->getCode() === '23000') {
        fail('That username or email is already registered.', 409);
    }
    throw $exception;
}

require_once __DIR__ . '/mailer.php';

$verifyLink = api_url('verify.php?token=' . $verificationToken);
$mail = send_verification_email($email, $username, $verifyLink);

$response = [
    'success' => true,
    'message' => 'Account created. Check your inbox to verify your email address.',
    'email' => $email,
];

if (APP_CONFIG['app']['debug'] && !$mail['sent']) {
    $response['debug_verification_url'] = $verifyLink;
    $response['mail_error'] = $mail['error'];
}

json_response($response, 201);
