<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method !== 'POST') {
    json_error('Method not allowed', 405);
}

$body = json_decode(file_get_contents('php://input'), true);

if (!$body) {
    json_error('Invalid JSON body');
}

// ── Validate required fields ──────────────────────────────
$required = ['customer_name', 'customer_phone', 'address', 'items'];
foreach ($required as $field) {
    if (empty($body[$field])) {
        json_error("Missing required field: {$field}");
    }
}

$items = $body['items'];
if (!is_array($items) || count($items) === 0) {
    json_error('Order must contain at least one item');
}

foreach ($items as $item) {
    if (empty($item['product_id']) || empty($item['quantity']) || (int) $item['quantity'] < 1) {
        json_error('Each item must have product_id and quantity >= 1');
    }
}

$db = get_db();

// ── Fetch prices from DB (never trust the client) ─────────
$product_ids   = array_map(fn($i) => (int) $i['product_id'], $items);
$placeholders  = implode(',', array_fill(0, count($product_ids), '?'));
$stmt          = $db->prepare("SELECT id, name, price, stock, delivery_charges, free_delivery FROM products WHERE id IN ({$placeholders})");
$stmt->execute($product_ids);
$products_map  = [];
foreach ($stmt->fetchAll() as $p) {
    $products_map[$p['id']] = $p;
}

// Batched lookup of any variant_ids referenced in the cart — variant price
// (never the client's) overrides the base product price when present.
$variant_ids = array_values(array_unique(array_filter(array_map(
    fn($i) => !empty($i['variant_id']) ? (int) $i['variant_id'] : null,
    $items
))));
$variants_map = [];
if (!empty($variant_ids)) {
    $vPlaceholders = implode(',', array_fill(0, count($variant_ids), '?'));
    $vStmt = $db->prepare("SELECT * FROM product_variants WHERE id IN ({$vPlaceholders})");
    $vStmt->execute($variant_ids);
    foreach ($vStmt->fetchAll() as $v) {
        $variants_map[$v['id']] = $v;
    }
}

// ── Validate products exist and build order items ─────────
$order_items    = [];
$delivery_lines = [];
$total          = 0.00;

foreach ($items as $item) {
    $pid = (int) $item['product_id'];
    $qty = (int) $item['quantity'];

    if (!isset($products_map[$pid])) {
        json_error("Product ID {$pid} not found");
    }

    $product     = $products_map[$pid];
    $variant_id  = null;
    $variant_label = null;
    $price       = (float) $product['price'];

    if (!empty($item['variant_id'])) {
        $vid = (int) $item['variant_id'];
        if (!isset($variants_map[$vid]) || (int) $variants_map[$vid]['product_id'] !== $pid) {
            json_error("Variant ID {$vid} not found for product {$pid}");
        }
        $variant       = $variants_map[$vid];
        $variant_id    = $vid;
        $variant_label = implode(' / ', array_filter([$variant['option1'], $variant['option2'], $variant['option3']]));
        $price         = (float) $variant['price'];
    }

    $line_total   = $price * $qty;
    $total       += $line_total;

    $delivery_lines[] = [
        'delivery_charges' => json_decode((string) $product['delivery_charges'], true) ?: [],
        'free_delivery'   => (int) $product['free_delivery'] === 1,
    ];

    $order_items[] = [
        'product_id'    => $pid,
        'product_name'  => $product['name'],
        'variant_id'    => $variant_id,
        'variant_label' => $variant_label,
        'quantity'      => $qty,
        'price'         => $price,
    ];
}

// ── Subtotal → coupon → delivery charge → final total ─────
$subtotal = round($total, 2);

$discount_amount = 0.00;
$coupon_code     = null;
if (!empty($body['coupon_code'])) {
    $coupon_result = validate_coupon($db, $body['coupon_code'], $subtotal);
    if (!$coupon_result['valid']) {
        // Hard-fail: never silently drop the discount and charge more than
        // what the customer saw at checkout preview time.
        json_error($coupon_result['message'] ?? 'কুপনটি আর বৈধ নয়, অনুগ্রহ করে সরিয়ে আবার চেষ্টা করুন', 409);
    }
    $discount_amount = $coupon_result['discount_amount'];
    $coupon_code     = $coupon_result['coupon']['code'];
}

$zones = get_delivery_zones($db);
$zone  = null;
if (empty($body['delivery_zone'])) {
    // Older clients don't send a zone — fall back to the first configured one.
    $zone = $zones[0];
} else {
    foreach ($zones as $z) {
        if ($z['id'] === (string) $body['delivery_zone']) {
            $zone = $z;
            break;
        }
    }
    if ($zone === null) {
        json_error('অবৈধ ডেলিভারি এলাকা, অনুগ্রহ করে আবার নির্বাচন করুন');
    }
}
$delivery_charge = calculate_cart_delivery($delivery_lines, $zone);

$total = round($subtotal - $discount_amount + $delivery_charge, 2);

