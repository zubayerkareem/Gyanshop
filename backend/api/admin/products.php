<?php
defined('APP_RUNNING') or die('Direct access forbidden');

require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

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
        $price = isset($v['price']) ? (float) $v['price'] : 0.0;
        $stock = isset($v['stock']) ? max(0, (int) $v['stock']) : 0;
        $row   = [
            $v['option1'] ?? null,
            $v['option2'] ?? null,
            $v['option3'] ?? null,
            $v['sku'] ?? null,
            $price,
            $stock,
            $v['image_url'] ?? null,
        ];

        if (!empty($v['id'])) {
            $vid = (int) $v['id'];
            $submittedIds[] = $vid;
            $stmt = $db->prepare(
                'UPDATE product_variants SET option1=?, option2=?, option3=?, sku=?, price=?, stock=?, image_url=?
                 WHERE id = ? AND product_id = ?'
            );
            $stmt->execute([...$row, $vid, $productId]);
        } else {
            $stmt = $db->prepare(
                'INSERT INTO product_variants (product_id, option1, option2, option3, sku, price, stock, image_url)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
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

    $stock = isset($body['stock']) ? max(0, (int) $body['stock']) : 0;

    $category_id = isset($body['category_id']) && $body['category_id'] !== '' ? (int) $body['category_id'] : null;

    $db->beginTransaction();
    try {
        $stmt = $db->prepare(
            'INSERT INTO products (name, description, short_description, long_description, usp, price, image_url, gallery_images, video_url, stock, category_id, options)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $body['name'],
            $body['description'] ?? null,
            $body['short_description'] ?? null,
            $body['long_description'] ?? null,
            $body['usp'] ?? null,
            $price,
            $body['image_url'] ?? null,
            isset($body['gallery_images']) ? $body['gallery_images'] : null,
            $body['video_url'] ?? null,
            $stock,
            $category_id,
            $body['options'] ?? null,
        ]);

        $newId = (int) $db->lastInsertId();

        if (!empty($body['variants'])) {
            sync_product_variants($db, $newId, $body['variants']);
        }

        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }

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

    $allowed = ['name', 'description', 'short_description', 'long_description', 'usp', 'price', 'image_url', 'gallery_images', 'video_url', 'stock', 'category_id', 'cross_sell_ids', 'review_type', 'review_images', 'options'];
    $sets    = [];
    $values  = [];

    foreach ($allowed as $field) {
        if (array_key_exists($field, $body)) {
            $sets[]   = "{$field} = ?";
            $values[] = match($field) {
                'price'       => (float) $body[$field],
                'stock'       => max(0, (int) $body[$field]),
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
        }

        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }

    json_response(['success' => true]);
}

if ($method === 'DELETE') {
    require_admin();

    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id < 1) {
        json_error('Invalid product ID');
    }

    $stmt = $db->prepare('DELETE FROM products WHERE id = ?');
    $stmt->execute([$id]);

    if ($stmt->rowCount() === 0) {
        json_error('Product not found', 404);
    }

    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
