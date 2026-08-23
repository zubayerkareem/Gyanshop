<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db   = get_db();
$stmt = $db->query('SELECT id, name, image_url FROM categories ORDER BY sort_order ASC, id ASC');
json_response($stmt->fetchAll());
