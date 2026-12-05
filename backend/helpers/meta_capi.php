<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// Server-side-only Meta Conversions API. Every event (PageView, ViewContent,
// AddToCart, InitiateCheckout, Purchase, ...) is written to `capi_outbox`
// (event_id is UNIQUE, so a retried request can never create a duplicate) and
// then sent to Meta after the HTTP response has been flushed. Failures stay
// in the outbox and are retried by backend/cron/capi-retry.php.

const CAPI_API_VERSION = 'v23.0';
const CAPI_MAX_ATTEMPTS = 5;

function get_capi_settings(): array {
    $db   = get_db();
    $stmt = $db->query(
        "SELECT setting_key, setting_value FROM settings
         WHERE setting_key IN ('meta_pixel_id','meta_access_token','meta_test_event_code','meta_capi_enabled')"
    );
    $cfg = [];
    foreach ($stmt->fetchAll() as $row) {
        $cfg[$row['setting_key']] = $row['setting_value'];
    }
    return $cfg;
}

function capi_is_configured(array $cfg): bool {
    return ($cfg['meta_capi_enabled'] ?? '0') === '1'
        && ($cfg['meta_pixel_id'] ?? '') !== ''
        && ($cfg['meta_access_token'] ?? '') !== '';
}

// Real visitor IP behind Cloudflare / LiteSpeed / other proxies. Meta wants
// the customer's address (IPv6 if they have it), never the proxy's.
function capi_client_ip(): string {
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_REAL_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'] as $key) {
        $val = $_SERVER[$key] ?? '';
        if ($val === '') continue;
        $first = trim(explode(',', $val)[0]);
        if (filter_var($first, FILTER_VALIDATE_IP)) {
            return $first;
        }
    }
    return '';
}

function capi_hash(string $value): ?string {
    $value = mb_strtolower(trim($value));
    return $value === '' ? null : hash('sha256', $value);
}

// Meta expects digits only, with country code: 8801XXXXXXXXX for Bangladesh.
function capi_normalize_phone(string $phone): string {
    $phone = strtr($phone, ['০'=>'0','১'=>'1','২'=>'2','৩'=>'3','৪'=>'4','৫'=>'5','৬'=>'6','৭'=>'7','৮'=>'8','৯'=>'9']);
    $d = preg_replace('/\D+/', '', $phone);
    if ($d === '') return '';
    if (str_starts_with($d, '880')) return $d;
    if (str_starts_with($d, '0'))   return '880' . substr($d, 1);
    if (strlen($d) === 10 && $d[0] === '1') return '880' . $d;
    return $d;
}

// $c keys (all optional): ip, ua, fbp, fbc, external_id, email, phone, name
function capi_build_user_data(array $c): array {
    $u = [];

    if (!empty($c['ip'])) $u['client_ip_address'] = $c['ip'];
    if (!empty($c['ua'])) $u['client_user_agent'] = substr((string) $c['ua'], 0, 500);
    if (!empty($c['fbp']) && is_string($c['fbp'])) $u['fbp'] = substr($c['fbp'], 0, 255);
    if (!empty($c['fbc']) && is_string($c['fbc'])) $u['fbc'] = substr($c['fbc'], 0, 255);

    if (!empty($c['external_id']) && ($h = capi_hash((string) $c['external_id']))) {
        $u['external_id'] = [$h];
    }
    if (!empty($c['email']) && ($h = capi_hash((string) $c['email']))) {
        $u['em'] = [$h];
    }
    if (!empty($c['phone'])) {
        $p = capi_normalize_phone((string) $c['phone']);
        if ($p !== '') $u['ph'] = [hash('sha256', $p)];
    }
    if (!empty($c['name'])) {
        $parts = preg_split('/\s+/u', trim((string) $c['name']), -1, PREG_SPLIT_NO_EMPTY);
        if ($parts) {
            if ($h = capi_hash($parts[0])) $u['fn'] = [$h];
            if (count($parts) > 1 && ($h = capi_hash($parts[count($parts) - 1]))) $u['ln'] = [$h];
        }
    }
    $u['country'] = [hash('sha256', 'bd')];

    return $u;
}

