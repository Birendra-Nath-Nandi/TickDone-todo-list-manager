/**
 * "One last step" - profile completion after e-mail verification.
 */
(function () {
    'use strict';

    const TD = window.TD;

    document.addEventListener('DOMContentLoaded', function () {
        const form = document.getElementById('profile-form');

        if (!form) {
            return;
        }

        // The session must exist, but this page is exactly where users with an
        // unfinished profile are supposed to land.
        TD.requireSession({ allowIncomplete: true }).catch(function () {});

        restrictDateOfBirth(form.elements.dob);

        TD.setupForm(form, async function (context) {
            const result = await TD.api('api/complete_profile.php', {
                method: 'POST',
                body: {
                    firstName: form.elements.firstName.value.trim(),
                    lastName: form.elements.lastName.value.trim(),
                    dob: form.elements.dob.value,
                },
            });

            context.show('All set. Opening your dashboard...', 'success');
            window.location.href = result.redirect || 'app.html';
        });
    });

    function restrictDateOfBirth(field) {
        if (!field) {
            return;
        }

        const latest = new Date();
        latest.setFullYear(latest.getFullYear() - 5);

        field.max = TD.dateKey(latest);
        field.min = '1900-01-01';
    }
})();
