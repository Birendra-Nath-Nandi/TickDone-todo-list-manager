<?php
/**
 * GET /api/check_session.php
 * Tells the client whether a session is active and whether the profile step is done.
 */

require __DIR__ . '/bootstrap.php';
require_method('GET');

$userId = current_user_id();

if ($userId === null) {
    json_response(['loggedIn' => false, 'profileCompleted' => false]);
}

$stmt = $pdo->prepare('SELECT username, profile_completed FROM users WHERE id = ? LIMIT 1');
$stmt->execute([$userId]);
$user = $stmt->fetch();

if ($user === false) {
    // Session points at a user that no longer exists.
    sign_out();
    json_response(['loggedIn' => false, 'profileCompleted' => false]);
}

json_response([
    'loggedIn' => true,
    'username' => $user['username'],
    'profileCompleted' => (bool) $user['profile_completed'],
]);
