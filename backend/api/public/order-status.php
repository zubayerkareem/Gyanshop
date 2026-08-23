<?php
defined('APP_RUNNING') or die('Direct access forbidden');

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'GET') {
    json_error('Method not allowed', 405);
}

$order_id = isset($_GET['order_id']) ? (int) $_GET['order_id'] : 0;
$phone    = trim($_GET['phone'] ?? '');

if ($order_id < 1 || $phone === '') {
    json_error('order_id and phone are required');
}

$db = get_db();

// Only fields a customer should ever see about their own order — no
// ip_address/user_agent/device_id/courier_consignment_id/event_id (internal
// fraud/courier plumbing).
$stmt = $db->prepare(
    'SELECT id, customer_name, address, subtotal, delivery_charge, discount_amount, coupon_code,
            total, status, courier_tracking_code, courier_status, created_at
     FROM orders WHERE id = ? AND customer_phone = ? LIMIT 1'
);
$stmt->execute([$order_id, $phone]);
$order = $stmt->fetch();

if (!$order) {
    // Generic message — doesn't reveal whether the ID exists with a
    // different phone, or doesn't exist at all.
    json_error('অর্ডার পাওয়া যায়নি, তথ্য যাচাই করুন', 404);
}

$item_stmt = $db->prepare('SELECT product_name, quantity, price FROM order_items WHERE order_id = ?');
$item_stmt->execute([$order['id']]);
$order['items'] = $item_stmt->fetchAll();

json_response($order);
