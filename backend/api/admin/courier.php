<?php
defined('APP_RUNNING') or die('Direct access forbidden');

require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method !== 'POST') {
    json_error('Method not allowed', 405);
}

$body      = json_decode(file_get_contents('php://input'), true);
$order_ids = $body['order_ids'] ?? null;

if (!is_array($order_ids) || count($order_ids) === 0) {
    json_error('order_ids is required');
}

$order_ids = array_values(array_unique(array_map('intval', $order_ids)));
$order_ids = array_filter($order_ids, fn($id) => $id > 0);

if (count($order_ids) === 0) {
    json_error('Invalid order_ids');
}
// Sent one-by-one to Steadfast's single-order endpoint (see steadfast.php),
// so keep a batch small enough to finish within a normal request timeout.
if (count($order_ids) > 50) {
    json_error('Cannot send more than 50 orders at once');
}

$cfg = get_steadfast_settings();
if (($cfg['steadfast_api_key'] ?? '') === '' || ($cfg['steadfast_secret_key'] ?? '') === '') {
    json_error('Steadfast API key/secret not configured — set them in Settings first', 400);
}

// ── Load orders + their items ───────────────────────────────
$placeholders = implode(',', array_fill(0, count($order_ids), '?'));
$stmt = $db->prepare("SELECT * FROM orders WHERE id IN ({$placeholders})");
$stmt->execute($order_ids);
$orders = $stmt->fetchAll();

if (count($orders) === 0) {
    json_error('No matching orders found', 404);
}

$items_map = [];
$stmt = $db->prepare("SELECT * FROM order_items WHERE order_id IN ({$placeholders}) ORDER BY id");
$stmt->execute($order_ids);
foreach ($stmt->fetchAll() as $item) {
    $items_map[$item['order_id']][] = $item;
}

$success = [];
$failed  = [];
$skipped = [];
$payloads     = [];
$orders_by_id = [];

foreach ($orders as $order) {
    $orders_by_id[$order['id']] = $order;

    if (!empty($order['courier_tracking_code'])) {
        $skipped[] = ['order_id' => (int) $order['id'], 'reason' => 'already_sent'];
        continue;
    }

    $phone = normalize_bd_phone($order['customer_phone'] ?? '');
    if ($phone === null) {
        $failed[] = ['order_id' => (int) $order['id'], 'reason' => 'Invalid recipient phone number'];
        continue;
    }

    $item_description = implode(', ', array_map(
        fn($it) => "{$it['product_name']} x{$it['quantity']}",
        $items_map[$order['id']] ?? []
    ));

    $payloads[] = [
        'invoice'            => (string) $order['id'],
        'recipient_name'     => $order['customer_name'],
        'recipient_phone'    => $phone,
        'recipient_address'  => $order['address'],
        'cod_amount'         => (float) $order['total'],
        'delivery_type'      => 0,
        'item_description'   => $item_description,
    ];
}

// ── Any requested id that simply doesn't exist in the DB ───
$found_ids = array_map(fn($o) => (int) $o['id'], $orders);
foreach ($order_ids as $id) {
    if (!in_array($id, $found_ids, true)) {
        $failed[] = ['order_id' => $id, 'reason' => 'Order not found'];
    }
}

foreach ($payloads as $payload) {
    $order_id = (int) $payload['invoice'];

    try {
        $consignment    = steadfast_create_order($payload);
        $consignment_id = $consignment['consignment_id'] ?? null;
        $tracking_code  = $consignment['tracking_code']  ?? null;

        if (!$consignment_id || !$tracking_code) {
            $failed[] = ['order_id' => $order_id, 'reason' => 'Steadfast did not return a tracking code'];
            continue;
        }

        $stmt = $db->prepare(
            'UPDATE orders
             SET courier_consignment_id = ?, courier_tracking_code = ?,
                 courier_status = ?, courier_sent_at = NOW(), status = ?
             WHERE id = ?'
        );
        $stmt->execute([
            $consignment_id,
            $tracking_code,
            $consignment['status'] ?? 'in_review',
            'courier',
            $order_id,
        ]);

        $success[] = [
            'order_id'       => $order_id,
            'consignment_id' => $consignment_id,
            'tracking_code'  => $tracking_code,
        ];
    } catch (Throwable $e) {
        $failed[] = ['order_id' => $order_id, 'reason' => $e->getMessage()];
    }
}

json_response([
    'success' => $success,
    'failed'  => $failed,
    'skipped' => $skipped,
]);
