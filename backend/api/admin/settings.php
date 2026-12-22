<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$user = require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

$allowed_keys = [
    'site_name', 'site_logo_url', 'seo_description', 'og_image',
    'meta_pixel_id', 'meta_access_token', 'meta_test_event_code', 'meta_capi_enabled', 'meta_browser_pixel_enabled',
    'footer_shop_name', 'footer_tagline', 'footer_address', 'footer_phone', 'footer_email',
    'footer_facebook', 'footer_twitter', 'footer_instagram',
    'footer_links_info', 'footer_links_support', 'footer_links_policy',
    'fraud_check_enabled', 'fraud_block_by_ip', 'fraud_block_by_device',
    'fraud_block_by_phone', 'fraud_logic', 'fraud_window_hours',
    'steadfast_api_key', 'steadfast_secret_key',
    'delivery_zones',
    'sales_popup_enabled', 'sales_popup_template', 'sales_popup_interval_seconds',
    'sales_popup_display_seconds', 'sales_popup_lookback_hours',
    'ticker_enabled', 'ticker_items',
    'whatsapp_number',
    'low_stock_threshold',
];

if ($method === 'GET') {
    $placeholders = implode(',', array_fill(0, count($allowed_keys), '?'));
    $stmt = $db->prepare("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ({$placeholders})");
    $stmt->execute($allowed_keys);
    $rows = $stmt->fetchAll();

    $result = [];
    foreach ($rows as $row) {
        $result[$row['setting_key']] = $row['setting_value'];
    }

    json_response($result);
}

if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);

    if (!$body) {
        json_error('Invalid JSON body');
    }

    $stmt = $db->prepare(
        'INSERT INTO settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
    );

    $changed_keys = [];
    foreach ($allowed_keys as $key) {
        if (array_key_exists($key, $body)) {
            $stmt->execute([$key, (string) $body[$key]]);
            $changed_keys[] = $key;
        }
    }

    log_audit($user, 'settings.save', 'settings', null, ['keys' => $changed_keys]);

    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
