/**
 * "Check your inbox" page: optional development link + resend verification.
 */
(function () {
    'use strict';

    const TD = window.TD;
    const DEBUG_KEY = 'tickdone.debugVerify';
    const EMAIL_KEY = 'tickdone.signupEmail';

    document.addEventListener('DOMContentLoaded', function () {
        const form = document.getElementById('resend-form');
        const message = document.getElementById('form-message');

        const debugUrl = sessionStorage.getItem(DEBUG_KEY);
        if (debugUrl) {
            const note = document.getElementById('debug-note');
            if (note) {
                note.hidden = false;
                note.className = 'site-note';
                note.replaceChildren(
                    TD.h('span', {}, 'Development mode - mail is disabled. '),
                    TD.h('a', { href: debugUrl }, 'Verify this account now')
                );
            }
        }

        if (!form) {
            return;
        }

        const emailField = form.elements.email;
        const rememberedEmail = sessionStorage.getItem(EMAIL_KEY);

        if (rememberedEmail && !emailField.value) {
            emailField.value = rememberedEmail;
        }

        form.addEventListener('submit', async function (event) {
            event.preventDefault();
            message.textContent = '';
            message.className = '';

            const button = form.querySelector('.auth-button');
            TD.setBusy(button, true);

            try {
                const result = await TD.api('api/resend_verification.php', {
                    method: 'POST',
                    body: { email: emailField.value.trim() },
                });

                message.textContent = result.message;
                message.className = 'success';

                if (result.debug_verification_url) {
                    const note = document.getElementById('debug-note');
                    if (note) {
                        note.hidden = false;
                        note.className = 'site-note';
                        note.replaceChildren(
                            TD.h('span', {}, 'Development mode - mail is disabled. '),
                            TD.h('a', { href: result.debug_verification_url }, 'Verify this account now')
                        );
                    }
                }
            } catch (error) {
                message.textContent = error.message;
                message.className = 'error';
            } finally {
                TD.setBusy(button, false);
            }
        });
    });
})();
