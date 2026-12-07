<?php
/**
 * GET/POST /api/logout.php
 * Ends the session and sends the visitor back to the sign-in page.
 */

require __DIR__ . '/bootstrap.php';
require_method('GET', 'POST');

sign_out();

header('Location: ' . root_url('login.html'), true, 302);
exit;
