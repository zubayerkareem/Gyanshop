<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db   = get_db();
$slug = trim($_GET['slug'] ?? '');
if (!$slug) json_error('slug required', 400);

$stmt = $db->prepare('SELECT slug, title, content FROM pages WHERE slug = ?');
$stmt->execute([$slug]);
$page = $stmt->fetch();
if (!$page) json_error('Page not found', 404);

json_response($page);
