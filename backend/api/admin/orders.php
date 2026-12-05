<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$user = require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method === 'GET' && isset($_GET['id']) && isset($_GET['history'])) {
    $id   = (int) $_GET['id'];
    $stmt = $db->prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC');
    $stmt->execute([$id]);
    json_response($stmt->fetchAll());
}

if ($method === 'GET' && isset($_GET['id']) && isset($_GET['notes'])) {
    $id   = (int) $_GET['id'];
    $stmt = $db->prepare('SELECT * FROM order_notes WHERE order_id = ? ORDER BY created_at DESC');
    $stmt->execute([$id]);
    json_response($stmt->fetchAll());
}

if ($method === 'POST' && isset($_GET['id']) && isset($_GET['note'])) {
    $id   = (int) $_GET['id'];
    $body = json_decode(file_get_contents('php://input'), true);
    $note = trim($body['note'] ?? '');
    if (!$note) json_error('Note text is required');

    $stmt = $db->prepare(
        'INSERT INTO order_notes (order_id, admin_id, username, note) VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$id, $user['admin_id'] ?? null, $user['username'] ?? 'unknown', $note]);

    log_audit($user, 'order.note_add', 'order', $id);

    json_response(['id' => (int) $db->lastInsertId()], 201);
}

if ($method === 'GET') {
    $stmt   = $db->query('SELECT * FROM orders ORDER BY created_at DESC');
    $orders = $stmt->fetchAll();

    // Attach items to each order
    if (count($orders) > 0) {
        $order_ids    = array_column($orders, 'id');
        $placeholders = implode(',', array_fill(0, count($order_ids), '?'));
        $stmt         = $db->prepare(
            "SELECT * FROM order_items WHERE order_id IN ({$placeholders}) ORDER BY id"
        );
        $stmt->execute($order_ids);
        $all_items = $stmt->fetchAll();

        // Group items by order_id
        $items_map = [];
        foreach ($all_items as $item) {
            $items_map[$item['order_id']][] = $item;
        }

        foreach ($orders as &$order) {
            $order['items'] = $items_map[$order['id']] ?? [];
        }
        unset($order);
    }

    json_response($orders);
}

if ($method === 'PATCH') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) json_error('Invalid order ID');

    $body   = json_decode(file_get_contents('php://input'), true);
    $status = trim($body['status'] ?? '');

    $allowed = ['pending','confirmed','cancelled','packing','warehouse','courier','refunded','delivered','fraud','returned'];
    if (!in_array($status, $allowed, true)) json_error('Invalid status');

    $old_status = $db->prepare('SELECT status FROM orders WHERE id = ?');
    $old_status->execute([$id]);
    $from = $old_status->fetchColumn();

    if ($status === 'refunded') {
        $refund_amount = isset($body['refund_amount']) ? (float) $body['refund_amount'] : null;
        $refund_reason = isset($body['refund_reason']) ? trim($body['refund_reason']) : null;
        $stmt = $db->prepare(
            'UPDATE orders SET status = ?, refund_amount = ?, refund_reason = ?, refunded_at = NOW() WHERE id = ?'
        );
        $stmt->execute([$status, $refund_amount, $refund_reason, $id]);
    } else {
        $stmt = $db->prepare('UPDATE orders SET status = ? WHERE id = ?');
        $stmt->execute([$status, $id]);
    }

    if ($stmt->rowCount() === 0 && $from === false) json_error('Order not found', 404);

    $db->prepare(
        'INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, admin_id) VALUES (?, ?, ?, ?, ?)'
    )->execute([$id, $from ?: null, $status, $user['username'] ?? 'unknown', $user['admin_id'] ?? null]);

    log_audit($user, 'order.status_change', 'order', $id, ['from' => $from, 'to' => $status]);

    json_response(['success' => true, 'status' => $status]);
}

if ($method === 'PUT') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) json_error('Invalid order ID');

    $body = json_decode(file_get_contents('php://input'), true);
    if (!$body) json_error('Invalid JSON body');

    $allowed = ['customer_name', 'customer_phone', 'customer_email', 'address'];
    $sets    = [];
    $values  = [];

    foreach ($allowed as $field) {
        if (array_key_exists($field, $body)) {
            $sets[]   = "{$field} = ?";
            $values[] = $body[$field];
        }
    }

    if (empty($sets)) json_error('No fields to update');

    $values[] = $id;
    $stmt     = $db->prepare('UPDATE orders SET ' . implode(', ', $sets) . ' WHERE id = ?');
    $stmt->execute($values);

    json_response(['success' => true]);
}

if ($method === 'DELETE') {
    $user = require_admin();

    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) {
        json_error('Invalid order ID');
    }

    $stmt = $db->prepare('DELETE FROM orders WHERE id = ?');
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) {
        json_error('Order not found', 404);
    }

    log_audit($user, 'order.delete', 'order', $id);

    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
