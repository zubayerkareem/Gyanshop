<?php
defined('APP_RUNNING') or die('Direct access forbidden');

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'GET') {
    json_error('Method not allowed', 405);
}

$db = get_db();
$shipping = get_shipping_settings($db);

json_response([
    'delivery_charge_amount'  => $shipping['amount'],
    'free_delivery_threshold' => $shipping['threshold'],
]);
