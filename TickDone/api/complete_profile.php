<?php
/**
 * POST /api/complete_profile.php  { firstName, lastName, dob }
 */

require __DIR__ . '/bootstrap.php';
require_method('POST');
require_json_request();

$userId = require_user();
$body = read_json_body();

$firstName = body_string($body, 'firstName');
$lastName = body_string($body, 'lastName');
$dateOfBirth = body_string($body, 'dob');

$fields = [];

if ($firstName === '') {
    $fields['firstName'] = 'First name is required.';
} elseif (($error = person_name_error($firstName, 'First name')) !== null) {
    $fields['firstName'] = $error;
}

if ($lastName !== '' && ($error = person_name_error($lastName, 'Last name')) !== null) {
    $fields['lastName'] = $error;
}

if ($dateOfBirth === '') {
    $fields['dob'] = 'Date of birth is required.';
} elseif (($error = date_of_birth_error($dateOfBirth)) !== null) {
    $fields['dob'] = $error;
}

if ($fields !== []) {
    fail('Please check the highlighted fields.', 422, $fields);
}

$stmt = $pdo->prepare(
    'UPDATE users
        SET first_name = ?, last_name = ?, dob = ?, profile_completed = 1
      WHERE id = ?'
);
$stmt->execute([
    $firstName,
    $lastName !== '' ? $lastName : null,
    $dateOfBirth,
    $userId,
]);

json_response([
    'success' => true,
    'message' => 'Profile saved.',
    'redirect' => 'app.html',
]);
