<?php
/**
 * Task and list data endpoint.
 *
 *   GET  api.php?resource=initial_data   -> { lists, todos }
 *   GET  api.php?resource=todos&id=1     -> single task
 *   POST api.php?resource=todos          -> { action: create|update_details|update_status|delete|reorder, ... }
 *   POST api.php?resource=lists          -> { action: create|delete, ... }
 */

require __DIR__ . '/bootstrap.php';

$userId = require_user();
$resource = (string) ($_GET['resource'] ?? '');
$method = request_method();

if ($method === 'GET') {
    switch ($resource) {
        case 'initial_data':
            json_response([
                'lists' => fetch_lists($pdo, $userId),
                'todos' => fetch_todos($pdo, $userId),
            ]);

        case 'todos':
            $todoId = (int) ($_GET['id'] ?? 0);
            if ($todoId <= 0) {
                fail('A task id is required.', 422);
            }

            $todo = fetch_todo($pdo, $userId, $todoId);
            if ($todo === null) {
                fail('Task not found.', 404);
            }

            json_response($todo);
    }

    fail('Unknown resource "' . $resource . '".', 404);
}

if ($method === 'POST') {
    require_json_request();
    $body = read_json_body();
    $action = body_string($body, 'action');

    if ($resource === 'todos') {
        switch ($action) {
            case 'create':
                json_response(create_todo($pdo, $userId, $body), 201);

            case 'update_details':
                update_todo_details($pdo, $userId, $body);
                json_response(['success' => true]);

            case 'update_status':
                update_todo_status($pdo, $userId, $body);
                json_response(['success' => true]);

            case 'delete':
                delete_todo($pdo, $userId, $body);
                json_response(['success' => true]);

            case 'reorder':
                reorder_todos($pdo, $userId, $body);
                json_response(['success' => true]);
        }
    }

    if ($resource === 'lists') {
        switch ($action) {
            case 'create':
                json_response(create_list($pdo, $userId, $body), 201);

            case 'delete':
                delete_list($pdo, $userId, $body);
                json_response(['success' => true]);
        }
    }

    fail('Unknown action "' . $action . '" for resource "' . $resource . '".', 400);
}

header('Allow: GET, POST');
fail('Unsupported request method.', 405);

/* -------------------------------------------------------------------------
 * Reads
 * ---------------------------------------------------------------------- */

function todo_from_row(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'task' => (string) $row['task'],
        'description' => (string) ($row['description'] ?? ''),
        'completed' => (bool) $row['completed'],
        'due_date' => $row['due_date'] !== null ? (string) $row['due_date'] : null,
        'list_id' => $row['list_id'] !== null ? (int) $row['list_id'] : null,
        'position' => (int) $row['position'],
    ];
}

function fetch_lists(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare('SELECT id, name FROM lists WHERE user_id = ? ORDER BY name ASC');
    $stmt->execute([$userId]);

    return array_map(
        static fn (array $row): array => ['id' => (int) $row['id'], 'name' => (string) $row['name']],
        $stmt->fetchAll()
    );
}

function fetch_todos(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare(
        'SELECT id, task, description, completed, due_date, list_id, `position`
           FROM todos
          WHERE user_id = ?
          ORDER BY `position` ASC, id ASC'
    );
    $stmt->execute([$userId]);

    return array_map('todo_from_row', $stmt->fetchAll());
}

function fetch_todo(PDO $pdo, int $userId, int $todoId): ?array
{
    $stmt = $pdo->prepare(
        'SELECT id, task, description, completed, due_date, list_id, `position`
           FROM todos
          WHERE id = ? AND user_id = ?
          LIMIT 1'
    );
    $stmt->execute([$todoId, $userId]);
    $row = $stmt->fetch();

    return $row === false ? null : todo_from_row($row);
}

/* -------------------------------------------------------------------------
 * Writes
 * ---------------------------------------------------------------------- */

