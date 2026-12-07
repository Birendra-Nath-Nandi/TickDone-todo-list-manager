<?php
/**
 * Outgoing mail.
 *
 * PHPMailer is vendored under /api/PHPMailer so the project works without
 * Composer. Configure SMTP in api/config.php.
 */

declare(strict_types=1);

use PHPMailer\PHPMailer\Exception as MailException;
use PHPMailer\PHPMailer\PHPMailer;

require_once __DIR__ . '/PHPMailer/Exception.php';
require_once __DIR__ . '/PHPMailer/PHPMailer.php';
require_once __DIR__ . '/PHPMailer/SMTP.php';

/**
 * @return array{sent: bool, skipped: bool, error: ?string}
 */
function send_app_mail(string $toEmail, string $toName, string $subject, string $htmlBody, string $textBody): array
{
    $settings = APP_CONFIG['mail'];

    if (!$settings['enabled'] || $settings['username'] === '') {
        error_log('[TickDone] Mail disabled - "' . $subject . '" for ' . $toEmail . ' was not sent.');

        return ['sent' => false, 'skipped' => true, 'error' => null];
    }

    $mail = new PHPMailer(true);

    try {
        $mail->isSMTP();
        $mail->Host = $settings['host'];
        $mail->Port = (int) $settings['port'];
        $mail->SMTPAuth = true;
        $mail->Username = $settings['username'];
        $mail->Password = $settings['password'];
        $mail->SMTPSecure = $settings['encryption'] === 'ssl'
            ? PHPMailer::ENCRYPTION_SMTPS
            : PHPMailer::ENCRYPTION_STARTTLS;
        $mail->CharSet = 'UTF-8';
        $mail->Timeout = 15;

        $mail->setFrom($settings['from_address'], $settings['from_name']);
        $mail->addAddress($toEmail, $toName);
        $mail->isHTML(true);
        $mail->Subject = $subject;
        $mail->Body = $htmlBody;
        $mail->AltBody = $textBody;

        $mail->send();

        return ['sent' => true, 'skipped' => false, 'error' => null];
    } catch (MailException $exception) {
        error_log('[TickDone] Mail error: ' . $mail->ErrorInfo);

        return ['sent' => false, 'skipped' => false, 'error' => $mail->ErrorInfo ?: $exception->getMessage()];
    }
}

function send_verification_email(string $toEmail, string $username, string $link): array
{
    $safeLink = e($link);
    $appName = e(APP_CONFIG['app']['name']);

    $html = '<div style="font-family:Segoe UI,Arial,sans-serif;background:#101114;color:#F9F9F9;padding:32px">'
        . '<h2 style="color:#00FFC4;margin:0 0 16px">Welcome to ' . $appName . '</h2>'
        . '<p>Hi ' . e($username) . ',</p>'
        . '<p>Confirm your email address to activate your account.</p>'
        . '<p style="margin:28px 0"><a href="' . $safeLink . '" '
        . 'style="background:#00FFC4;color:#101114;padding:12px 24px;border-radius:8px;'
        . 'text-decoration:none;font-weight:700">Verify my email</a></p>'
        . '<p style="color:#9a9ea8;font-size:13px">If the button does not work, copy this link:<br>' . $safeLink . '</p>'
        . '</div>';

    $text = "Welcome to {$appName}!\r\n\r\n"
        . "Confirm your email address to activate your account:\r\n{$link}\r\n";

    return send_app_mail($toEmail, $username, 'Verify your email for ' . APP_CONFIG['app']['name'], $html, $text);
}

function send_password_reset_email(string $toEmail, string $username, string $link): array
{
    $safeLink = e($link);
    $appName = e(APP_CONFIG['app']['name']);

    $html = '<div style="font-family:Segoe UI,Arial,sans-serif;background:#101114;color:#F9F9F9;padding:32px">'
        . '<h2 style="color:#00FFC4;margin:0 0 16px">Reset your password</h2>'
        . '<p>Hi ' . e($username) . ',</p>'
        . '<p>We received a request to reset the password of your ' . $appName . ' account.</p>'
        . '<p style="margin:28px 0"><a href="' . $safeLink . '" '
        . 'style="background:#00FFC4;color:#101114;padding:12px 24px;border-radius:8px;'
        . 'text-decoration:none;font-weight:700">Choose a new password</a></p>'
        . '<p style="color:#9a9ea8;font-size:13px">This link expires in one hour. '
        . 'If you did not ask for this, you can safely ignore the email.</p>'
        . '</div>';

    $text = "Reset your {$appName} password (link valid for one hour):\r\n{$link}\r\n\r\n"
        . "If you did not request this, ignore the email.\r\n";

    return send_app_mail($toEmail, $username, 'Reset your ' . APP_CONFIG['app']['name'] . ' password', $html, $text);
}
