/**
 * TickDone dashboard.
 *
 * Owns the sidebar, the task list and the details panel. All rendering goes
 * through TD.h(), so task names are inserted as text and can never inject HTML.
 */
(function () {
    'use strict';

    const TD = window.TD;
    const URL_TODOS = 'api/api.php?resource=todos';
    const URL_LISTS = 'api/api.php?resource=lists';

    const ICONS = {
        check: '<svg fill="transparent" viewBox="0 -960 960 960" aria-hidden="true"><path d="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z"/></svg>',
        chevron: '<svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 -960 960 960" width="24" aria-hidden="true"><path d="m321-80-57-57 240-240-240-240 57-57 297 297L321-80Z"/></svg>',
        trash: '<svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" aria-hidden="true"><path d="M0 0h24v24H0V0z" fill="none"/><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM8 9h8v10H8V9zm7.5-5l-1-1h-5l-1 1H5v2h14V4h-3.5z"/></svg>',
    };

    const state = {
        lists: [],
        todos: [],
        view: { type: 'view', id: 'today' },
        selectedId: null,
    };

    let els = null;
    let lastListId = null;

    /* ---------------------------------------------------------------------
     * Bootstrap
     * ------------------------------------------------------------------ */

    document.addEventListener('DOMContentLoaded', function () {
        if (!document.getElementById('todo-list')) {
            return;
        }

        TD.requireSession()
            .then(start)
            .catch(function () { /* redirected */ });
    });

    async function start() {
        els = collectElements();
        bindEvents();

        try {
            await reload();
        } catch (error) {
            showFatalError(error);
        }
    }

    function collectElements() {
        const byId = (id) => document.getElementById(id);

        return {
            sidebar: document.querySelector('.sidebar'),
            mainNav: byId('main-nav-links'),
            listsContainer: byId('lists-container'),
            addListBtn: byId('add-list-btn'),
            addListModal: byId('add-list-modal'),
            newListNameInput: byId('new-list-name-input'),
            saveNewListBtn: byId('save-new-list-btn'),
            cancelNewListBtn: byId('cancel-new-list-btn'),
            newListError: byId('new-list-error'),
            viewTitle: byId('view-title'),
            taskCountBadge: byId('task-count-badge'),
            todoList: byId('todo-list'),
            emptyState: byId('empty-state'),
            addTaskToggle: byId('add-task-toggle-btn'),
            addTaskForm: byId('add-task-form'),
            todoInput: byId('todo-input'),
            addTaskBtn: byId('add-task-btn'),
            cancelAddTaskBtn: byId('cancel-add-task-btn'),
            detailsPanel: byId('task-details-panel'),
            closePanelBtn: byId('close-panel-btn'),
            detailsTaskName: byId('details-task-name'),
            detailsTaskDesc: byId('details-task-desc'),
            detailsListSelect: byId('details-list-select'),
            dueDateSelect: byId('due-date-select'),
            detailsDueDate: byId('details-due-date'),
            detailsError: byId('details-error'),
            saveChangesBtn: byId('save-changes-btn'),
            deleteTaskBtn: byId('delete-task-btn'),
        };
    }

    /* ---------------------------------------------------------------------
     * Data
     * ------------------------------------------------------------------ */

    function normalizeTodo(todo) {
        return {
            id: Number(todo.id),
            task: String(todo.task || ''),
            description: String(todo.description || ''),
            completed: Boolean(todo.completed),
            due_date: todo.due_date || null,
            list_id: todo.list_id === null || todo.list_id === undefined ? null : Number(todo.list_id),
            position: Number(todo.position) || 0,
        };
    }

    async function reload() {
        const data = await TD.api('api/api.php?resource=initial_data');

        state.lists = (data.lists || []).map(function (list) {
            return { id: Number(list.id), name: String(list.name) };
        });

        state.todos = (data.todos || []).map(normalizeTodo);

        if (state.view.type === 'list' && !state.lists.some(isCurrentList)) {
            state.view = { type: 'view', id: 'today' };
        }

        render();
    }

    function isCurrentList(list) {
        return String(list.id) === state.view.id;
    }

    async function runTaskRequest(body) {
        try {
            return await TD.api(URL_TODOS, { method: 'POST', body: body });
        } catch (error) {
            handleApiError(error);
            throw error;
        }
    }

    function handleApiError(error) {
        if (error.status === 401) {
            TD.redirect('login.html');
            return;
        }

        TD.toast(error.message || 'Something went wrong.', 'error');
    }

    /* ---------------------------------------------------------------------
     * Rendering
     * ------------------------------------------------------------------ */

    function render() {
        renderSidebar();
        renderTasks();
        renderCounts();
    }

    function renderSidebar() {
        els.listsContainer.replaceChildren();

        state.lists.forEach(function (list) {
            els.listsContainer.appendChild(buildListRow(list));
        });

        if (hasUnfiledTasks() || state.view.type === 'unfiled') {
            els.listsContainer.appendChild(buildUnfiledRow());
        }

        markActiveNav();
    }

    function buildListRow(list) {
        const link = TD.h(
            'a',
            {
                href: '#',
                class: 'nav-link',
                dataset: { viewType: 'list', viewId: String(list.id) },
            },
            TD.h('span', { class: 'list-color-dot' }),
            TD.h('span', { class: 'nav-text', title: list.name }, list.name),
            TD.h('span', { class: 'nav-count', dataset: { count: 'list:' + list.id } }, '0')
        );

        const remove = TD.h(
            'button',
            {
                type: 'button',
                class: 'delete-list-btn',
                dataset: { listId: String(list.id) },
                title: 'Delete list',
                'aria-label': 'Delete list ' + list.name,
            },
            TD.svg(ICONS.trash)
        );

        return TD.h('li', {}, link, remove);
    }

    function buildUnfiledRow() {
        return TD.h(
            'li',
            {},
            TD.h(
                'a',
                {
                    href: '#',
                    class: 'nav-link',
                    dataset: { viewType: 'unfiled', viewId: 'unfiled' },
                },
                TD.h('span', { class: 'list-color-dot' }),
                TD.h('span', { class: 'nav-text' }, 'Uncategorized'),
                TD.h('span', { class: 'nav-count', dataset: { count: 'unfiled' } }, '0')
            )
        );
    }

    function markActiveNav() {
        if (!els.sidebar) {
            return;
        }

        els.sidebar.querySelectorAll('.nav-link').forEach(function (link) {
            const isActive =
                link.dataset.viewType === state.view.type && link.dataset.viewId === state.view.id;

            link.classList.toggle('active', isActive);

            if (isActive) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    function renderTasks() {
        const tasks = currentTasks();

        els.viewTitle.textContent = viewTitle();
        els.todoList.replaceChildren();

        tasks.forEach(function (todo) {
            els.todoList.appendChild(buildTaskRow(todo));
        });

        els.emptyState.hidden = tasks.length > 0;
        els.emptyState.textContent = emptyMessage();
    }

    function buildTaskRow(todo) {
        const inputId = 'todo-' + todo.id;
        const isOverdue = todo.due_date !== null && !todo.completed && todo.due_date < TD.todayKey();

        const checkbox = TD.h('input', {
            type: 'checkbox',
            id: inputId,
            checked: todo.completed,
            'aria-label': 'Mark "' + todo.task + '" as done',
        });

        const row = TD.h(
            'li',
            {
                class: 'todo' + (state.selectedId === todo.id ? ' selected' : ''),
                dataset: { id: String(todo.id) },
            },
            checkbox,
            TD.h(
                'div',
                { class: 'todo-content' },
                TD.h('label', { class: 'custom-checkbox', for: inputId }, TD.svg(ICONS.check)),
                TD.h('span', { class: 'todo-text' }, todo.task),
                todo.due_date
                    ? TD.h(
                          'span',
                          {
                              class: 'due-date-text' + (isOverdue ? ' is-overdue' : ''),
                              title: isOverdue ? 'Overdue' : 'Due date',
                          },
                          TD.formatDateKey(todo.due_date)
                      )
                    : null
            ),
            TD.h(
                'button',
                {
                    type: 'button',
                    class: 'task-chevron',
                    'aria-label': 'Open details for "' + todo.task + '"',
                },
                TD.svg(ICONS.chevron)
            )
        );

        checkbox.addEventListener('change', function () {
            setCompleted(todo, checkbox.checked);
        });

        row.addEventListener('click', function (event) {
            if (event.target.closest('.custom-checkbox, input, .task-chevron')) {
                return;
            }
            openDetails(todo.id);
        });

        return row;
    }

    function renderCounts() {
        const counts = computeCounts();

        els.sidebar.querySelectorAll('[data-count]').forEach(function (badge) {
            const value = counts[badge.dataset.count];
            badge.textContent = String(value === undefined ? 0 : value);
        });

        els.taskCountBadge.textContent = String(currentTasks().filter((todo) => !todo.completed).length);
    }

    function computeCounts() {
        const pending = state.todos.filter((todo) => !todo.completed);
        const today = TD.todayKey();
        const counts = {
            'view:today': 0,
            'view:upcoming': 0,
            unfiled: 0,
        };

        state.lists.forEach(function (list) {
            counts['list:' + list.id] = 0;
        });

        pending.forEach(function (todo) {
            if (todo.list_id === null) {
                counts.unfiled += 1;
            } else if (counts['list:' + todo.list_id] !== undefined) {
                counts['list:' + todo.list_id] += 1;
            }

            if (todo.due_date !== null && todo.due_date <= today) {
                counts['view:today'] += 1;
            } else if (todo.due_date !== null) {
                counts['view:upcoming'] += 1;
            }
        });

        return counts;
    }

    /* ---------------------------------------------------------------------
     * Views
     * ------------------------------------------------------------------ */

    function currentTasks() {
        const view = state.view;
        const today = TD.todayKey();
        let tasks;

        if (view.type === 'list') {
            tasks = state.todos.filter((todo) => todo.list_id === Number(view.id));
        } else if (view.type === 'unfiled') {
            tasks = state.todos.filter((todo) => todo.list_id === null);
        } else if (view.id === 'upcoming') {
            tasks = state.todos.filter((todo) => todo.due_date !== null && todo.due_date > today);
        } else {
            // "Today" also surfaces anything that is already overdue.
            tasks = state.todos.filter((todo) => todo.due_date !== null && todo.due_date <= today);
        }

        return tasks.sort(function (a, b) {
            return a.position - b.position || a.id - b.id;
        });
    }

    function viewTitle() {
        if (state.view.type === 'list') {
            const list = state.lists.find(isCurrentList);
            return list ? list.name : 'Tasks';
        }

        if (state.view.type === 'unfiled') {
            return 'Uncategorized';
        }

        return state.view.id === 'upcoming' ? 'Upcoming' : 'Today';
    }

    function emptyMessage() {
        if (state.view.type === 'list') {
            return 'No tasks in this list yet. Add one below.';
        }

        if (state.view.type === 'unfiled') {
            return 'Every task has a home.';
        }

        return state.view.id === 'upcoming'
            ? 'Nothing scheduled ahead. Enjoy the quiet.'
            : 'Nothing due today. Enjoy the calm.';
    }

    function changeView(type, id) {
        state.view = { type: type, id: String(id) };
        closeDetails(true);
        render();
    }

    function hasUnfiledTasks() {
        return state.todos.some((todo) => todo.list_id === null);
    }

    /* ---------------------------------------------------------------------
     * Task actions
     * ------------------------------------------------------------------ */

    async function setCompleted(todo, completed) {
        const previous = todo.completed;
        todo.completed = completed;
        renderCounts();

        try {
            await runTaskRequest({ action: 'update_status', id: todo.id, completed: completed });
        } catch (error) {
            todo.completed = previous;
            renderCounts();

            const checkbox = document.getElementById('todo-' + todo.id);
            if (checkbox) {
                checkbox.checked = previous;
            }
        }
    }

    function defaultListId() {
        if (state.view.type === 'list') {
            return Number(state.view.id);
        }

        if (state.view.type === 'unfiled') {
            return null;
        }

        if (lastListId !== null && state.lists.some((list) => list.id === lastListId)) {
            return lastListId;
        }

        return state.lists.length ? state.lists[0].id : null;
    }

    function defaultDueDate() {
        if (state.view.type !== 'view') {
            return null;
        }

        return state.view.id === 'today' ? TD.todayKey() : TD.addDaysKey(1);
    }

    async function addTask(event) {
        event.preventDefault();

        const text = els.todoInput.value.trim();

        if (text === '') {
            els.todoInput.focus();
            return;
        }

        const payload = {
            action: 'create',
            text: text,
            description: '',
            list_id: defaultListId(),
            due_date: defaultDueDate(),
        };

        els.addTaskBtn.disabled = true;

        try {
            const created = normalizeTodo(await runTaskRequest(payload));
            state.todos.push(created);

            if (created.list_id !== null) {
                lastListId = created.list_id;
            }

            els.todoInput.value = '';
            render();
            els.todoInput.focus();
        } catch (error) {
            els.todoInput.focus();
        } finally {
            els.addTaskBtn.disabled = false;
        }
    }

    /* ---------------------------------------------------------------------
     * Details panel
     * ------------------------------------------------------------------ */

    function openDetails(id) {
        const todo = state.todos.find((item) => item.id === id);

        if (!todo) {
            return;
        }

        state.selectedId = id;
        els.detailsTaskName.value = todo.task;
        els.detailsTaskDesc.value = todo.description;
        fillListSelect(todo.list_id);
        setDueDateControls(todo.due_date);
        clearDetailsError();

        els.detailsPanel.classList.add('visible');
        els.detailsPanel.setAttribute('aria-hidden', 'false');
        renderTasks();

        // Focusing on a phone would pop the keyboard over the panel.
        if (window.matchMedia('(pointer: fine)').matches) {
            els.detailsTaskName.focus({ preventScroll: true });
        }
    }

    function closeDetails(silent) {
        state.selectedId = null;
        els.detailsPanel.classList.remove('visible');
        els.detailsPanel.setAttribute('aria-hidden', 'true');
        clearDetailsError();

        if (!silent) {
            renderTasks();
        }
    }

    function fillListSelect(listId) {
        const options = [TD.h('option', { value: '' }, 'Uncategorized')];

        state.lists.forEach(function (list) {
            options.push(TD.h('option', { value: String(list.id) }, list.name));
        });

        els.detailsListSelect.replaceChildren(...options);
        els.detailsListSelect.value = listId === null ? '' : String(listId);
    }

    function setDueDateControls(dueDate) {
        const today = TD.todayKey();
        const tomorrow = TD.addDaysKey(1);

        if (dueDate === null) {
            els.dueDateSelect.value = 'no_date';
            els.detailsDueDate.value = '';
        } else if (dueDate === today) {
            els.dueDateSelect.value = 'today';
            els.detailsDueDate.value = today;
        } else if (dueDate === tomorrow) {
            els.dueDateSelect.value = 'tomorrow';
            els.detailsDueDate.value = tomorrow;
        } else {
            els.dueDateSelect.value = 'choose';
            els.detailsDueDate.value = dueDate;
        }

        syncDueDateVisibility();
    }

    function syncDueDateVisibility() {
        els.detailsDueDate.hidden = els.dueDateSelect.value !== 'choose';
    }

    function resolveDueDate() {
        switch (els.dueDateSelect.value) {
            case 'today':
                return TD.todayKey();
            case 'tomorrow':
                return TD.addDaysKey(1);
            case 'choose':
                return els.detailsDueDate.value || null;
            default:
                return null;
        }
    }

    function showDetailsError(message) {
        els.detailsError.textContent = message;
        els.detailsError.hidden = !message;
    }

    function clearDetailsError() {
        showDetailsError('');
    }

    async function saveDetails() {
        const todo = state.todos.find((item) => item.id === state.selectedId);

        if (!todo) {
            return;
        }

        const task = els.detailsTaskName.value.trim();

        if (task === '') {
            showDetailsError('Give your task a name before saving.');
            els.detailsTaskName.focus();
            return;
        }

        const payload = {
            action: 'update_details',
            id: todo.id,
            task: task,
            description: els.detailsTaskDesc.value.trim(),
            due_date: resolveDueDate(),
            list_id: els.detailsListSelect.value === '' ? null : Number(els.detailsListSelect.value),
        };

        els.saveChangesBtn.disabled = true;

        try {
            await runTaskRequest(payload);

            todo.task = payload.task;
            todo.description = payload.description;
            todo.due_date = payload.due_date;
            todo.list_id = payload.list_id;

            if (payload.list_id !== null) {
                lastListId = payload.list_id;
            }

            closeDetails(true);
            render();
            TD.toast('Task updated.', 'success');
        } catch (error) {
            if (error.status === 401) {
                return;
            }

            showDetailsError(error.fields && error.fields.task ? error.fields.task : error.message);
        } finally {
            els.saveChangesBtn.disabled = false;
        }
    }

    async function deleteTask() {
        const todo = state.todos.find((item) => item.id === state.selectedId);

        if (!todo) {
            return;
        }

        if (!window.confirm('Delete "' + todo.task + '"? This cannot be undone.')) {
            return;
        }

        els.deleteTaskBtn.disabled = true;

        try {
            await runTaskRequest({ action: 'delete', id: todo.id });
            state.todos = state.todos.filter((item) => item.id !== todo.id);
            closeDetails(true);
            render();
            TD.toast('Task deleted.', 'success');
        } catch (error) {
            /* handled by runTaskRequest */
        } finally {
            els.deleteTaskBtn.disabled = false;
        }
    }

    /* ---------------------------------------------------------------------
     * Lists
     * ------------------------------------------------------------------ */

    function openListModal() {
        els.newListNameInput.value = '';
        els.newListError.hidden = true;
        els.addListModal.classList.add('visible');
        els.addListModal.setAttribute('aria-hidden', 'false');
        els.newListNameInput.focus();
    }

    function closeListModal() {
        els.addListModal.classList.remove('visible');
        els.addListModal.setAttribute('aria-hidden', 'true');
        els.addListBtn.focus();
    }

    async function createList(event) {
        event.preventDefault();

        const name = els.newListNameInput.value.trim();

        if (name === '') {
            els.newListError.textContent = 'Give your list a name.';
            els.newListError.hidden = false;
            els.newListNameInput.focus();
            return;
        }

        els.saveNewListBtn.disabled = true;

        try {
            const list = await TD.api(URL_LISTS, { method: 'POST', body: { action: 'create', name: name } });

            state.lists.push({ id: Number(list.id), name: String(list.name) });
            state.lists.sort(function (a, b) {
                return a.name.localeCompare(b.name);
            });

            closeListModal();
            changeView('list', list.id);
            TD.toast('List "' + list.name + '" created.', 'success');
        } catch (error) {
            els.newListError.textContent = (error.fields && error.fields.name) || error.message;
            els.newListError.hidden = false;
        } finally {
            els.saveNewListBtn.disabled = false;
        }
    }

    async function deleteList(listId) {
        const list = state.lists.find((item) => item.id === listId);

        if (!list) {
            return;
        }

        const question =
            'Delete the "' + list.name + '" list?\n\n' +
            'Its tasks are kept and moved to Uncategorized.';

        if (!window.confirm(question)) {
            return;
        }

        try {
            await TD.api(URL_LISTS, { method: 'POST', body: { action: 'delete', id: listId } });

            state.lists = state.lists.filter((item) => item.id !== listId);
            state.todos.forEach(function (todo) {
                if (todo.list_id === listId) {
                    todo.list_id = null;
                }
            });

            if (state.view.type === 'list' && Number(state.view.id) === listId) {
                changeView('view', 'today');
            } else {
                render();
            }

            TD.toast('List deleted.', 'success');
        } catch (error) {
            handleApiError(error);
        }
    }

    /* ---------------------------------------------------------------------
     * Drag and drop
     * ------------------------------------------------------------------ */

    function enableDragAndDrop() {
        if (typeof window.Sortable !== 'function') {
            return;
        }

        window.Sortable.create(els.todoList, {
            animation: 150,
            draggable: '.todo',
            ghostClass: 'todo-ghost',
            chosenClass: 'todo-chosen',
            onEnd: persistOrder,
        });
    }

    async function persistOrder() {
        const ids = Array.from(els.todoList.querySelectorAll('.todo')).map(function (row) {
            return Number(row.dataset.id);
        });

        if (ids.length < 2) {
            return;
        }

        // Mirror the server: reuse the position slots these tasks already own.
        const moved = ids
            .map(function (id) {
                return state.todos.find((todo) => todo.id === id);
            })
            .filter(Boolean);

        const slots = moved
            .map(function (todo) {
                return todo.position;
            })
            .sort(function (a, b) {
                return a - b;
            });

        moved.forEach(function (todo, index) {
            todo.position = slots[index];
        });

        try {
            await runTaskRequest({ action: 'reorder', order: ids });
        } catch (error) {
            await reload().catch(function () {});
        }
    }

    /* ---------------------------------------------------------------------
     * Events
     * ------------------------------------------------------------------ */

    function bindEvents() {
        els.sidebar.addEventListener('click', function (event) {
            const deleteButton = event.target.closest('.delete-list-btn');
            const link = event.target.closest('.nav-link');

            if (deleteButton) {
                event.preventDefault();
                event.stopPropagation();
                deleteList(Number(deleteButton.dataset.listId));
                return;
            }

            if (link) {
                event.preventDefault();
                changeView(link.dataset.viewType, link.dataset.viewId);
            }
        });

        els.addTaskToggle.addEventListener('click', showAddTaskForm);
        els.cancelAddTaskBtn.addEventListener('click', hideAddTaskForm);
        els.addTaskForm.addEventListener('submit', addTask);

        els.addListBtn.addEventListener('click', openListModal);
        els.cancelNewListBtn.addEventListener('click', closeListModal);
        els.addListModal.addEventListener('click', function (event) {
            if (event.target === els.addListModal) {
                closeListModal();
            }
        });
        els.addListModal.querySelector('form').addEventListener('submit', createList);

        els.closePanelBtn.addEventListener('click', function () {
            closeDetails();
        });
        els.saveChangesBtn.addEventListener('click', saveDetails);
        els.deleteTaskBtn.addEventListener('click', deleteTask);
        els.dueDateSelect.addEventListener('change', syncDueDateVisibility);

        document.addEventListener('keydown', function (event) {
            if (event.key !== 'Escape') {
                return;
            }

            if (els.addListModal.classList.contains('visible')) {
                closeListModal();
            } else if (state.selectedId !== null) {
                closeDetails();
            }
        });

        enableDragAndDrop();
    }

    function showAddTaskForm() {
        els.addTaskToggle.hidden = true;
        els.addTaskForm.hidden = false;
        els.todoInput.focus();
    }

    function hideAddTaskForm() {
        els.addTaskForm.hidden = true;
        els.addTaskToggle.hidden = false;
        els.todoInput.value = '';
        els.addTaskToggle.focus();
    }

    /* ---------------------------------------------------------------------
     * Fatal errors
     * ------------------------------------------------------------------ */

    function showFatalError(error) {
        if (error.status === 401) {
            TD.redirect('login.html');
            return;
        }

        const area = document.querySelector('.task-area');

        if (!area) {
            return;
        }

        area.replaceChildren(
            TD.h(
                'div',
                { class: 'loading-error' },
                TD.h('p', {}, error.message || 'We could not load your tasks.'),
                TD.h(
                    'button',
                    {
                        type: 'button',
                        class: 'panel-button primary',
                        onClick: function () {
                            window.location.reload();
                        },
                    },
                    'Try again'
                )
            )
        );
    }
})();
