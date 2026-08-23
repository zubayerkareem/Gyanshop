<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method !== 'GET') json_error('Method not allowed', 405);

// Single post by slug
if (!empty($_GET['slug'])) {
    $slug = trim($_GET['slug']);
    $stmt = $db->prepare(
        'SELECT id, title, slug, excerpt, content, cover_image, category, read_time, created_at
         FROM blog_posts WHERE slug = ? AND published = 1'
    );
    $stmt->execute([$slug]);
    $post = $stmt->fetch();
    if (!$post) json_error('Post not found', 404);
    json_response($post);
}

// List all published posts
$stmt = $db->query(
    'SELECT id, title, slug, excerpt, cover_image, category, read_time, created_at
     FROM blog_posts WHERE published = 1 ORDER BY created_at DESC'
);
json_response($stmt->fetchAll());