function next_position(PDO $pdo, int $userId): int
{
    $stmt = $pdo->prepare(
        'SELECT COALESCE(MAX(`position`), -1) + 1 FROM todos WHERE user_id = ?'
    );
    $stmt->execute([$userId]);

    return (int) $stmt->fetchColumn();
}

function assert_list_is_owned(PDO $pdo, int $userId, ?int $listId): void
{
    if ($listId === null) {
        return;
    }

    $stmt = $pdo->prepare('SELECT id FROM lists WHERE id = ? AND user_id = ? LIMIT 1');
    $stmt->execute([$listId, $userId]);

    if ($stmt->fetch() === false) {
        fail('That list does not exist.', 422, ['list_id' => 'That list does not exist.']);
    }
}

function task_text(array $body, string $key): string
{
    $text = body_string($body, $key);

    if ($text === '') {
        fail('A task needs a name.', 422, [$key => 'Task name is required.']);
    }

    if (text_length($text) > MAX_TASK_LENGTH) {
        fail('Task names are limited to ' . MAX_TASK_LENGTH . ' characters.', 422, [
            $key => 'Task name is too long.',
        ]);
    }

    return $text;
}

function optional_date(array $body): ?string
{
    [$valid, $date] = normalize_optional_date($body['due_date'] ?? null);

    if (!$valid) {
        fail('That due date is not valid.', 422, ['due_date' => 'Please pick a valid date.']);
    }

    return $date;
}

function optional_description(array $body): string
{
    $description = body_string($body, 'description');

    if (text_length($description) > MAX_DESCRIPTION_LENGTH) {
        fail('Descriptions are limited to ' . MAX_DESCRIPTION_LENGTH . ' characters.', 422, [
            'description' => 'Description is too long.',
        ]);
    }

    return $description;
}

function create_todo(PDO $pdo, int $userId, array $body): array
{
    $text = task_text($body, 'text');
    $listId = body_int($body, 'list_id');
    assert_list_is_owned($pdo, $userId, $listId);

    $dueDate = optional_date($body);
    $description = optional_description($body);
    $position = next_position($pdo, $userId);

    $stmt = $pdo->prepare(
        'INSERT INTO todos (task, description, completed, due_date, `position`, list_id, user_id)
         VALUES (?, ?, 0, ?, ?, ?, ?)'
    );
    $stmt->execute([$text, $description, $dueDate, $position, $listId, $userId]);

    return todo_from_row([
        'id' => (int) $pdo->lastInsertId(),
        'task' => $text,
        'description' => $description,
        'completed' => 0,
        'due_date' => $dueDate,
        'list_id' => $listId,
        'position' => $position,
    ]);
}

function update_todo_details(PDO $pdo, int $userId, array $body): void
{
    $todoId = body_int($body, 'id');
    if ($todoId === null || $todoId <= 0) {
        fail('A task id is required.', 422);
    }

    $text = task_text($body, 'task');
    $listId = body_int($body, 'list_id');
    assert_list_is_owned($pdo, $userId, $listId);

    $dueDate = optional_date($body);
    $description = optional_description($body);

    $stmt = $pdo->prepare(
        'UPDATE todos
            SET task = ?, description = ?, due_date = ?, list_id = ?
          WHERE id = ? AND user_id = ?'
    );
    $stmt->execute([$text, $description, $dueDate, $listId, $todoId, $userId]);

    if ($stmt->rowCount() === 0) {
        fail('Task not found.', 404);
    }
}

