<?php
/**
 * Shared validation rules.
 *
 * Every rule lives here so the browser and the server cannot drift apart:
 * the JavaScript rules in assets/js/forms.js mirror these exact expressions.
 */

declare(strict_types=1);

const USERNAME_PATTERN = '/^[a-zA-Z0-9_-]{3,20}$/';
const PASSWORD_PATTERN = '/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/';
const PERSON_NAME_PATTERN = "/^[\p{L}][\p{L} '\-]*$/u";
const NAME_MIN_AGE = 5;
const NAME_MAX_AGE = 120;

const MAX_TASK_LENGTH = 255;
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_LIST_NAME_LENGTH = 100;

function text_length(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value) : strlen($value);
}

function username_error(string $username): ?string
{
    if (!preg_match(USERNAME_PATTERN, $username)) {
        return 'Username must be 3-20 characters and use only letters, numbers, underscores or hyphens.';
    }

    return null;
}

function email_error(string $email): ?string
{
    if ($email === '') {
        return 'Email address is required.';
    }

    if (text_length($email) > 100 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return 'Please enter a valid email address.';
    }

    return null;
}

function password_error(string $password): ?string
{
    if (!preg_match(PASSWORD_PATTERN, $password)) {
        return 'Password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number and a symbol.';
    }

    return null;
}

function person_name_error(string $name, string $label = 'Name'): ?string
{
    if (text_length($name) > 50) {
        return $label . ' is too long (50 characters maximum).';
    }

    if (!preg_match(PERSON_NAME_PATTERN, $name)) {
        return $label . ' may only contain letters, spaces, apostrophes and hyphens.';
    }

    return null;
}

function parse_date(string $value): ?DateTimeImmutable
{
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    $errors = DateTimeImmutable::getLastErrors();

    if ($date === false || ($errors !== false && ($errors['warning_count'] > 0 || $errors['error_count'] > 0))) {
        return null;
    }

    return $date;
}

function age_on(DateTimeImmutable $birthDate, DateTimeImmutable $today): int
{
    return $today->diff($birthDate)->y;
}

function date_of_birth_error(string $value): ?string
{
    $birthDate = parse_date($value);
    if ($birthDate === null) {
        return 'Please enter a valid date of birth.';
    }

    $today = new DateTimeImmutable('today');

    if ($birthDate > $today) {
        return 'Date of birth cannot be in the future.';
    }

    $age = age_on($birthDate, $today);
    if ($age < NAME_MIN_AGE || $age > NAME_MAX_AGE) {
        return 'Please enter a realistic date of birth.';
    }

    return null;
}

/**
 * Normalises an optional YYYY-MM-DD value.
 * Returns [valid, normalisedValue].
 *
 * @return array{0: bool, 1: ?string}
 */
function normalize_optional_date(mixed $value): array
{
    if ($value === null || $value === '' ) {
        return [true, null];
    }

    if (!is_string($value)) {
        return [false, null];
    }

    $trimmed = trim($value);
    if ($trimmed === '') {
        return [true, null];
    }

    $parsed = parse_date($trimmed);
    if ($parsed === null) {
        return [false, null];
    }

    return [true, $parsed->format('Y-m-d')];
}
