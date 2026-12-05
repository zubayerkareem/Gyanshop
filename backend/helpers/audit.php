<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// $user is whatever require_auth()/require_admin() returned (admin_id, username,
// role). $details is a small associative array, stored as JSON — e.g.
// ['from' => 'pending', 'to' => 'shipped']. Never throws: a logging failure
// should never break the admin action it's describing.
function log_audit(array $user, string $action, string $entityType, ?int $entityId, ?array $details = null): void {
    try {
        $db = get_db();
        $stmt = $db->prepare(
            'INSERT INTO audit_log (admin_id, username, action, entity_type, entity_id, details, ip_address)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $user['admin_id'] ?? null,
            $user['username'] ?? 'unknown',
            $action,
            $entityType,
            $entityId,
            $details !== null ? json_encode($details, JSON_UNESCAPED_UNICODE) : null,
            $_SERVER['REMOTE_ADDR'] ?? null,
        ]);
    } catch (Throwable $e) {
        // Swallow — audit logging is best-effort, not a request-blocking concern.
    }
}