// ── Fraud check (admin-configurable, before any side effects) ──
$client_ip = get_client_ip();
$device_id = isset($body['device_id']) && is_string($body['device_id']) && $body['device_id'] !== ''
    ? substr($body['device_id'], 0, 100)
    : null;

$fraud = check_fraud_rules($db, $body['customer_phone'] ?? null, $client_ip, $device_id);
if ($fraud['blocked']) {
    json_error('You already have a recent order, please wait for it to be processed.', 429);
}

// Meta identifiers reported by the browser — stored on the order so the
// Purchase event carries them even if it is sent later (retry).
$capi_str = fn($v, int $max) => is_string($v) && $v !== '' ? substr($v, 0, $max) : null;
$capi_fbp        = $capi_str($body['fbp'] ?? null, 255);
$capi_fbc        = $capi_str($body['fbc'] ?? null, 255);
$capi_source_url = $capi_str($body['event_source_url'] ?? null, 500);

// Which landing page the order came from (reporting only; unknown ids are ignored).
$landing_page_id = null;
if (!empty($body['landing_page_id'])) {
    $lp = $db->prepare('SELECT id FROM landing_pages WHERE id = ?');
    $lp->execute([(int) $body['landing_page_id']]);
    $landing_page_id = $lp->fetchColumn() ?: null;
}

// ── Generate UUID v4 for event_id ─────────────────────────
$event_id = sprintf(
    '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
    random_int(0, 0xffff), random_int(0, 0xffff),
    random_int(0, 0xffff),
    random_int(0, 0x0fff) | 0x4000,
    random_int(0, 0x3fff) | 0x8000,
    random_int(0, 0xffff), random_int(0, 0xffff), random_int(0, 0xffff)
);

// ── Insert order in a transaction ────────────────────────
$db->beginTransaction();
try {
    $stmt = $db->prepare(
        'INSERT INTO orders (customer_name, customer_phone, customer_email, address,
           total, subtotal, delivery_charge, delivery_zone, discount_amount, coupon_code,
           event_id, ip_address, user_agent, device_id, fbp, fbc, event_source_url, landing_page_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $body['customer_name'],
        $body['customer_phone'],
        $body['customer_email'] ?? null,
        $body['address'],
        round($total, 2),
        $subtotal,
        $delivery_charge,
        $zone['label'],
        $discount_amount,
        $coupon_code,
        $event_id,
        $client_ip,
        substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 500),
        $device_id,
        $capi_fbp,
        $capi_fbc,
        $capi_source_url,
        $landing_page_id,
    ]);
    $order_id = (int) $db->lastInsertId();

    // Coupon was validated above; atomically re-check + increment usage so
    // a race with another order can't push it past max_uses. Hard-fail
    // (roll back the whole order) if it lost the race — consistent with
    // the pre-check above, never silently drop the discount.
    if ($coupon_code !== null) {
        $usage_stmt = $db->prepare(
            'UPDATE coupons SET used_count = used_count + 1
             WHERE code = ? AND active = 1 AND (max_uses IS NULL OR used_count < max_uses)'
        );
        $usage_stmt->execute([$coupon_code]);
        if ($usage_stmt->rowCount() === 0) {
            $db->rollBack();
            json_error('কুপনটি আর বৈধ নয়, অনুগ্রহ করে সরিয়ে আবার চেষ্টা করুন', 409);
        }
    }

    $item_stmt = $db->prepare(
        'INSERT INTO order_items (order_id, product_id, product_name, variant_id, variant_label, quantity, price)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($order_items as $oi) {
        $item_stmt->execute([
            $order_id,
            $oi['product_id'],
            $oi['product_name'],
            $oi['variant_id'],
            $oi['variant_label'],
            $oi['quantity'],
            $oi['price'],
        ]);
    }

    $db->commit();
} catch (Throwable $e) {
    $db->rollBack();
    json_error('Failed to create order', 500);
}

// ── Queue the server-side Purchase (sent after the response is flushed) ──
$capi_id = capi_queue_purchase([
    'order_id'         => $order_id,
    'event_id'         => $event_id,
    'total'            => round($total, 2),
    'customer_name'    => $body['customer_name'],
    'customer_email'   => $body['customer_email'] ?? '',
    'customer_phone'   => $body['customer_phone'],
    'ip'               => capi_client_ip() ?: $client_ip,
    'ua'               => $_SERVER['HTTP_USER_AGENT'] ?? '',
    'device_id'        => $device_id,
    'fbp'              => $capi_fbp,
    'fbc'              => $capi_fbc,
    'event_source_url' => $capi_source_url,
], $order_items);
if ($capi_id !== null) {
    capi_dispatch_after_response($capi_id);
}

json_response([
    'order_id'         => $order_id,
    'event_id'         => $event_id,
    'total'            => round($total, 2),
    'subtotal'         => $subtotal,
    'delivery_charge'  => $delivery_charge,
    'discount_amount'  => $discount_amount,
], 201);
