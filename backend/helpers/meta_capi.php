<?php
defined('APP_RUNNING') or die('Direct access forbidden');

function get_capi_settings(): array {
    $db   = get_db();
    $stmt = $db->query(
        "SELECT setting_key, setting_value FROM settings
         WHERE setting_key IN ('meta_pixel_id','meta_access_token','meta_test_event_code','meta_capi_enabled')"
    );
    $rows = $stmt->fetchAll();

    $cfg = [];
    foreach ($rows as $row) {
        $cfg[$row['setting_key']] = $row['setting_value'];
    }
    return $cfg;
}

function hash_user_data(string $value): string {
    return hash('sha256', strtolower(trim($value)));
}

// ── Shared user_data builder: IP/UA/fbp/fbc + optional hashed em/ph ──
function build_capi_user_data(array $extra = []): array {
    $user_data = [
        'client_ip_address' => $_SERVER['REMOTE_ADDR'] ?? '',
        'client_user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? '',
    ];

    if (!empty($_COOKIE['_fbp'])) {
        $user_data['fbp'] = $_COOKIE['_fbp'];
    }
    if (!empty($_COOKIE['_fbc'])) {
        $user_data['fbc'] = $_COOKIE['_fbc'];
    }

    if (!empty($extra['email'])) {
        $user_data['em'] = [hash_user_data($extra['email'])];
    }
    if (!empty($extra['phone'])) {
        $user_data['ph'] = [hash_user_data($extra['phone'])];
    }

    return $user_data;
}

// ── Generic CAPI event sender — used for PageView/ViewContent/AddToCart/
//    InitiateCheckout (client-initiated, via api/public/track.php) and
//    Purchase (server-initiated, via api/orders.php). Never throws —
//    failures are logged, never surfaced to the caller. ──
function send_capi_event(
    string $event_name,
    string $event_id,
    array $custom_data = [],
    array $user_data_extra = [],
    ?string $event_source_url = null
): void {
    try {
        $cfg = get_capi_settings();

        if (($cfg['meta_capi_enabled'] ?? '0') !== '1') {
            return;
        }

        $pixel_id     = $cfg['meta_pixel_id'] ?? '';
        $access_token = $cfg['meta_access_token'] ?? '';

        if ($pixel_id === '' || $access_token === '') {
            return;
        }

        $event = [
            'event_name'       => $event_name,
            'event_time'       => time(),
            'event_id'         => $event_id,
            'action_source'    => 'website',
            'event_source_url' => $event_source_url ?? (defined('SITE_URL') ? SITE_URL : ''),
            'user_data'        => build_capi_user_data($user_data_extra),
        ];

        if (!empty($custom_data)) {
            $event['custom_data'] = $custom_data;
        }

        $payload = ['data' => [$event]];

        if (!empty($cfg['meta_test_event_code'])) {
            $payload['test_event_code'] = $cfg['meta_test_event_code'];
        }

        $url = sprintf(
            'https://graph.facebook.com/v19.0/%s/events?access_token=%s',
            urlencode($pixel_id),
            urlencode($access_token)
        );

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => json_encode($payload),
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 5,
        ]);
        $response  = curl_exec($ch);
        $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($http_code < 200 || $http_code >= 300) {
            throw new RuntimeException("CAPI HTTP {$http_code} ({$event_name}): {$response}");
        }
    } catch (Throwable $e) {
        $log_file = defined('CAPI_LOG_FILE') ? CAPI_LOG_FILE : __DIR__ . '/../logs/capi_errors.log';
        $dir = dirname($log_file);
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
        @file_put_contents(
            $log_file,
            '[' . date('Y-m-d H:i:s') . '] ' . $e->getMessage() . PHP_EOL,
            FILE_APPEND | LOCK_EX
        );
    }
}

// ── Purchase is server-authoritative: always triggered from orders.php
//    right after a real order is inserted, never from client input. ──
function send_capi_purchase_event(array $order, array $items): void {
    $contents = array_map(fn($it) => [
        'id'         => (string) $it['product_id'],
        'quantity'   => (int)    $it['quantity'],
        'item_price' => (float)  $it['price'],
    ], $items);

    $custom_data = [
        'currency'     => 'BDT',
        'value'        => (float) $order['total'],
        'contents'     => $contents,
        'content_type' => 'product',
    ];

    $user_data_extra = [
        'email' => $order['customer_email'] ?? '',
        'phone' => $order['customer_phone'] ?? '',
    ];

    send_capi_event('Purchase', $order['event_id'], $custom_data, $user_data_extra);
}
