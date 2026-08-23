<?php
defined('APP_RUNNING') or die('Direct access forbidden');

require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method === 'GET') {
    $stmt = $db->query('SELECT slug, title, content, updated_at FROM pages ORDER BY id ASC');
    json_response($stmt->fetchAll());
}

if ($method === 'POST') {
    $body    = json_decode(file_get_contents('php://input'), true);
    $title   = trim($body['title']   ?? '');
    $slug    = trim($body['slug']    ?? '');
    $content = $body['content'] ?? '';
    if (!$title || !$slug) json_error('title and slug required');
    if (!preg_match('/^[a-z0-9-]+$/', $slug)) json_error('slug must be lowercase letters, numbers and hyphens only');
    try {
        $stmt = $db->prepare('INSERT INTO pages (slug, title, content) VALUES (?, ?, ?)');
        $stmt->execute([$slug, $title, $content]);
        json_response(['slug' => $slug], 201);
    } catch (\PDOException $e) {
        json_error('slug already exists');
    }
}

if ($method === 'PUT') {
    $slug = trim($_GET['slug'] ?? '');
    if (!$slug) json_error('slug required');
    $body    = json_decode(file_get_contents('php://input'), true);
    $title   = trim($body['title']   ?? '');
    $content = $body['content'] ?? '';
    if (!$title) json_error('title required');
    $stmt = $db->prepare('UPDATE pages SET title=?, content=? WHERE slug=?');
    $stmt->execute([$title, $content, $slug]);
    json_response(['success' => true]);
}

if ($method === 'DELETE') {
    $slug = trim($_GET['slug'] ?? '');
    if (!$slug) json_error('slug required');
    $stmt = $db->prepare('DELETE FROM pages WHERE slug=?');
    $stmt->execute([$slug]);
    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
