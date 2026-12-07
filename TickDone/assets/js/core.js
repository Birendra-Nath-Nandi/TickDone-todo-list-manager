/**
 * TickDone - shared browser helpers.
 *
 * Loaded before the page specific scripts. Exposes a single global, "TD", so
 * the project keeps working as plain <script> tags (no build step).
 */
(function () {
    'use strict';

    const TD = (window.TD = window.TD || {});

    /* ---------------------------------------------------------------------
     * API
     * ------------------------------------------------------------------ */

    class ApiError extends Error {
        constructor(message, status, fields) {
            super(message);
            this.name = 'ApiError';
            this.status = status || 0;
            this.fields = fields || null;
        }
    }

    /**
     * Fetch a JSON endpoint. Resolves with the parsed body or rejects with an
     * ApiError carrying the server message.
     */
    async function api(url, options) {
        const settings = options || {};
        const init = {
            method: settings.method || 'GET',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { Accept: 'application/json' },
        };

        if (settings.body !== undefined) {
            init.headers['Content-Type'] = 'application/json';
            init.body = JSON.stringify(settings.body);
        }

        let response;
        try {
            response = await fetch(url, init);
        } catch (error) {
            throw new ApiError('We could not reach the server. Please check your connection and try again.', 0);
        }

        let payload = null;
        const text = await response.text();

        if (text) {
            try {
                payload = JSON.parse(text);
            } catch (error) {
                payload = null;
            }
        }

        if (!response.ok) {
            const message = (payload && payload.error) || 'Something went wrong (' + response.status + ').';
            throw new ApiError(message, response.status, payload && payload.fields);
        }

        return payload || {};
    }

    TD.ApiError = ApiError;
    TD.api = api;

    /* ---------------------------------------------------------------------
     * DOM
     * ------------------------------------------------------------------ */

    /**
     * Tiny element factory. Because every value is inserted as a text node
     * the UI can never be broken by a task called "<script>".
     */
    function h(tag, props) {
        const node = document.createElement(tag);
        const attributes = props || {};

        Object.keys(attributes).forEach(function (key) {
            const value = attributes[key];

            if (value === null || value === undefined || value === false) {
                return;
            }

            if (key === 'class') {
                node.className = value;
            } else if (key === 'text') {
                node.textContent = value;
            } else if (key === 'dataset') {
                Object.assign(node.dataset, value);
            } else if (key === 'for') {
                node.htmlFor = value;
            } else if (key.slice(0, 2) === 'on' && typeof value === 'function') {
                node.addEventListener(key.slice(2).toLowerCase(), value);
            } else if (value === true) {
                node.setAttribute(key, '');
            } else {
                node.setAttribute(key, String(value));
            }
        });

        for (let index = 2; index < arguments.length; index += 1) {
            appendChild(node, arguments[index]);
        }

        return node;
    }

    function appendChild(node, child) {
        if (child === null || child === undefined || child === false) {
            return;
        }

        if (Array.isArray(child)) {
            child.forEach(function (item) {
                appendChild(node, item);
            });
            return;
        }

        node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
    }

    TD.h = h;

    /** Static, inlined SVG markup (badge / icon helper). */
    TD.svg = function svg(markup) {
        const template = document.createElement('template');
        template.innerHTML = markup.trim();
        return template.content.firstElementChild;
    };

    /* ---------------------------------------------------------------------
     * Toasts
     * ------------------------------------------------------------------ */

    const TOAST_DURATION = 4000;

    function toast(message, type) {
        let stack = document.getElementById('toast-stack');

        if (!stack) {
            stack = h('div', { id: 'toast-stack', class: 'toast-stack', role: 'status', 'aria-live': 'polite' });
            document.body.appendChild(stack);
        }

        const item = h('div', { class: 'toast toast-' + (type || 'info') }, message);
        stack.appendChild(item);

        requestAnimationFrame(function () {
            item.classList.add('is-visible');
        });

        window.setTimeout(function () {
            item.classList.remove('is-visible');
            window.setTimeout(function () {
                item.remove();
            }, 250);
        }, TOAST_DURATION);
    }

    TD.toast = toast;

    /* ---------------------------------------------------------------------
     * Dates - every helper works in the visitor's local time zone, which is
     * what "today" means to a person looking at the list.
     * ------------------------------------------------------------------ */

    function dateKey(date) {
        const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
        return local.toISOString().slice(0, 10);
    }

    function todayKey() {
        return dateKey(new Date());
    }

    function addDaysKey(days) {
        const date = new Date();
        date.setDate(date.getDate() + days);
        return dateKey(date);
    }

    function parseDateKey(key) {
        const parts = String(key).split('-').map(Number);
        return new Date(parts[0], parts[1] - 1, parts[2]);
    }

    function formatDateKey(key) {
        return parseDateKey(key).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }

    TD.dateKey = dateKey;
    TD.todayKey = todayKey;
    TD.addDaysKey = addDaysKey;
    TD.parseDateKey = parseDateKey;
    TD.formatDateKey = formatDateKey;

    /* ---------------------------------------------------------------------
     * Session
     * ------------------------------------------------------------------ */

    let sessionPromise = null;

    function redirect(url) {
        window.location.replace(url);
    }

    /**
     * Verifies the session once per page load and bounces visitors that are
     * signed out (or still have to finish their profile).
     */
    function requireSession(options) {
        const settings = options || {};

        if (sessionPromise) {
            return sessionPromise;
        }

        sessionPromise = api('api/check_session.php').then(
            function (session) {
                TD.session = session;

                if (!session.loggedIn) {
                    redirect('login.html');
                    throw new ApiError('You are not signed in.', 401);
                }

                if (!session.profileCompleted && settings.allowIncomplete !== true) {
                    redirect('complete_profile.html');
                    throw new ApiError('Please finish setting up your profile first.', 403);
                }

                return session;
            },
            function (error) {
                redirect('login.html');
                throw error;
            }
        );

        return sessionPromise;
    }

    TD.redirect = redirect;
    TD.requireSession = requireSession;

    /* ---------------------------------------------------------------------
     * Buttons
     * ------------------------------------------------------------------ */

    /** Toggles the inline spinner on an <button class="auth-button"> or similar. */
    function setBusy(button, busy) {
        if (!button) {
            return;
        }

        button.disabled = busy;
        button.classList.toggle('loading', busy);
        button.setAttribute('aria-busy', busy ? 'true' : 'false');
    }

    TD.setBusy = setBusy;
})();
