<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db   = get_db();
$stmt = $db->query("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('ticker_enabled','ticker_items')");
$rows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);

json_response([
    'enabled' => $rows['ticker_enabled'] ?? '1',
    'items'   => isset($rows['ticker_items']) ? (json_decode($rows['ticker_items'], true) ?: []) : [],
]);
