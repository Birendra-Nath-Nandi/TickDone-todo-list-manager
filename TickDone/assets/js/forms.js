/**
 * Forms: shared validation rules + submit plumbing.
 *
 * The rules mirror api/validators.php - the server stays the authority, the
 * browser only provides instant feedback.
 */
(function () {
    'use strict';

    const TD = window.TD;

    const RULES = {
        username: {
            test: (value) => /^[a-zA-Z0-9_-]{3,20}$/.test(value),
            message: 'Use 3-20 characters: letters, numbers, _ or -.',
        },
        email: {
            test: (value) => value.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
            message: 'Please enter a valid email address.',
        },
        password: {
            test: (value) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(value),
            message: 'Min 8 characters with an uppercase, a number and a symbol.',
        },
        name: {
            test: (value) => value.length <= 50 && /^[\p{L}][\p{L} '\-]*$/u.test(value),
            message: 'Letters, spaces, apostrophes and hyphens only.',
        },
        'optional-name': {
            test: (value) => value === '' || (value.length <= 50 && /^[\p{L}][\p{L} '\-]*$/u.test(value)),
            message: 'Letters, spaces, apostrophes and hyphens only.',
        },
        dob: {
            test: function (value) {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                    return false;
                }

                const birthDate = TD.parseDateKey(value);
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                if (Number.isNaN(birthDate.getTime()) || birthDate > today) {
                    return false;
                }

                let age = today.getFullYear() - birthDate.getFullYear();
                const monthDelta = today.getMonth() - birthDate.getMonth();

                if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < birthDate.getDate())) {
                    age -= 1;
                }

                return age >= 5 && age <= 120;
            },
            message: 'Please enter a realistic date of birth.',
        },
    };

    function messageFor(field) {
        const group = field.closest('.input-group');
        return group ? group.querySelector('.validation-message') : null;
    }

    function showError(field, message) {
        const container = messageFor(field);

        if (message) {
            field.setAttribute('aria-invalid', 'true');
        } else {
            field.removeAttribute('aria-invalid');
        }

        if (container) {
            container.textContent = message || '';
        }
    }

    function validateField(field) {
        const rule = RULES[field.dataset.validate];

        if (!rule) {
            return true;
        }

        const value = field.value.trim();

        if (field.dataset.optional === 'true' && value === '') {
            showError(field, '');
            return true;
        }

        if (!rule.test(value)) {
            showError(field, rule.message);
            return false;
        }

        showError(field, '');
        return true;
    }

    function validateForm(form) {
        return Array.from(form.querySelectorAll('[data-validate]')).every(validateField);
    }

    function applyServerErrors(form, fields) {
        if (!fields) {
            return;
        }

        Object.keys(fields).forEach(function (name) {
            const field = form.querySelector('[name="' + name + '"]');

            if (field) {
                showError(field, fields[name]);
            }
        });
    }

    function attach(form) {
        Array.from(form.querySelectorAll('[data-validate]')).forEach(function (field) {
            field.addEventListener('input', function () {
                if (field.hasAttribute('aria-invalid') || field.value === '') {
                    validateField(field);
                }
            });

            field.addEventListener('blur', function () {
                validateField(field);
            });
        });

        return function () {
            return validateForm(form);
        };
    }

    /**
     * Wraps a form submit with validation, a busy button, inline messages and
     * server field errors.
     *
     * @param {HTMLFormElement} form
     * @param {(context: {form: HTMLFormElement, show: Function, button: ?HTMLElement}) => Promise<void>} handler
     * @param {{messageId?: string, beforeSubmit?: () => boolean}} [options]
     */
    function setupForm(form, handler, options) {
        const settings = options || {};
        const message = document.getElementById(settings.messageId || 'form-message');
        const button = form.querySelector('.auth-button');
        const validate = attach(form);

        function show(text, type) {
            if (!message) {
                return;
            }

            message.textContent = text || '';
            message.className = type || '';
        }

        form.addEventListener('submit', async function (event) {
            event.preventDefault();
            show('');

            if (settings.beforeSubmit && settings.beforeSubmit() === false) {
                return;
            }

            if (!validate()) {
                show('Please fix the highlighted fields.', 'error');
                return;
            }

            TD.setBusy(button, true);

            try {
                await handler({ form: form, show: show, button: button });
            } catch (error) {
                show(error.message || 'Something went wrong. Please try again.', 'error');

                if (error.fields) {
                    applyServerErrors(form, error.fields);
                }
            } finally {
                TD.setBusy(button, false);
            }
        });
    }

    TD.validation = {
        rules: RULES,
        attach: attach,
        validate: validateForm,
        applyServerErrors: applyServerErrors,
        showError: showError,
    };

    TD.setupForm = setupForm;
})();
