/**
 * Sign in, sign up, forgot password and reset password pages.
 *
 * One file drives four pages; each block only runs when its form exists.
 */
(function () {
    'use strict';

    const TD = window.TD;
    const DEBUG_VERIFY_KEY = 'tickdone.debugVerify';
    const SIGNUP_EMAIL_KEY = 'tickdone.signupEmail';

    document.addEventListener('DOMContentLoaded', function () {
        setupPasswordToggles();

        const loginForm = document.getElementById('login-form');
        const signupForm = document.getElementById('signup-form');
        const forgotForm = document.getElementById('forgot-form');
        const resetForm = document.getElementById('reset-form');

        if (loginForm) {
            setupLogin(loginForm);
        }
        if (signupForm) {
            setupSignup(signupForm);
        }
        if (forgotForm) {
            setupForgotPassword(forgotForm);
        }
        if (resetForm) {
            setupResetPassword(resetForm);
        }
    });

    /* ---------------------------------------------------------------------
     * Password visibility
     * ------------------------------------------------------------------ */

    function setupPasswordToggles() {
        document.querySelectorAll('.password-toggle').forEach(function (toggle) {
            toggle.addEventListener('click', function () {
                const wrapper = toggle.closest('.password-wrapper');
                const input = wrapper ? wrapper.querySelector('input') : null;

                if (!input) {
                    return;
                }

                const show = input.type === 'password';
                input.type = show ? 'text' : 'password';
                toggle.setAttribute('aria-pressed', show ? 'true' : 'false');
                toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
                input.focus();
            });
        });
    }

    /* ---------------------------------------------------------------------
     * Sign in
     * ------------------------------------------------------------------ */

    function setupLogin(form) {
        TD.setupForm(form, async function (context) {
            const result = await TD.api('api/login.php', {
                method: 'POST',
                body: {
                    username: form.elements.username.value.trim(),
                    password: form.elements.password.value,
                },
            });

            context.show('Signed in. Taking you to your tasks...', 'success');
            window.location.href = result.redirect || 'app.html';
        });
    }

    /* ---------------------------------------------------------------------
     * Sign up
     * ------------------------------------------------------------------ */

    function setupSignup(form) {
        const password = form.elements.password;
        const confirmation = form.elements['confirm-password'];

        function passwordsMatch() {
            const matches = password.value === confirmation.value;

            TD.validation.showError(confirmation, matches ? '' : 'Passwords do not match.');

            return matches;
        }

        confirmation.addEventListener('input', passwordsMatch);
        password.addEventListener('input', function () {
            if (confirmation.value !== '') {
                passwordsMatch();
            }
        });

        TD.setupForm(form, async function () {
            const email = form.elements.email.value.trim();

            const result = await TD.api('api/signup.php', {
                method: 'POST',
                body: {
                    username: form.elements.username.value.trim(),
                    email: email,
                    password: form.elements.password.value,
                },
            });

            sessionStorage.setItem(SIGNUP_EMAIL_KEY, email);

            if (result.debug_verification_url) {
                sessionStorage.setItem(DEBUG_VERIFY_KEY, result.debug_verification_url);
            } else {
                sessionStorage.removeItem(DEBUG_VERIFY_KEY);
            }

            window.location.href = 'verify_email.html';
        }, { beforeSubmit: passwordsMatch });
    }

    /* ---------------------------------------------------------------------
     * Forgot password
     * ------------------------------------------------------------------ */

    function setupForgotPassword(form) {
        TD.setupForm(form, async function (context) {
            const result = await TD.api('api/forgot_password.php', {
                method: 'POST',
                body: { email: form.elements.email.value.trim() },
            });

            if (result.debug_reset_url) {
                context.show(result.message, 'success');
                showDebugLink(form, result.debug_reset_url);
                return;
            }

            context.show(result.message, 'success');
        });
    }

    /* ---------------------------------------------------------------------
     * Reset password
     * ------------------------------------------------------------------ */

    function setupResetPassword(form) {
        const token = new URLSearchParams(window.location.search).get('token');
        const passwordField = form.elements.password;
        const confirmationField = form.elements['confirm-password'];
        const confirmationGroup = confirmationField.closest('.input-group');

        if (!token) {
            renderFatalError(form, 'This reset link is incomplete. Please request a new one.');
            return;
        }

        function checkMatch() {
            const matches = passwordField.value === confirmationField.value;

            TD.validation.showError(confirmationField, matches ? '' : 'Passwords do not match.');

            return matches;
        }

        confirmationField.addEventListener('input', checkMatch);
        passwordField.addEventListener('input', function () {
            if (confirmationField.value !== '') {
                checkMatch();
            }
        });

        TD.setupForm(
            form,
            async function (context) {
                const result = await TD.api('api/reset_password.php', {
                    method: 'POST',
                    body: { token: token, password: passwordField.value },
                });

                context.show(result.message + ' Redirecting to sign in...', 'success');
                window.setTimeout(function () {
                    window.location.href = 'login.html';
                }, 1800);
            },
            {
                beforeSubmit: function () {
                    const matches = checkMatch();

                    if (!matches && confirmationGroup) {
                        confirmationField.focus();
                    }

                    return matches;
                },
            }
        );
    }

    /* ---------------------------------------------------------------------
     * Helpers
     * ------------------------------------------------------------------ */

    function renderFatalError(form, message) {
        const container = document.getElementById('form-message');

        if (container) {
            container.textContent = message;
            container.className = 'error';
        }

        form.querySelectorAll('input, button').forEach(function (control) {
            control.disabled = true;
        });
    }

    /**
     * Development convenience: when SMTP is not configured the API returns the
     * link it would have mailed, so the flow stays testable on XAMPP.
     */
    function showDebugLink(form, url) {
        const existing = document.getElementById('debug-link');

        if (existing) {
            const link = existing.querySelector('a');

            if (link) {
                link.href = url;
            }

            return;
        }

        const note = TD.h(
            'p',
            { id: 'debug-link', class: 'debug-link' },
            'Mail is disabled, use this link: ',
            TD.h('a', { href: url }, 'open reset link')
        );

        form.after(note);
    }
})();
