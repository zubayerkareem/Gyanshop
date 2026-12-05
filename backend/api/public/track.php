<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// Client-reported events (the browser sends no pixel events at all — it only
// reports "this happened" plus its identifiers, and the server talks to Meta).
// 'Purchase' is deliberately NOT allowed here: it is queued from api/orders.php
// right after a real order is inserted, so a client can never forge revenue.
$allowed_events = ['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'AddToWishlist', 'Search'];

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'POST') {
    json_error('Method not allowed', 405);
}

$raw  = file_get_contents('php://input');
$body = strlen($raw) <= 16384 ? json_decode($raw, true) : null;
if (!is_array($body)) {
    json_error('Invalid JSON body');
}

$event_name = $body['event_name'] ?? '';
$event_id   = $body['event_id']   ?? '';

if (!in_array($event_name, $allowed_events, true)) {
    json_error('Unsupported event_name');
}
if (!is_string($event_id) || !preg_match('/^[A-Za-z0-9_-]{8,64}$/', $event_id)) {
    json_error('Missing or invalid event_id');
}

$str = fn($v, int $max) => is_string($v) ? substr($v, 0, $max) : null;

$custom_data = is_array($body['custom_data'] ?? null) ? $body['custom_data'] : [];
$user_data   = is_array($body['user_data']   ?? null) ? $body['user_data']   : [];
$source_url  = $str($body['event_source_url'] ?? null, 500);

$id = capi_queue_event($event_name, $event_id, $custom_data, [
    'ip'          => capi_client_ip(),
    'ua'          => $_SERVER['HTTP_USER_AGENT'] ?? '',
    'fbp'         => $str($body['fbp'] ?? null, 255),
    'fbc'         => $str($body['fbc'] ?? null, 255),
    'external_id' => $str($body['external_id'] ?? null, 100),
    'email'       => $str($user_data['email'] ?? null, 255) ?? '',
    'phone'       => $str($user_data['phone'] ?? null, 30) ?? '',
    'name'        => $str($user_data['name'] ?? null, 150) ?? '',
], $source_url);

if ($id !== null) {
    capi_dispatch_after_response($id);
}

json_response(['success' => true]);
