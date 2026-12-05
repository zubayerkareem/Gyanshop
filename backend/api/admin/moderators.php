<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$user = require_admin();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method === 'GET') {
    $stmt = $db->query("SELECT id, username, role, created_at FROM admins WHERE role = 'moderator' ORDER BY created_at DESC");
    json_response($stmt->fetchAll());
}

if ($method === 'POST') {
    $body     = json_decode(file_get_contents('php://input'), true);
    $username = trim($body['username'] ?? '');
    $password = $body['password'] ?? '';

    if (!$username) json_error('Username is required');
    if (strlen($password) < 6) json_error('Password must be at least 6 characters');

    $hash = password_hash($password, PASSWORD_DEFAULT);

    try {
        $stmt = $db->prepare("INSERT INTO admins (username, password_hash, role) VALUES (?, ?, 'moderator')");
        $stmt->execute([$username, $hash]);
        $newId = (int) $db->lastInsertId();
        log_audit($user, 'moderator.create', 'moderator', $newId, ['username' => $username]);
        json_response(['id' => $newId], 201);
    } catch (\PDOException $e) {
        json_error('Username already exists');
    }
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) json_error('Invalid ID');

    $stmt = $db->prepare("DELETE FROM admins WHERE id = ? AND role = 'moderator'");
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) json_error('Moderator not found', 404);

    log_audit($user, 'moderator.delete', 'moderator', $id);

    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
