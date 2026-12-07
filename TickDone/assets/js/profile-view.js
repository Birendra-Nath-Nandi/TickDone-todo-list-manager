/**
 * Read-only account page.
 */
(function () {
    'use strict';

    const TD = window.TD;

    document.addEventListener('DOMContentLoaded', async function () {
        if (!document.getElementById('username')) {
            return;
        }

        try {
            await TD.requireSession({ allowIncomplete: true });
        } catch (error) {
            return; // redirected
        }

        try {
            const profile = await TD.api('api/get_profile.php');

            setText('username', profile.username);
            setText('email', profile.email);
            setText('first-name', profile.first_name || 'Not set');
            setText('last-name', profile.last_name || 'Not set');
            setText('age', profile.age === null ? 'Not set' : profile.age + ' years');
            setText('joining-date', profile.joining_date);

            document.querySelector('.profile-details-card').removeAttribute('aria-busy');
        } catch (error) {
            if (error.status === 401) {
                TD.redirect('login.html');
                return;
            }

            document.querySelectorAll('.detail-item p').forEach(function (element) {
                element.textContent = '—';
            });

            TD.toast(error.message, 'error');
        }
    });

    function setText(id, value) {
        const element = document.getElementById(id);

        if (element) {
            element.textContent = value === null || value === undefined ? 'Not set' : String(value);
        }
    }
})();
