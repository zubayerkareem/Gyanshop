<?php
defined('APP_RUNNING') or die('Direct access forbidden');

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'GET') {
    json_error('Method not allowed', 405);
}

$db   = get_db();
$stmt = $db->prepare("SELECT id, slug, title, sections, products, settings FROM landing_pages WHERE slug = ? AND status = 'published' LIMIT 1");
$stmt->execute([trim($_GET['slug'] ?? '')]);
$slug = trim($_GET['slug'] ?? '');
$page = $stmt->fetch();
if (!$page) {
    // A renamed page keeps answering on its old slug: tell the app where it lives now.
    $old = $db->prepare("SELECT slug, settings FROM landing_pages WHERE status = 'published' AND settings LIKE ?");
    $old->execute(['%"old_slugs"%']);
    foreach ($old->fetchAll() as $cand) {
        $s = json_decode($cand['settings'], true);
        if (is_array($s['old_slugs'] ?? null) && in_array($slug, $s['old_slugs'], true)) {
            json_response(['redirect' => $cand['slug']]);
        }
    }
    json_error('Page not found', 404);
}

$page['sections'] = json_decode($page['sections'], true) ?: [];
$page['products'] = json_decode($page['products'], true) ?: [];
$page['settings'] = json_decode($page['settings'], true) ?: new stdClass();
if (is_array($page['settings'])) unset($page['settings']['old_slugs']);

// Product data is always read live; the page only stores which products to offer.
$offered = [];
$product = $db->prepare('SELECT id, name, price, stock, image_url, delivery_charges, free_delivery, options, default_variant_id FROM products WHERE id = ?');
$variant = $db->prepare('SELECT id, option1, option2, option3, price, stock, image_url FROM product_variants WHERE product_id = ? ORDER BY id');
foreach ($page['products'] as $entry) {
    $product->execute([(int) ($entry['product_id'] ?? 0)]);
    $row = $product->fetch();
    if (!$row) continue;
    $variant->execute([$row['id']]);
    $row['variants'] = $variant->fetchAll();
    $offered[] = $entry + ['product' => $row];
}
$page['products'] = $offered;

json_response($page);
