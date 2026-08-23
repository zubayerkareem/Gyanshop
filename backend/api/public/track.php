<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// Public, client-initiated CAPI events. 'Purchase' is deliberately NOT
// allowed here — it is always sent server-side from api/orders.php right
// after a real order is inserted, so a client can never forge revenue.
$allowed_events = ['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout'];

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'POST') {
    json_error('Method not allowed', 405);
}

$body = json_decode(file_get_contents('php://input'), true);
if (!$body) {
    json_error('Invalid JSON body');
}

$event_name = $body['event_name'] ?? '';
$event_id   = $body['event_id']   ?? '';

if (!in_array($event_name, $allowed_events, true)) {
    json_error('Unsupported event_name');
}
if (!is_string($event_id) || $event_id === '') {
    json_error('Missing event_id');
}

$custom_data = is_array($body['custom_data'] ?? null) ? $body['custom_data'] : [];
$user_data   = is_array($body['user_data']   ?? null) ? $body['user_data']   : [];
$source_url  = is_string($body['event_source_url'] ?? null) ? substr($body['event_source_url'], 0, 500) : null;

send_capi_event(
    $event_name,
    $event_id,
    $custom_data,
    [
        'email' => $user_data['email'] ?? '',
        'phone' => $user_data['phone'] ?? '',
    ],
    $source_url
);

// Always 200/ack immediately — this is fire-and-forget analytics, never
// something the frontend should block or retry on.
json_response(['success' => true]);
