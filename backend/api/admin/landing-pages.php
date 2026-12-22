<?php
defined('APP_RUNNING') or die('Direct access forbidden');

$user   = require_admin();
$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);
$id     = isset($_GET['id']) ? (int) $_GET['id'] : 0;

function lp_decode(array $row): array {
    $row['sections'] = json_decode($row['sections'], true) ?: [];
    $row['products'] = json_decode($row['products'], true) ?: [];
    $row['settings'] = json_decode($row['settings'], true) ?: new stdClass();
    return $row;
}

function lp_find(PDO $db, int $id): array {
    $stmt = $db->prepare('SELECT * FROM landing_pages WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json_error('Page not found', 404);
    return $row;
}

// Slugs a page used before it was renamed (kept in settings.old_slugs so old links redirect).
function lp_old_slugs(?array $row): array {
    $settings = $row ? json_decode($row['settings'], true) : null;
    return is_array($settings['old_slugs'] ?? null) ? array_values(array_filter($settings['old_slugs'], 'is_string')) : [];
}

// Validates the editable fields and returns them ready for the database.
// $current is the stored row when editing, so a renamed slug can be remembered.
function lp_input(mixed $body, PDO $db, ?array $current = null): array {
    if (!is_array($body)) json_error('Invalid JSON body');
    $title  = trim($body['title'] ?? '');
    $slug   = mb_strtolower(trim((string) ($body['slug'] ?? '')));
    $status = ($body['status'] ?? 'draft') === 'published' ? 'published' : 'draft';
    if ($title === '') json_error('Title is required');
    if (!preg_match('/^[\p{L}\p{M}\p{N}-]{1,100}$/u', $slug)) json_error('Slug can contain letters, numbers and hyphens only (max 100)');

    // Remember the previous slug and refuse one that another page used before.
    $old = lp_old_slugs($current);
    if ($current && $current['slug'] !== $slug) $old[] = $current['slug'];
    $old = array_slice(array_values(array_unique(array_filter($old, fn($s) => $s !== $slug))), -20);
    $others = $db->prepare('SELECT slug, settings FROM landing_pages WHERE id <> ?');
    $others->execute([(int) ($current['id'] ?? 0)]);
    foreach ($others->fetchAll() as $other) {
        if (in_array($slug, lp_old_slugs($other), true)) json_error('This slug was used earlier by another page');
    }

    $json = function (string $key) use ($body): string {
        $value = is_array($body[$key] ?? null) ? $body[$key] : [];
        $out   = json_encode($value, JSON_UNESCAPED_UNICODE);
        if (strlen($out) > ($key === 'sections' ? 500000 : 60000)) json_error("{$key} is too large");
        return $out;
    };
    if ($status === 'published' && empty($body['products'])) json_error('Add at least one product before publishing');

    // Settings: clip the share fields, and let the server own old_slugs.
    $settings = is_array($body['settings'] ?? null) ? $body['settings'] : [];
    foreach (['seo_title' => 200, 'seo_description' => 400, 'og_image' => 500] as $k => $max) {
        if (isset($settings[$k])) $settings[$k] = mb_substr(trim((string) $settings[$k]), 0, $max);
    }
    unset($settings['old_slugs']);
    if ($old) $settings['old_slugs'] = $old;
    $settings_json = json_encode($settings, JSON_UNESCAPED_UNICODE);
    if (strlen($settings_json) > 60000) json_error('settings is too large');

    return [$title, $slug, $status, substr((string) ($body['template_key'] ?? ''), 0, 50), $json('sections'), $json('products'), $settings_json];
}

if ($method === 'GET' && $id) {
    json_response(lp_decode(lp_find($db, $id)));
}

if ($method === 'GET') {
    json_response($db->query(
        "SELECT p.id, p.slug, p.title, p.status, p.template_key, p.updated_at,
                COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS revenue
         FROM landing_pages p
         LEFT JOIN orders o ON o.landing_page_id = p.id
              AND o.status NOT IN ('cancelled','fraud','returned','refunded')
         GROUP BY p.id, p.slug, p.title, p.status, p.template_key, p.updated_at
         ORDER BY p.id DESC"
    )->fetchAll());
}

$insert = 'INSERT INTO landing_pages (title, slug, status, template_key, sections, products, settings) VALUES (?, ?, ?, ?, ?, ?, ?)';

if ($method === 'POST' && isset($_GET['duplicate'])) {
    $src  = lp_find($db, (int) $_GET['duplicate']);
    $slug = mb_substr($src['slug'], 0, 85) . '-copy-' . bin2hex(random_bytes(3));
    $copy_settings = json_decode($src['settings'], true) ?: [];
    unset($copy_settings['old_slugs']);   // a copy must not claim the original's old links
    $db->prepare($insert)->execute([mb_substr($src['title'] . ' (copy)', 0, 200), $slug, 'draft', $src['template_key'], $src['sections'], $src['products'], json_encode($copy_settings, JSON_UNESCAPED_UNICODE)]);
    $new = (int) $db->lastInsertId();
    log_audit($user, 'landing.duplicate', 'landing_page', $new, ['from' => (int) $src['id']]);
    json_response(['id' => $new], 201);
}

if ($method === 'POST' || ($method === 'PUT' && $id)) {
    $current = $method === 'PUT' ? lp_find($db, $id) : null;
    $values  = lp_input(json_decode(file_get_contents('php://input'), true), $db, $current);
    try {
        if ($method === 'POST') {
            $db->prepare($insert)->execute($values);
            $id = (int) $db->lastInsertId();
        } else {
            $db->prepare('UPDATE landing_pages SET title=?, slug=?, status=?, template_key=?, sections=?, products=?, settings=? WHERE id=?')
               ->execute([...$values, $id]);
        }
    } catch (\PDOException $e) {
        if ($e->getCode() === '23000') json_error('This slug is already used by another page');
        throw $e;
    }
    log_audit($user, $method === 'POST' ? 'landing.create' : 'landing.update', 'landing_page', $id, ['slug' => $values[1], 'status' => $values[2]]);
    json_response(['id' => $id], $method === 'POST' ? 201 : 200);
}

if ($method === 'DELETE' && $id) {
    $db->prepare('DELETE FROM landing_pages WHERE id = ?')->execute([$id]);
    log_audit($user, 'landing.delete', 'landing_page', $id);
    json_response(['success' => true]);
}

json_error('Method not allowed', 405);