// Queue one event. Returns the outbox id, or null when tracking is off or
// this event_id was already queued (that is the deduplication guarantee).
function capi_queue_event(
    string $event_name,
    string $event_id,
    array $custom_data,
    array $ctx,
    ?string $source_url = null,
    ?int $event_time = null
): ?int {
    try {
        $cfg = get_capi_settings();
        if (!capi_is_configured($cfg)) {
            return null;
        }

        $event = [
            'event_name'       => $event_name,
            'event_time'       => $event_time ?? time(),
            'event_id'         => $event_id,
            'action_source'    => 'website',
            'event_source_url' => $source_url ?: (defined('SITE_URL') ? SITE_URL : ''),
            'user_data'        => capi_build_user_data($ctx),
        ];
        if (!empty($custom_data)) {
            $event['custom_data'] = $custom_data;
        }

        $db   = get_db();
        $stmt = $db->prepare(
            'INSERT IGNORE INTO capi_outbox (event_id, event_name, event_time, payload, status)
             VALUES (?, ?, ?, ?, \'pending\')'
        );
        $stmt->execute([$event_id, $event_name, $event['event_time'], json_encode($event, JSON_UNESCAPED_UNICODE)]);

        return $stmt->rowCount() === 1 ? (int) $db->lastInsertId() : null;
    } catch (Throwable $e) {
        capi_log('queue ' . $event_name . ': ' . $e->getMessage());
        return null;
    }
}

// Send an already-queued row. Never throws.
function capi_send_row(int $id): void {
    try {
        $db   = get_db();
        $stmt = $db->prepare('SELECT * FROM capi_outbox WHERE id = ? AND status = \'pending\'');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) return;

        $cfg = get_capi_settings();
        if (!capi_is_configured($cfg)) return;

        $payload = ['data' => [json_decode($row['payload'], true)]];
        if (!empty($cfg['meta_test_event_code'])) {
            $payload['test_event_code'] = $cfg['meta_test_event_code'];
        }

        $url = sprintf(
            'https://graph.facebook.com/%s/%s/events?access_token=%s',
            CAPI_API_VERSION, urlencode($cfg['meta_pixel_id']), urlencode($cfg['meta_access_token'])
        );
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => json_encode($payload, JSON_UNESCAPED_UNICODE),
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 10,
        ]);
        $response = curl_exec($ch);
        $http     = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr  = curl_error($ch);
        curl_close($ch);

        $decoded = is_string($response) ? json_decode($response, true) : null;
        if ($http >= 200 && $http < 300 && ($decoded['events_received'] ?? 0) >= 1) {
            $db->prepare('UPDATE capi_outbox SET status = \'sent\', sent_at = NOW(), last_error = NULL WHERE id = ?')
               ->execute([$id]);
            return;
        }

        $err = $curlErr !== '' ? $curlErr : "HTTP {$http}: " . substr((string) $response, 0, 500);
        $attempts = (int) $row['attempts'] + 1;
        $db->prepare('UPDATE capi_outbox SET attempts = ?, last_error = ?, status = ? WHERE id = ?')
           ->execute([$attempts, $err, $attempts >= CAPI_MAX_ATTEMPTS ? 'failed' : 'pending', $id]);
        capi_log("{$row['event_name']} #{$id}: {$err}");
    } catch (Throwable $e) {
        capi_log("send #{$id}: " . $e->getMessage());
    }
}

// Flush the HTTP response to the visitor first, then talk to Meta, so
// checkout / page loads never wait on (or fail because of) the Graph API.
function capi_dispatch_after_response(int $id): void {
    register_shutdown_function(function () use ($id) {
        ignore_user_abort(true);
        if (function_exists('litespeed_finish_request')) {
            litespeed_finish_request();
        } elseif (function_exists('fastcgi_finish_request')) {
            fastcgi_finish_request();
        }
        capi_send_row($id);
    });
}

// Used by the cron script: retry events that have not been delivered yet.
// Meta accepts events up to 7 days old, so anything older is marked failed.
function capi_retry_pending(int $limit = 50): int {
    $db = get_db();
    $db->exec("UPDATE capi_outbox SET status = 'failed', last_error = 'expired (older than 7 days)'
               WHERE status = 'pending' AND event_time < UNIX_TIMESTAMP() - 604800");
    $stmt = $db->prepare("SELECT id FROM capi_outbox WHERE status = 'pending' ORDER BY id LIMIT " . (int) $limit);
    $stmt->execute();
    $ids = array_column($stmt->fetchAll(), 'id');
    foreach ($ids as $id) {
        capi_send_row((int) $id);
    }
    return count($ids);
}

function capi_log(string $message): void {
    $log_file = defined('CAPI_LOG_FILE') ? CAPI_LOG_FILE : __DIR__ . '/../logs/capi_errors.log';
    $dir = dirname($log_file);
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    @file_put_contents($log_file, '[' . date('Y-m-d H:i:s') . '] ' . $message . PHP_EOL, FILE_APPEND | LOCK_EX);
}

// Purchase is server-authoritative: queued from orders.php right after the
// order row is committed, using the data stored for that order.
function capi_queue_purchase(array $order, array $items): ?int {
    $contents = array_map(fn($it) => [
        'id'         => (string) $it['product_id'],
        'quantity'   => (int) $it['quantity'],
        'item_price' => (float) $it['price'],
    ], $items);

    $custom = [
        'currency'     => 'BDT',
        'value'        => (float) $order['total'],
        'content_type' => 'product',
        'content_ids'  => array_map(fn($c) => $c['id'], $contents),
        'contents'     => $contents,
        'num_items'    => array_sum(array_column($contents, 'quantity')),
        'order_id'     => (string) $order['order_id'],
    ];

    return capi_queue_event('Purchase', $order['event_id'], $custom, [
        'ip'          => $order['ip'] ?? '',
        'ua'          => $order['ua'] ?? '',
        'fbp'         => $order['fbp'] ?? null,
        'fbc'         => $order['fbc'] ?? null,
        'external_id' => $order['device_id'] ?? null,
        'email'       => $order['customer_email'] ?? '',
        'phone'       => $order['customer_phone'] ?? '',
        'name'        => $order['customer_name'] ?? '',
    ], $order['event_source_url'] ?? null);
}
