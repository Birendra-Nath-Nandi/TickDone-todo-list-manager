<?php
/**
 * TickDone configuration.
 *
 * Everything the application needs to talk to MySQL and send mail lives here.
 * The defaults match a stock XAMPP/WAMP install (root user, empty password).
 * Values can be overridden with environment variables so the same files can be
 * deployed without editing them.
 */

return [
    'app' => [
        'name' => 'TickDone',

        /*
         * When true, the API returns friendly error details and includes the
         * verification / reset link in the JSON response whenever outgoing
         * mail is disabled. Turn this OFF before putting the app online.
         */
        'debug' => true,

        /*
         * Absolute URL of the application root, e.g. "https://tickdone.example.com".
         * Leave null to detect it from the current request (works for XAMPP
         * sub-folders such as http://localhost/TickDone).
         */
        'base_url' => null,
    ],

    'db' => [
        'host' => getenv('TICKDONE_DB_HOST') ?: '127.0.0.1',
        'port' => getenv('TICKDONE_DB_PORT') ?: '3306',
        'name' => getenv('TICKDONE_DB_NAME') ?: 'tickdone_db',
        'user' => getenv('TICKDONE_DB_USER') ?: 'root',
        'pass' => getenv('TICKDONE_DB_PASS') ?: '',
        'charset' => 'utf8mb4',
    ],

    'mail' => [
        /*
         * Set to true once the SMTP details below are filled in.
         * While disabled, verification and reset links are simply not emailed
         * (and, in debug mode, are returned by the API instead).
         */
        'enabled' => false,

        'host' => 'smtp.gmail.com',
        'port' => 587,
        'encryption' => 'tls',       // 'tls' (587) or 'ssl' (465)
        'username' => '',            // e.g. your.address@gmail.com
        'password' => '',            // Gmail App Password, not your account password
        'from_address' => 'no-reply@tickdone.local',
        'from_name' => 'TickDone',
    ],
];
