<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// Shared by the public preview endpoint (api/public/coupon.php) and the
// authoritative re-check in api/orders.php — same rules, same place, so
// they can never drift out of sync.
//
// Returns ['valid' => bool, 'discount_amount' => float, 'message' => ?string, 'coupon' => ?array]
function validate_coupon(PDO $db, string $code, float $subtotal): array {
    $code = strtoupper(trim($code));
    if ($code === '') {
        return ['valid' => false, 'discount_amount' => 0.00, 'message' => 'কুপন কোড দিন', 'coupon' => null];
    }

    $stmt = $db->prepare('SELECT * FROM coupons WHERE code = ? AND active = 1 LIMIT 1');
    $stmt->execute([$code]);
    $coupon = $stmt->fetch();

    if (!$coupon) {
        return ['valid' => false, 'discount_amount' => 0.00, 'message' => 'কুপন কোডটি সঠিক নয়', 'coupon' => null];
    }
    if ($coupon['expires_at'] !== null && strtotime($coupon['expires_at']) < time()) {
        return ['valid' => false, 'discount_amount' => 0.00, 'message' => 'কুপনের মেয়াদ শেষ হয়ে গেছে', 'coupon' => null];
    }
    if ($subtotal < (float) $coupon['min_order_amount']) {
        return [
            'valid' => false, 'discount_amount' => 0.00,
            'message' => sprintf('এই কুপনের জন্য সর্বনিম্ন অর্ডার ৳%s প্রয়োজন', number_format((float) $coupon['min_order_amount'], 2)),
            'coupon' => null,
        ];
    }
    if ($coupon['max_uses'] !== null && (int) $coupon['used_count'] >= (int) $coupon['max_uses']) {
        return ['valid' => false, 'discount_amount' => 0.00, 'message' => 'কুপনটি আর ব্যবহার করা যাবে না', 'coupon' => null];
    }

    $discount_amount = $coupon['discount_type'] === 'percent'
        ? round($subtotal * (float) $coupon['discount_value'] / 100, 2)
        : min((float) $coupon['discount_value'], $subtotal);

    return ['valid' => true, 'discount_amount' => $discount_amount, 'message' => null, 'coupon' => $coupon];
}
