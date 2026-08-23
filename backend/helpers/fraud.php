<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// ── Best-effort client IP resolution behind cPanel/Apache ──
function get_client_ip(): string {
    $candidates = [
        $_SERVER['HTTP_X_FORWARDED_FOR'] ?? null, // may be "client, proxy1, proxy2"
        $_SERVER['HTTP_X_REAL_IP']       ?? null,
        $_SERVER['REMOTE_ADDR']          ?? null,
    ];

    foreach ($candidates as $val) {
        if (!$val) continue;
        $first = trim(explode(',', $val)[0]);
        if (filter_var($first, FILTER_VALIDATE_IP)) {
            return $first;
        }
    }

    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

// ── Read + typed-cast fraud settings from the settings table ──
function get_fraud_settings(PDO $db): array {
    $keys = [
        'fraud_check_enabled', 'fraud_block_by_ip', 'fraud_block_by_device',
        'fraud_block_by_phone', 'fraud_logic', 'fraud_window_hours',
    ];
    $placeholders = implode(',', array_fill(0, count($keys), '?'));
    $stmt = $db->prepare("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ({$placeholders})");
    $stmt->execute($keys);

    $raw = [];
    foreach ($stmt->fetchAll() as $row) {
        $raw[$row['setting_key']] = $row['setting_value'];
    }

    return [
        'enabled'      => ($raw['fraud_check_enabled']   ?? '0') === '1',
        'by_ip'        => ($raw['fraud_block_by_ip']     ?? '0') === '1',
        'by_device'    => ($raw['fraud_block_by_device'] ?? '0') === '1',
        'by_phone'     => ($raw['fraud_block_by_phone']  ?? '0') === '1',
        'logic'        => strtoupper($raw['fraud_logic'] ?? 'OR') === 'AND' ? 'AND' : 'OR',
        'window_hours' => max(1, (int) ($raw['fraud_window_hours'] ?? 24)),
    ];
}

// ── Core check: returns ['blocked' => bool, 'reason' => ?string] ──
function check_fraud_rules(PDO $db, ?string $phone, string $ip, ?string $device_id): array {
    $settings = get_fraud_settings($db);

    if (!$settings['enabled']) {
        return ['blocked' => false, 'reason' => null];
    }

    // Build the list of active signals actually usable for this request.
    $signals = [];
    if ($settings['by_phone']  && !empty($phone))     $signals['customer_phone'] = $phone;
    if ($settings['by_ip']     && !empty($ip))         $signals['ip_address']     = $ip;
    if ($settings['by_device'] && !empty($device_id))  $signals['device_id']      = $device_id;

    if (empty($signals)) {
        // Nothing to check against (e.g. only device enabled but no device_id sent).
        return ['blocked' => false, 'reason' => null];
    }

    $window = $settings['window_hours'];

    if ($settings['logic'] === 'AND') {
        // All active signals must match the SAME prior order within the window.
        $conditions = [];
        $params     = [];
        foreach ($signals as $col => $val) {
            $conditions[] = "{$col} = ?";
            $params[]     = $val;
        }
        $sql = "SELECT id FROM orders
                WHERE " . implode(' AND ', $conditions) . "
                  AND created_at >= NOW() - INTERVAL ? HOUR
                LIMIT 1";
        $params[] = $window;

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        if ($stmt->fetch()) {
            return ['blocked' => true, 'reason' => 'duplicate_order_and'];
        }
        return ['blocked' => false, 'reason' => null];
    }

    // OR: block if ANY active signal matches ANY prior order within the window.
    foreach ($signals as $col => $val) {
        $stmt = $db->prepare(
            "SELECT id FROM orders WHERE {$col} = ? AND created_at >= NOW() - INTERVAL ? HOUR LIMIT 1"
        );
        $stmt->execute([$val, $window]);
        if ($stmt->fetch()) {
            return ['blocked' => true, 'reason' => "duplicate_order_{$col}"];
        }
    }

    return ['blocked' => false, 'reason' => null];
}
