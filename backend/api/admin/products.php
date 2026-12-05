<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$user = require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

// Admin-only product read — identical shape to the public /api/products
// endpoint, except cost_price is included (the public endpoint strips it,
// since it's internal margin data). Used by the admin panel's product
// editor and reporting, which need cost_price to be visible/editable.
if ($method === 'GET') {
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

        json_response($product);
    }

    $stmt = $db->query(
        'SELECT p.*, c.name AS category_name
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         ORDER BY p.created_at DESC'
    );
    json_response($stmt->fetchAll());
}

// Upsert `product_variants` rows for a product from a submitted `variants`
// array (rows with an `id` are updated, rows without are inserted, any
// existing row not present in the submitted set is deleted), then recompute
// the rollup `products.price` (MIN) / `products.stock` (SUM) from whatever
// variants remain. No-op if `$variants` isn't an array.
function sync_product_variants(PDO $db, int $productId, mixed $variants): void {
    if (!is_array($variants)) {
        return;
    }

    $existingStmt = $db->prepare('SELECT id FROM product_variants WHERE product_id = ?');
    $existingStmt->execute([$productId]);
    $existingIds  = array_map('intval', array_column($existingStmt->fetchAll(), 'id'));
    $submittedIds = [];

    foreach ($variants as $v) {
        $price      = isset($v['price']) ? (float) $v['price'] : 0.0;
        $stock      = isset($v['stock']) ? max(0, (int) $v['stock']) : 0;
        $cost_price = isset($v['cost_price']) && $v['cost_price'] !== '' ? (float) $v['cost_price'] : null;
        $row   = [
            $v['option1'] ?? null,
            $v['option2'] ?? null,
            $v['option3'] ?? null,
            $v['sku'] ?? null,
            $price,
            $cost_price,
            $stock,
            $v['image_url'] ?? null,
        ];

        if (!empty($v['id'])) {
            $vid = (int) $v['id'];
            $submittedIds[] = $vid;
            $stmt = $db->prepare(
                'UPDATE product_variants SET option1=?, option2=?, option3=?, sku=?, price=?, cost_price=?, stock=?, image_url=?
                 WHERE id = ? AND product_id = ?'
            );
            $stmt->execute([...$row, $vid, $productId]);
        } else {
            $stmt = $db->prepare(
                'INSERT INTO product_variants (product_id, option1, option2, option3, sku, price, cost_price, stock, image_url)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([$productId, ...$row]);
            $submittedIds[] = (int) $db->lastInsertId();
        }
    }

    $toDelete = array_diff($existingIds, $submittedIds);
    if (!empty($toDelete)) {
        $placeholders = implode(',', array_fill(0, count($toDelete), '?'));
        $db->prepare("DELETE FROM product_variants WHERE id IN ({$placeholders})")
           ->execute(array_values($toDelete));
    }

    $rollup = $db->prepare('SELECT MIN(price) AS min_price, SUM(stock) AS total_stock FROM product_variants WHERE product_id = ?');
    $rollup->execute([$productId]);
    $r = $rollup->fetch();
    if ($r && $r['min_price'] !== null) {
        $db->prepare('UPDATE products SET price = ?, stock = ? WHERE id = ?')
           ->execute([$r['min_price'], (int) $r['total_stock'], $productId]);
    }
}

// Resolve the client-sent default key ("Red / M": non-empty option1..3 joined by
// " / ") to one of this product's variant ids. Null when blank or no match.
function apply_default_variant(PDO $db, int $productId, mixed $key): void {
    $variantId = null;
    if (is_string($key) && $key !== '') {
        $stmt = $db->prepare('SELECT id, option1, option2, option3 FROM product_variants WHERE product_id = ?');
        $stmt->execute([$productId]);
        foreach ($stmt->fetchAll() as $row) {
            $parts = array_filter([$row['option1'], $row['option2'], $row['option3']], fn($p) => $p !== null && $p !== '');
            if (implode(' / ', $parts) === $key) {
                $variantId = (int) $row['id'];
                break;
            }
        }
    }
    $db->prepare('UPDATE products SET default_variant_id = ? WHERE id = ?')->execute([$variantId, $productId]);
}

// Per-zone delivery overrides: {zoneId: charge}. Accepts an array or JSON string;
// drops blank/non-numeric entries and returns JSON, or null when nothing is set.
function parse_delivery_charges(mixed $v): ?string {
    if (is_string($v)) {
        $v = json_decode($v, true);
    }
    if (!is_array($v)) {
        return null;
    }
    $clean = [];
    foreach ($v as $zoneId => $charge) {
        if ($charge !== '' && $charge !== null && is_numeric($charge)) {
            $clean[(string) $zoneId] = max(0.0, (float) $charge);
        }
    }
    return $clean ? json_encode($clean) : null;
}

if ($method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);

    $required = ['name', 'price'];
    foreach ($required as $field) {
        if (!isset($body[$field]) || $body[$field] === '') {
            json_error("Missing required field: {$field}");
        }
    }

    $price = (float) $body['price'];
    if ($price < 0) {
        json_error('Price must be non-negative');
    }

    $stock      = isset($body['stock']) ? max(0, (int) $body['stock']) : 0;
    $cost_price = isset($body['cost_price']) ? (float) $body['cost_price'] : 0.0;

    $category_id = isset($body['category_id']) && $body['category_id'] !== '' ? (int) $body['category_id'] : null;

    $db->beginTransaction();
    try {
        $stmt = $db->prepare(
            'INSERT INTO products (name, description, short_description, long_description, usp, price, cost_price, delivery_charges, free_delivery, image_url, gallery_images, video_url, stock, category_id, options, faqs)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $body['name'],
            $body['description'] ?? null,
            $body['short_description'] ?? null,
            $body['long_description'] ?? null,
            $body['usp'] ?? null,
            $price,
            $cost_price,
            parse_delivery_charges($body['delivery_charges'] ?? null),
            !empty($body['free_delivery']) ? 1 : 0,
            $body['image_url'] ?? null,
            isset($body['gallery_images']) ? $body['gallery_images'] : null,
            $body['video_url'] ?? null,
            $stock,
            $category_id,
            $body['options'] ?? null,
            $body['faqs'] ?? null,
        ]);

        $newId = (int) $db->lastInsertId();

        if (!empty($body['variants'])) {
            sync_product_variants($db, $newId, $body['variants']);
            apply_default_variant($db, $newId, $body['default_variant_key'] ?? null);
        }

        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }

    log_audit($user, 'product.create', 'product', $newId, ['name' => $body['name']]);

    json_response(['id' => $newId], 201);
}

