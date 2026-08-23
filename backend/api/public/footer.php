<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db   = get_db();
$stmt = $db->query("SELECT setting_key, setting_value FROM settings WHERE setting_key LIKE 'footer_%'");
$rows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

$json_keys = ['footer_links_info', 'footer_links_support', 'footer_links_policy'];
foreach ($json_keys as $k) {
    $rows[$k] = isset($rows[$k]) ? (json_decode($rows[$k], true) ?: []) : [];
}

json_response($rows);
