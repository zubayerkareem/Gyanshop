<?php
defined('APP_RUNNING') or die('Direct access forbidden');

function get_shipping_settings(PDO $db): array {
    $keys = ['delivery_charge_amount', 'free_delivery_threshold'];
    $placeholders = implode(',', array_fill(0, count($keys), '?'));
    $stmt = $db->prepare("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ({$placeholders})");
    $stmt->execute($keys);

    $raw = [];
    foreach ($stmt->fetchAll() as $row) {
        $raw[$row['setting_key']] = $row['setting_value'];
    }

    return [
        'amount'    => (float) ($raw['delivery_charge_amount']  ?? 80),
        'threshold' => (float) ($raw['free_delivery_threshold'] ?? 1800),
    ];
}

// $netSubtotal is the amount delivery eligibility is judged against — per this
// store's rules, that's the subtotal AFTER any coupon discount (what the
// customer actually pays), not the raw cart subtotal.
function calculate_delivery_charge(float $netSubtotal, array $shipping): float {
    return $netSubtotal >= $shipping['threshold'] ? 0.00 : $shipping['amount'];
}
