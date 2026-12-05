<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$user = require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

function normalize_coupon_input(array $body): array {
    $code = strtoupper(trim($body['code'] ?? ''));
    $discount_type = in_array($body['discount_type'] ?? '', ['percent', 'fixed'], true)
        ? $body['discount_type']
        : 'fixed';
    $discount_value = (float) ($body['discount_value'] ?? 0);
    if ($discount_type === 'percent') {
        $discount_value = min(100, max(0, $discount_value));
    }

    return [
        'code'             => $code,
        'discount_type'    => $discount_type,
        'discount_value'   => $discount_value,
        'min_order_amount' => (float) ($body['min_order_amount'] ?? 0),
        'max_uses'         => isset($body['max_uses']) && $body['max_uses'] !== '' ? (int) $body['max_uses'] : null,
        'active'           => !empty($body['active']) ? 1 : 0,
        'expires_at'       => !empty($body['expires_at']) ? $body['expires_at'] : null,
    ];
}

if ($method === 'GET') {
    $stmt = $db->query('SELECT * FROM coupons ORDER BY id DESC');
    json_response($stmt->fetchAll());
}

if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);
    $c = normalize_coupon_input($body ?? []);
    if (!$c['code']) json_error('Code is required');
    if ($c['discount_value'] <= 0) json_error('Discount value must be greater than 0');

    try {
        $stmt = $db->prepare(
            'INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, max_uses, active, expires_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $c['code'], $c['discount_type'], $c['discount_value'],
            $c['min_order_amount'], $c['max_uses'], $c['active'], $c['expires_at'],
        ]);
        $newId = (int) $db->lastInsertId();
        log_audit($user, 'coupon.create', 'coupon', $newId, ['code' => $c['code']]);
        json_response(['id' => $newId], 201);
    } catch (\PDOException $e) {
        json_error('Coupon code already exists');
    }
}

if ($method === 'PUT') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) json_error('Invalid ID');

    $body = json_decode(file_get_contents('php://input'), true);
    $c = normalize_coupon_input($body ?? []);
    if (!$c['code']) json_error('Code is required');
    if ($c['discount_value'] <= 0) json_error('Discount value must be greater than 0');

    try {
        $stmt = $db->prepare(
            'UPDATE coupons SET code=?, discount_type=?, discount_value=?, min_order_amount=?, max_uses=?, active=?, expires_at=?
             WHERE id=?'
        );
        $stmt->execute([
            $c['code'], $c['discount_type'], $c['discount_value'],
            $c['min_order_amount'], $c['max_uses'], $c['active'], $c['expires_at'],
            $id,
        ]);
        log_audit($user, 'coupon.update', 'coupon', $id, ['code' => $c['code']]);
        json_response(['success' => true]);
    } catch (\PDOException $e) {
        json_error('Coupon code already exists');
    }
}

if ($method === 'DELETE') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) json_error('Invalid ID');

    $stmt = $db->prepare('DELETE FROM coupons WHERE id=?');
    $stmt->execute([$id]);
    log_audit($user, 'coupon.delete', 'coupon', $id);
    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
