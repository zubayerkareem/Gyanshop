<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db   = get_db();
$stmt = $db->prepare("SELECT setting_value FROM settings WHERE setting_key = 'whatsapp_number' LIMIT 1");
$stmt->execute();
$number = $stmt->fetchColumn();

json_response(['number' => $number ?: '']);
