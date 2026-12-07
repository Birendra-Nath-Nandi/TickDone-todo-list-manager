<?php
/**
 * GET /api/get_profile.php
 */

require __DIR__ . '/bootstrap.php';
require_method('GET');

$userId = require_user();

$stmt = $pdo->prepare(
    'SELECT username, email, first_name, last_name, dob, created_at, profile_completed
       FROM users
      WHERE id = ?
      LIMIT 1'
);
$stmt->execute([$userId]);
$user = $stmt->fetch();

if ($user === false) {
    fail('Your account could not be found.', 404);
}

$birthDate = $user['dob'] !== null ? parse_date((string) $user['dob']) : null;
$createdAt = new DateTimeImmutable((string) $user['created_at']);

json_response([
    'username' => $user['username'],
    'email' => $user['email'],
    'first_name' => $user['first_name'] ?? '',
    'last_name' => $user['last_name'] ?? '',
    'age' => $birthDate !== null ? age_on($birthDate, new DateTimeImmutable('today')) : null,
    'joining_date' => $createdAt->format('d F Y'),
    'profile_completed' => (bool) $user['profile_completed'],
]);
