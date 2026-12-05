<?php
define('APP_RUNNING', true);

// Lightweight health check, answered before config.php is required so the
// installer can verify URL rewriting works on a not-yet-installed site.
$boot_path = '/' . trim((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH), '/');
if (!is_file(__DIR__ . '/config.php')) {
    header('Content-Type: application/json; charset=utf-8');
    if ($boot_path === '/api/ping') {
        echo json_encode(['ok' => true, 'installed' => false]);
    } else {
        http_response_code(503);
        echo json_encode(['error' => 'Application is not installed yet.']);
    }
    exit;
}

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/helpers/cors.php';
require_once __DIR__ . '/helpers/db.php';
require_once __DIR__ . '/helpers/auth.php';
require_once __DIR__ . '/helpers/audit.php';
require_once __DIR__ . '/helpers/meta_capi.php';
require_once __DIR__ . '/helpers/fraud.php';
require_once __DIR__ . '/helpers/steadfast.php';
require_once __DIR__ . '/helpers/shipping.php';
require_once __DIR__ . '/helpers/coupon.php';

if ($boot_path === '/api/ping') {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => true, 'installed' => true]);
    exit;
}

// Apply CORS and handle preflight for every request
handle_preflight();
apply_security_headers();

$uri    = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
$uri    = '/' . trim($uri, '/');
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

// ── Public routes ────────────────────────────────────────
if ($uri === '/api/products' || strpos($uri, '/api/products') === 0) {
    require __DIR__ . '/api/products.php';
}

if ($uri === '/api/orders') {
    require __DIR__ . '/api/orders.php';
}

if ($uri === '/api/public/pixel') {
    require __DIR__ . '/api/public/pixel.php';
}

if ($uri === '/api/public/track') {
    require __DIR__ . '/api/public/track.php';
}

if ($uri === '/api/public/footer') {
    require __DIR__ . '/api/public/footer.php';
}

if ($uri === '/api/public/site') {
    require __DIR__ . '/api/public/site.php';
}

if ($uri === '/api/public/categories') {
    require __DIR__ . '/api/public/categories.php';
}

if ($uri === '/api/public/page') {
    require __DIR__ . '/api/public/page.php';
}

if ($uri === '/api/public/blog') {
    require __DIR__ . '/api/public/blog.php';
}

if ($uri === '/api/public/sliders') {
    require __DIR__ . '/api/public/sliders.php';
}

if ($uri === '/api/public/shipping') {
    require __DIR__ . '/api/public/shipping.php';
}

if ($uri === '/api/public/coupon-validate') {
    require __DIR__ . '/api/public/coupon.php';
}

if ($uri === '/api/public/order-status') {
    require __DIR__ . '/api/public/order-status.php';
}

if ($uri === '/api/public/recent-sales') {
    require __DIR__ . '/api/public/recent-sales.php';
}

if ($uri === '/api/public/ticker') {
    require __DIR__ . '/api/public/ticker.php';
}

if ($uri === '/api/public/whatsapp') {
    require __DIR__ . '/api/public/whatsapp.php';
}

if ($uri === '/api/public/landing-page') {
    require __DIR__ . '/api/public/landing-page.php';
}

// ── Admin routes ─────────────────────────────────────────
if ($uri === '/api/admin/login') {
    require __DIR__ . '/api/admin/login.php';
}

if ($uri === '/api/admin/orders') {
    require __DIR__ . '/api/admin/orders.php';
}

if ($uri === '/api/admin/courier') {
    require __DIR__ . '/api/admin/courier.php';
}

if ($uri === '/api/admin/products') {
    require __DIR__ . '/api/admin/products.php';
}

if ($uri === '/api/admin/settings') {
    require __DIR__ . '/api/admin/settings.php';
}

if ($uri === '/api/admin/upload') {
    require __DIR__ . '/api/admin/upload.php';
}

if ($uri === '/api/admin/categories') {
    require __DIR__ . '/api/admin/categories.php';
}

if ($uri === '/api/admin/pages') {
    require __DIR__ . '/api/admin/pages.php';
}

if ($uri === '/api/admin/customers') {
    require __DIR__ . '/api/admin/customers.php';
}

if ($uri === '/api/admin/moderators') {
    require __DIR__ . '/api/admin/moderators.php';
}

if ($uri === '/api/admin/blog') {
    require __DIR__ . '/api/admin/blog.php';
}

if ($uri === '/api/admin/sliders') {
    require __DIR__ . '/api/admin/sliders.php';
}

if ($uri === '/api/admin/coupons') {
    require __DIR__ . '/api/admin/coupons.php';
}

if ($uri === '/api/admin/landing-pages') {
    require __DIR__ . '/api/admin/landing-pages.php';
}

if ($uri === '/api/admin/users') {
    require __DIR__ . '/api/admin/users.php';
}

if ($uri === '/api/admin/capi-status') {
    require __DIR__ . '/api/admin/capi-status.php';
}

if ($uri === '/api/admin/audit-log') {
    require __DIR__ . '/api/admin/audit-log.php';
}

json_error('Not found', 404);
