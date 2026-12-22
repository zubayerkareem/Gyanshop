<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db   = get_db();
$stmt = $db->query("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('site_name','site_logo_url','seo_description')");
$rows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

json_response([
    'name'        => trim($rows['site_name'] ?? '') ?: 'আমার শপ',
    'logo_url'    => $rows['site_logo_url'] ?? '',
    'description' => $rows['seo_description'] ?? '',
]);
