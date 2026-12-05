<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// Full user management, superadmin only. (Admins manage moderators only,
// through moderators.php.)
$user   = require_superadmin();
$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);
$id     = isset($_GET['id']) ? (int) $_GET['id'] : 0;
$self   = (int) $user['admin_id'];
$roles  = ['superadmin', 'admin', 'moderator'];

function valid_username(string $name): string {
    $name = trim($name);
    if (!preg_match('/^[A-Za-z0-9_.-]{3,50}$/', $name)) {
        json_error('Username: 3-50 letters, numbers, dot, dash or underscore');
    }
    return $name;
}

function valid_password(string $password): string {
    if (strlen($password) < 8) json_error('Password must be at least 8 characters');
    return password_hash($password, PASSWORD_DEFAULT);
}

if ($method === 'GET') {
    json_response($db->query('SELECT id, username, role, active, created_at FROM admins ORDER BY id')->fetchAll());
}

$body = json_decode(file_get_contents('php://input'), true) ?: [];

if ($method === 'POST') {
    $username = valid_username((string) ($body['username'] ?? ''));
    $hash     = valid_password((string) ($body['password'] ?? ''));
    $role     = $body['role'] ?? '';
    if (!in_array($role, $roles, true)) json_error('Invalid role');
    try {
        $db->prepare('INSERT INTO admins (username, password_hash, role) VALUES (?, ?, ?)')->execute([$username, $hash, $role]);
    } catch (\PDOException $e) {
        json_error('Username already exists');
    }
    $new = (int) $db->lastInsertId();
    log_audit($user, 'user.create', 'user', $new, ['username' => $username, 'role' => $role]);
    json_response(['id' => $new], 201);
}

if (($method === 'PUT' || $method === 'DELETE') && $id > 0) {
    $stmt = $db->prepare('SELECT id, username, role, active FROM admins WHERE id = ?');
    $stmt->execute([$id]);
    $target = $stmt->fetch();
    if (!$target) json_error('User not found', 404);

    // You can never delete, deactivate or demote yourself, which also
    // guarantees there is always one active superadmin left.
    if ($method === 'DELETE') {
        if ($id === $self) json_error('You cannot delete your own account');
        $db->prepare('DELETE FROM admins WHERE id = ?')->execute([$id]);
        log_audit($user, 'user.delete', 'user', $id, ['username' => $target['username']]);
        json_response(['success' => true]);
    }

    $sets = []; $values = []; $changed = [];
    if (isset($body['username']) && $body['username'] !== $target['username']) {
        $sets[] = 'username = ?'; $values[] = valid_username((string) $body['username']); $changed[] = 'username';
    }
    if (!empty($body['password'])) {
        $sets[] = 'password_hash = ?'; $values[] = valid_password((string) $body['password']); $changed[] = 'password';
    }
    if (isset($body['role']) && $body['role'] !== $target['role']) {
        if (!in_array($body['role'], $roles, true)) json_error('Invalid role');
        if ($id === $self) json_error('You cannot change your own role');
        $sets[] = 'role = ?'; $values[] = $body['role']; $changed[] = 'role';
    }
    if (isset($body['active']) && (int) (bool) $body['active'] !== (int) $target['active']) {
        if ($id === $self) json_error('You cannot deactivate your own account');
        $sets[] = 'active = ?'; $values[] = (int) (bool) $body['active']; $changed[] = $body['active'] ? 'activated' : 'deactivated';
    }
    if (!$sets) json_response(['success' => true]);

    try {
        $db->prepare('UPDATE admins SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute([...$values, $id]);
    } catch (\PDOException $e) {
        json_error('Username already exists');
    }

    // Any change to someone else's access signs them out everywhere.
    if ($id !== $self && array_diff($changed, ['username', 'activated'])) {
        $db->prepare('DELETE FROM sessions WHERE admin_id = ?')->execute([$id]);
    }
    log_audit($user, 'user.update', 'user', $id, ['changed' => $changed]);
    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
