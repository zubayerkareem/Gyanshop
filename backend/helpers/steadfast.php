<?php
defined('APP_RUNNING') or die('Direct access forbidden');

const STEADFAST_BASE_URL = 'https://portal.packzy.com/api/v1';

function get_steadfast_settings(): array {
    $db   = get_db();
    $stmt = $db->query(
        "SELECT setting_key, setting_value FROM settings
         WHERE setting_key IN ('steadfast_api_key','steadfast_secret_key')"
    );
    $rows = $stmt->fetchAll();

    $cfg = [];
    foreach ($rows as $row) {
        $cfg[$row['setting_key']] = $row['setting_value'];
    }
    return $cfg;
}

// Normalizes a loosely-formatted BD phone number to the 11-digit "01XXXXXXXXX"
// form Steadfast requires. Returns null if it can't be normalized.
function normalize_bd_phone(string $raw): ?string {
    $digits = preg_replace('/\D+/', '', $raw);

    if (strpos($digits, '880') === 0 && strlen($digits) === 13) {
        $digits = '0' . substr($digits, 3);
    } elseif (strlen($digits) === 10 && $digits[0] === '1') {
        $digits = '0' . $digits;
    }

    if (strlen($digits) === 11 && $digits[0] === '0') {
        return $digits;
    }
    return null;
}

// Creates a single Steadfast consignment and returns its "consignment" object
// (consignment_id, tracking_code, status, ...). Throws RuntimeException on a
// transport-level failure or a non-2xx/non-JSON response.
//
// Note: Steadfast's /create_order/bulk-order endpoint was tried first (per
// their docs) but proved unreliable in testing — a well-formed array body
// returns HTTP 200 with an empty data:[] (silently drops every item), and the
// alternate "data as a JSON-encoded string" form crashes their server with an
// HTML 500. The single-order endpoint works correctly, so multi-order sends
// just call this once per order instead.
function steadfast_create_order(array $payload): array {
    $cfg = get_steadfast_settings();

    $api_key    = $cfg['steadfast_api_key']    ?? '';
    $secret_key = $cfg['steadfast_secret_key'] ?? '';

    if ($api_key === '' || $secret_key === '') {
        throw new RuntimeException('Steadfast API key/secret not configured');
    }

    $ch = curl_init(STEADFAST_BASE_URL . '/create_order');
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($payload),
        CURLOPT_HTTPHEADER     => [
            'Api-Key: '    . $api_key,
            'Secret-Key: ' . $secret_key,
            'Content-Type: application/json',
        ],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 20,
    ]);
    $response  = curl_exec($ch);
    $curl_err  = curl_error($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($response === false) {
        throw new RuntimeException('Steadfast request failed: ' . $curl_err);
    }

    $decoded = json_decode($response, true);

    if ($http_code < 200 || $http_code >= 300 || !is_array($decoded)) {
        // Non-JSON (e.g. an HTML error page) — keep the failure message short
        // instead of dumping raw HTML into the admin UI.
        $detail = is_array($decoded) ? json_encode($decoded) : substr(strip_tags($response), 0, 200);
        throw new RuntimeException("Steadfast HTTP {$http_code}: {$detail}");
    }

    if (!isset($decoded['consignment']) || !is_array($decoded['consignment'])) {
        $detail = $decoded['message'] ?? json_encode($decoded);
        throw new RuntimeException("Steadfast: {$detail}");
    }

    return $decoded['consignment'];
}
