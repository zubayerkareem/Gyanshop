<?php
defined('APP_RUNNING') or die('Direct access forbidden');

require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method === 'GET') {
    $stmt = $db->query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC');
    json_response($stmt->fetchAll());
}

if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);
    $name = trim($body['name'] ?? '');
    if (!$name) json_error('Name is required');

    $stmt = $db->prepare('INSERT INTO categories (name, image_url, sort_order) VALUES (?, ?, ?)');
    $stmt->execute([$name, $body['image_url'] ?? null, (int)($body['sort_order'] ?? 0)]);
    json_response(['id' => (int)$db->lastInsertId()], 201);
}

if ($method === 'PUT') {
    $id   = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id < 1) json_error('Invalid ID');

    $body = json_decode(file_get_contents('php://input'), true);
    $name = trim($body['name'] ?? '');
    if (!$name) json_error('Name is required');

    $stmt = $db->prepare('UPDATE categories SET name=?, image_url=?, sort_order=? WHERE id=?');
    $stmt->execute([$name, $body['image_url'] ?? null, (int)($body['sort_order'] ?? 0), $id]);
    json_response(['success' => true]);
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id < 1) json_error('Invalid ID');

    $stmt = $db->prepare('DELETE FROM categories WHERE id=?');
    $stmt->execute([$id]);
    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