if ($method === 'PUT') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) {
        json_error('Invalid product ID');
    }

    $body = json_decode(file_get_contents('php://input'), true);
    if (!$body) {
        json_error('Invalid JSON body');
    }

    $allowed = ['name', 'description', 'short_description', 'long_description', 'usp', 'price', 'cost_price', 'image_url', 'gallery_images', 'video_url', 'stock', 'category_id', 'cross_sell_ids', 'review_type', 'review_images', 'options', 'faqs', 'delivery_charges', 'free_delivery'];
    $sets    = [];
    $values  = [];

    foreach ($allowed as $field) {
        if (array_key_exists($field, $body)) {
            $sets[]   = "{$field} = ?";
            $values[] = match($field) {
                'price', 'cost_price' => (float) $body[$field],
                'stock'       => max(0, (int) $body[$field]),
                'delivery_charges' => parse_delivery_charges($body[$field]),
                'free_delivery'   => !empty($body[$field]) ? 1 : 0,
                'category_id' => ($body[$field] !== '' && $body[$field] !== null) ? (int) $body[$field] : null,
                default       => $body[$field],
            };
        }
    }

    $hasVariants = array_key_exists('variants', $body) && is_array($body['variants']);

    if (empty($sets) && !$hasVariants) {
        json_error('No fields to update');
    }

    $db->beginTransaction();
    try {
        if (!empty($sets)) {
            $values[] = $id;
            $stmt     = $db->prepare('UPDATE products SET ' . implode(', ', $sets) . ' WHERE id = ?');
            $stmt->execute($values);
        }

        // Variant sync runs after the general field update and has final say
        // over price/stock (rolled up from variants), matching how a product
        // with variants no longer takes its price/stock directly.
        if ($hasVariants) {
            sync_product_variants($db, $id, $body['variants']);
            apply_default_variant($db, $id, $body['default_variant_key'] ?? null);
        }

        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }

    log_audit($user, 'product.update', 'product', $id, ['fields' => array_keys($body)]);

    json_response(['success' => true]);
}

if ($method === 'DELETE') {
    $user = require_admin();

    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) {
        json_error('Invalid product ID');
    }

    $stmt = $db->prepare('DELETE FROM products WHERE id = ?');
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) {
        json_error('Product not found', 404);
    }

    log_audit($user, 'product.delete', 'product', $id);

    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
