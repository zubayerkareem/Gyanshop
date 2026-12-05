<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method !== 'GET') {
    json_error('Method not allowed', 405);
}

$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

if ($id !== null) {
    $stmt = $db->prepare(
        'SELECT p.*, c.name AS category_name
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.id = ? LIMIT 1'
    );
    $stmt->execute([$id]);
    $product = $stmt->fetch();
    if (!$product) json_error('Product not found', 404);

    $vStmt = $db->prepare('SELECT * FROM product_variants WHERE product_id = ? ORDER BY id');
    $vStmt->execute([$id]);
    $product['variants'] = $vStmt->fetchAll();

    // cost_price is internal margin data — never expose it to the storefront.
    unset($product['cost_price']);
    foreach ($product['variants'] as &$v) { unset($v['cost_price']); }
    unset($v);

    json_response($product);
}

// Build dynamic query for list
$where  = [];
$params = [];

if (!empty($_GET['category_id'])) {
    $where[]  = 'p.category_id = ?';
    $params[] = (int) $_GET['category_id'];
}

if (isset($_GET['in_stock']) && $_GET['in_stock'] === '1') {
    $where[] = 'p.stock > 0';
}

if (isset($_GET['min_price']) && is_numeric($_GET['min_price'])) {
    $where[]  = 'p.price >= ?';
    $params[] = (float) $_GET['min_price'];
}

if (isset($_GET['max_price']) && is_numeric($_GET['max_price'])) {
    $where[]  = 'p.price <= ?';
    $params[] = (float) $_GET['max_price'];
}

$whereClause = $where ? 'WHERE ' . implode(' AND ', $where) : '';

$allowedSort = [
    'newest'      => 'p.created_at DESC',
    'price_asc'   => 'p.price ASC',
    'price_desc'  => 'p.price DESC',
    'name_asc'    => 'p.name ASC',
    'name_desc'   => 'p.name DESC',
];
$sort = $allowedSort[$_GET['sort'] ?? ''] ?? 'p.created_at DESC';

$sql = "SELECT p.*, c.name AS category_name
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        {$whereClause}
        ORDER BY {$sort}";

$stmt = $db->prepare($sql);
$stmt->execute($params);
$products = $stmt->fetchAll();

// cost_price is internal margin data — never expose it to the storefront.
foreach ($products as &$p) { unset($p['cost_price']); }
unset($p);

json_response($products);
