<?php
defined('APP_RUNNING') or die('Direct access forbidden');

require_admin();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method === 'GET') {
    $stmt = $db->query('SELECT id, image_url, video_url, target_url, type, sort_order, active FROM sliders ORDER BY type ASC, sort_order ASC, id ASC');
    json_response($stmt->fetchAll());
}

if ($method === 'POST') {
    $body       = json_decode(file_get_contents('php://input'), true);
    $image_url  = trim($body['image_url'] ?? '');
    $video_url  = trim($body['video_url'] ?? '') ?: null;
    $target_url = trim($body['target_url'] ?? '') ?: null;
    $type       = ($body['type'] ?? 'hero') === 'side' ? 'side' : 'hero';

    if (!$image_url) json_error('image_url is required');

    $stmt = $db->prepare('SELECT COALESCE(MAX(sort_order), -1) FROM sliders WHERE type = ?');
    $stmt->execute([$type]);
    $max = $stmt->fetchColumn();

    $stmt = $db->prepare('INSERT INTO sliders (image_url, video_url, target_url, type, sort_order) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$image_url, $video_url, $target_url, $type, (int)$max + 1]);
    $id = $db->lastInsertId();

    $stmt = $db->prepare('SELECT id, image_url, video_url, target_url, type, sort_order, active FROM sliders WHERE id = ?');
    $stmt->execute([$id]);
    json_response($stmt->fetch(), 201);
}

if ($method === 'PUT') {
    $id   = (int)($_GET['id'] ?? 0);
    $body = json_decode(file_get_contents('php://input'), true);

    if (!$id) json_error('id is required');

    // Reorder: swap this slide with its neighbour, within the same type
    if (isset($body['direction'])) {
        $dir = $body['direction'];

        $stmt = $db->prepare('SELECT type, sort_order FROM sliders WHERE id = ?');
        $stmt->execute([$id]);
        $current = $stmt->fetch();
        if (!$current) json_error('Slider not found', 404);

        $type         = $current['type'];
        $currentOrder = (int)$current['sort_order'];

        if ($dir === 'up') {
            $stmt = $db->prepare('SELECT id, sort_order FROM sliders WHERE type = ? AND sort_order < ? ORDER BY sort_order DESC LIMIT 1');
        } else {
            $stmt = $db->prepare('SELECT id, sort_order FROM sliders WHERE type = ? AND sort_order > ? ORDER BY sort_order ASC LIMIT 1');
        }
        $stmt->execute([$type, $currentOrder]);
        $neighbour = $stmt->fetch();

        if ($neighbour) {
            $db->prepare('UPDATE sliders SET sort_order = ? WHERE id = ?')->execute([$neighbour['sort_order'], $id]);
            $db->prepare('UPDATE sliders SET sort_order = ? WHERE id = ?')->execute([$currentOrder, $neighbour['id']]);
        }

        $stmt = $db->query('SELECT id, image_url, video_url, target_url, type, sort_order, active FROM sliders ORDER BY type ASC, sort_order ASC, id ASC');
        json_response($stmt->fetchAll());
    }

    // Update video_url, target_url or active
    $fields = [];
    $values = [];

    if (array_key_exists('video_url', $body)) {
        $fields[] = 'video_url = ?';
        $values[]  = trim($body['video_url']) ?: null;
    }
    if (array_key_exists('target_url', $body)) {
        $fields[] = 'target_url = ?';
        $values[]  = trim($body['target_url']) ?: null;
    }
    if (array_key_exists('active', $body)) {
        $fields[] = 'active = ?';
        $values[]  = $body['active'] ? 1 : 0;
    }

    if (!$fields) json_error('Nothing to update');

    $values[] = $id;
    $db->prepare('UPDATE sliders SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($values);

    $stmt = $db->prepare('SELECT id, image_url, video_url, target_url, type, sort_order, active FROM sliders WHERE id = ?');
    $stmt->execute([$id]);
    json_response($stmt->fetch());
}

if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if (!$id) json_error('id is required');

    $db->prepare('DELETE FROM sliders WHERE id = ?')->execute([$id]);
    json_response(['deleted' => true]);
}

json_error('Method not allowed', 405);
