<?php
defined('APP_RUNNING') or die('Direct access forbidden');

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'GET') {
    json_error('Method not allowed', 405);
}

$db   = get_db();
$stmt = $db->prepare("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('meta_pixel_id', 'meta_browser_pixel_enabled')");
$stmt->execute();
$cfg = [];
foreach ($stmt->fetchAll() as $row) {
    $cfg[$row['setting_key']] = $row['setting_value'];
}

// Browser pixel defaults to ON when the switch has never been saved.
json_response([
    'pixel_id'        => $cfg['meta_pixel_id'] ?? '',
    'browser_enabled' => ($cfg['meta_browser_pixel_enabled'] ?? '1') === '1',
]);
