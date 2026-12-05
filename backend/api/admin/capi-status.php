<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$user = require_admin();

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'GET') {
    json_error('Method not allowed', 405);
}

$db  = get_db();
$cfg = get_capi_settings();

$counts = ['pending' => 0, 'sent' => 0, 'failed' => 0];
foreach ($db->query('SELECT status, COUNT(*) AS n FROM capi_outbox GROUP BY status')->fetchAll() as $r) {
    $counts[$r['status']] = (int) $r['n'];
}

$sent24 = (int) $db->query("SELECT COUNT(*) FROM capi_outbox WHERE status = 'sent' AND sent_at >= NOW() - INTERVAL 1 DAY")->fetchColumn();

$errors = $db->query(
    "SELECT id, event_name, attempts, last_error, created_at FROM capi_outbox
     WHERE last_error IS NOT NULL AND status <> 'sent' ORDER BY id DESC LIMIT 5"
)->fetchAll();

json_response([
    'configured' => capi_is_configured($cfg),
    'counts'     => $counts,
    'sent_24h'   => $sent24,
    'errors'     => $errors,
]);
