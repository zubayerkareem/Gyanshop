<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// Admin-only — moderators are partly what's being audited here.
require_admin();

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'GET') {
    json_error('Method not allowed', 405);
}

$db = get_db();

$where  = [];
$params = [];

if (!empty($_GET['entity_type'])) {
    $where[]  = 'entity_type = ?';
    $params[] = $_GET['entity_type'];
}
if (!empty($_GET['admin_id'])) {
    $where[]  = 'admin_id = ?';
    $params[] = (int) $_GET['admin_id'];
}

$whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

$page     = max(1, (int) ($_GET['page'] ?? 1));
$pageSize = min(100, max(1, (int) ($_GET['page_size'] ?? 25)));
$offset   = ($page - 1) * $pageSize;

$countStmt = $db->prepare("SELECT COUNT(*) FROM audit_log {$whereSql}");
$countStmt->execute($params);
$total = (int) $countStmt->fetchColumn();

$stmt = $db->prepare(
    "SELECT id, admin_id, username, action, entity_type, entity_id, details, ip_address, created_at
     FROM audit_log {$whereSql}
     ORDER BY created_at DESC
     LIMIT {$pageSize} OFFSET {$offset}"
);
$stmt->execute($params);
$rows = $stmt->fetchAll();

json_response([
    'items'     => $rows,
    'total'     => $total,
    'page'      => $page,
    'page_size' => $pageSize,
]);
