<?php
defined('APP_RUNNING') or die('Direct access forbidden');

const DEFAULT_DELIVERY_ZONES = [
    ['id' => 'inside_dhaka',  'label' => 'ঢাকার ভিতরে', 'charge' => 60],
    ['id' => 'outside_dhaka', 'label' => 'ঢাকার বাইরে', 'charge' => 120],
];

// Zones live in settings.delivery_zones as JSON [{id,label,charge}]. Anything
// malformed is dropped; if nothing valid remains, the defaults are used.
function get_delivery_zones(PDO $db): array {
    $stmt = $db->prepare("SELECT setting_value FROM settings WHERE setting_key = 'delivery_zones'");
    $stmt->execute();
    $raw   = $stmt->fetchColumn();
    $zones = [];
    $seen  = [];

    foreach ((is_string($raw) ? json_decode($raw, true) : null) ?: [] as $z) {
        $id    = is_array($z) ? trim((string) ($z['id'] ?? '')) : '';
        $label = is_array($z) ? trim((string) ($z['label'] ?? '')) : '';
        if ($id === '' || $label === '' || isset($seen[$id]) || !is_numeric($z['charge'] ?? null)) {
            continue;
        }
        $seen[$id] = true;
        $zones[]   = ['id' => $id, 'label' => $label, 'charge' => max(0.0, (float) $z['charge'])];
    }

    return $zones ?: DEFAULT_DELIVERY_ZONES;
}

// $lines: each ['delivery_charges' => ?array (zoneId => charge), 'free_delivery' => bool].
// Any free-delivery line makes the whole order free; otherwise the highest line
// charge for the chosen zone applies (a line without an override for that zone
// uses the zone's own charge).
function calculate_cart_delivery(array $lines, array $zone): float {
    $charge = 0.0;
    foreach ($lines as $line) {
        if (!empty($line['free_delivery'])) {
            return 0.00;
        }
        $override = $line['delivery_charges'][$zone['id']] ?? null;
        $charge   = max($charge, $override !== null ? (float) $override : (float) $zone['charge']);
    }
    return $charge;
}