function update_todo_status(PDO $pdo, int $userId, array $body): void
{
    $todoId = body_int($body, 'id');
    if ($todoId === null || $todoId <= 0) {
        fail('A task id is required.', 422);
    }

    $completed = filter_var($body['completed'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    if ($completed === null) {
        fail('The completed flag must be true or false.', 422);
    }

    $stmt = $pdo->prepare('UPDATE todos SET completed = ? WHERE id = ? AND user_id = ?');
    $stmt->execute([$completed ? 1 : 0, $todoId, $userId]);

    if ($stmt->rowCount() === 0) {
        fail('Task not found.', 404);
    }
}

function delete_todo(PDO $pdo, int $userId, array $body): void
{
    $todoId = body_int($body, 'id');
    if ($todoId === null || $todoId <= 0) {
        fail('A task id is required.', 422);
    }

    $stmt = $pdo->prepare('DELETE FROM todos WHERE id = ? AND user_id = ?');
    $stmt->execute([$todoId, $userId]);

    if ($stmt->rowCount() === 0) {
        fail('Task not found.', 404);
    }
}

/**
 * Applies a new display order to the given tasks.
 *
 * Positions are per user and shared by every view, so instead of renumbering
 * everything (which would shuffle tasks the user cannot even see) the tasks
 * being moved reuse the exact slots they already occupy.
 */
function reorder_todos(PDO $pdo, int $userId, array $body): void
{
    $order = $body['order'] ?? null;

    if (!is_array($order) || $order === []) {
        fail('An ordered list of task ids is required.', 422);
    }

    $ids = [];
    foreach ($order as $value) {
        if (!is_scalar($value) || !preg_match('/^\d+$/', (string) $value)) {
            fail('The task order contains an invalid id.', 422);
        }
        $ids[] = (int) $value;
    }

    $ids = array_values(array_unique($ids));
    $placeholders = implode(', ', array_fill(0, count($ids), '?'));

    $stmt = $pdo->prepare(
        "SELECT id, `position` FROM todos WHERE user_id = ? AND id IN ($placeholders)"
    );
    $stmt->execute([$userId, ...$ids]);
    $rows = $stmt->fetchAll();

    if (count($rows) !== count($ids)) {
        fail('One or more tasks could not be found.', 422);
    }

    $slots = array_map(static fn (array $row): int => (int) $row['position'], $rows);
    sort($slots);

    $update = $pdo->prepare('UPDATE todos SET `position` = ? WHERE id = ? AND user_id = ?');

    $pdo->beginTransaction();
    try {
        foreach ($ids as $index => $id) {
            $update->execute([$slots[$index], $id, $userId]);
        }
        $pdo->commit();
    } catch (Throwable $exception) {
        $pdo->rollBack();
        throw $exception;
    }
}

function create_list(PDO $pdo, int $userId, array $body): array
{
    $name = body_string($body, 'name');

    if ($name === '') {
        fail('Give your list a name.', 422, ['name' => 'List name is required.']);
    }

    if (text_length($name) > MAX_LIST_NAME_LENGTH) {
        fail('List names are limited to ' . MAX_LIST_NAME_LENGTH . ' characters.', 422, [
            'name' => 'List name is too long.',
        ]);
    }

    $duplicate = $pdo->prepare(
        'SELECT id FROM lists WHERE user_id = ? AND LOWER(name) = LOWER(?) LIMIT 1'
    );
    $duplicate->execute([$userId, $name]);

    if ($duplicate->fetch() !== false) {
        fail('You already have a list with that name.', 409, ['name' => 'You already have a list with that name.']);
    }

    $stmt = $pdo->prepare('INSERT INTO lists (name, user_id) VALUES (?, ?)');
    $stmt->execute([$name, $userId]);

    return ['id' => (int) $pdo->lastInsertId(), 'name' => $name];
}

function delete_list(PDO $pdo, int $userId, array $body): void
{
    $listId = body_int($body, 'id');
    if ($listId === null || $listId <= 0) {
        fail('A list id is required.', 422);
    }

    // ON DELETE SET NULL turns the tasks of a removed list into "unfiled" tasks.
    $stmt = $pdo->prepare('DELETE FROM lists WHERE id = ? AND user_id = ?');
    $stmt->execute([$listId, $userId]);

    if ($stmt->rowCount() === 0) {
        fail('List not found.', 404);
    }
}
