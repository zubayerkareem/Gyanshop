<?php
defined('APP_RUNNING') or die('Direct access forbidden');

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'GET') {
    json_error('Method not allowed', 405);
}

$db = get_db();

$keys = [
    'sales_popup_enabled', 'sales_popup_template', 'sales_popup_interval_seconds',
    'sales_popup_display_seconds', 'sales_popup_lookback_hours',
];
$placeholders = implode(',', array_fill(0, count($keys), '?'));
$stmt = $db->prepare("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ({$placeholders})");
$stmt->execute($keys);

$raw = [];
foreach ($stmt->fetchAll() as $row) {
    $raw[$row['setting_key']] = $row['setting_value'];
}

$enabled = ($raw['sales_popup_enabled'] ?? '0') === '1';

if (!$enabled) {
    json_response(['enabled' => false, 'sales' => []]);
}

$lookback_hours = max(1, (int) ($raw['sales_popup_lookback_hours'] ?? 720));

// Only real, non-cancelled/fraud/returned/refunded orders count as social proof.
$stmt = $db->prepare(
    "SELECT oi.product_id, oi.product_name, oi.variant_label, p.image_url,
            o.customer_name, o.created_at
     FROM order_items oi
     JOIN orders o   ON o.id = oi.order_id
     JOIN products p ON p.id = oi.product_id
     WHERE o.status NOT IN ('cancelled', 'fraud', 'returned', 'refunded')
       AND o.created_at >= NOW() - INTERVAL ? HOUR
     ORDER BY o.created_at DESC
     LIMIT 20"
);
$stmt->execute([$lookback_hours]);

json_response([
    'enabled'          => true,
    'template'         => $raw['sales_popup_template'] ?? '{customer} সম্প্রতি {product} কিনেছেন',
    'interval_seconds' => max(3, (int) ($raw['sales_popup_interval_seconds'] ?? 10)),
    'display_seconds'  => max(2, (int) ($raw['sales_popup_display_seconds'] ?? 6)),
    'sales'            => $stmt->fetchAll(),
]);
