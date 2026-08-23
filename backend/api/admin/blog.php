<?php
defined('APP_RUNNING') or die('Direct access forbidden');

require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method === 'GET') {
    $stmt = $db->query(
        'SELECT id, title, slug, excerpt, cover_image, category, read_time, published, created_at, updated_at
         FROM blog_posts ORDER BY created_at DESC'
    );
    json_response($stmt->fetchAll());
}

if ($method === 'POST') {
    require_admin();
    $body = json_decode(file_get_contents('php://input'), true);

    $title = trim($body['title'] ?? '');
    $slug  = trim($body['slug']  ?? '');

    if (!$title) json_error('Title is required');
    if (!$slug)  json_error('Slug is required');
    if (!preg_match('/^[a-z0-9-]+$/', $slug)) json_error('Slug must be lowercase letters, numbers and hyphens only');

    try {
        $stmt = $db->prepare(
            'INSERT INTO blog_posts (title, slug, excerpt, content, cover_image, category, read_time, published)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $title,
            $slug,
            $body['excerpt']     ?? '',
            $body['content']     ?? '',
            $body['cover_image'] ?? null,
            $body['category']    ?? '',
            $body['read_time']   ?? '',
            isset($body['published']) ? (int)(bool)$body['published'] : 0,
        ]);
        json_response(['id' => (int)$db->lastInsertId()], 201);
    } catch (\PDOException $e) {
        json_error('Slug already exists');
    }
}

if ($method === 'PUT') {
    require_admin();
    $id   = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id < 1) json_error('Invalid ID');

    $body = json_decode(file_get_contents('php://input'), true);
    if (!$body) json_error('Invalid JSON');

    $allowed = ['title','slug','excerpt','content','cover_image','category','read_time','published'];
    $sets = []; $values = [];
    foreach ($allowed as $f) {
        if (array_key_exists($f, $body)) {
            $sets[]   = "{$f} = ?";
            $values[] = $f === 'published' ? (int)(bool)$body[$f] : $body[$f];
        }
    }
    if (empty($sets)) json_error('Nothing to update');

    $values[] = $id;
    try {
        $db->prepare('UPDATE blog_posts SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($values);
        json_response(['success' => true]);
    } catch (\PDOException $e) {
        json_error('Slug already exists');
    }
}

if ($method === 'DELETE') {
    require_admin();
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if ($id < 1) json_error('Invalid ID');

    $stmt = $db->prepare('DELETE FROM blog_posts WHERE id = ?');
    $stmt->execute([$id]);
    if ($stmt->rowCount() === 0) json_error('Post not found', 404);
    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
