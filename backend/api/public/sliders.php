<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db = get_db();

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'GET') {
    json_error('Method not allowed', 405);
}

$stmt = $db->query('SELECT id, image_url, video_url, target_url, type FROM sliders WHERE active = 1 ORDER BY type ASC, sort_order ASC, id ASC');
json_response($stmt->fetchAll());
