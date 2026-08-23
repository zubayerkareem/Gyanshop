<?php
defined('APP_RUNNING') or die('Direct access forbidden');

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'POST') {
    json_error('Method not allowed', 405);
}

$body = json_decode(file_get_contents('php://input'), true);
if (!$body) {
    json_error('Invalid JSON body');
}

$code     = is_string($body['code'] ?? null) ? $body['code'] : '';
$subtotal = (float) ($body['subtotal'] ?? 0);

$db = get_db();
$result = validate_coupon($db, $code, $subtotal);

// Always 200 — this is a checked business response (valid/invalid), not an
// HTTP error, so the frontend can show the message inline without a catch.
json_response([
    'valid'           => $result['valid'],
    'discount_amount' => $result['discount_amount'],
    'message'         => $result['message'],
]);
