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

// Validates the editable fields and returns them ready for the database.
function lp_input(mixed $body): array {
    if (!is_array($body)) json_error('Invalid JSON body');
    $title  = trim($body['title'] ?? '');
    $slug   = trim($body['slug'] ?? '');
    $status = ($body['status'] ?? 'draft') === 'published' ? 'published' : 'draft';
    if ($title === '') json_error('Title is required');
    if (!preg_match('/^[a-z0-9-]{1,100}$/', $slug)) json_error('Slug must be lowercase letters, numbers and hyphens only');

    $json = function (string $key) use ($body): string {
        $value = is_array($body[$key] ?? null) ? $body[$key] : [];
        $out   = json_encode($value, JSON_UNESCAPED_UNICODE);
        if (strlen($out) > ($key === 'sections' ? 500000 : 60000)) json_error("{$key} is too large");
        return $out;
    };
    if ($status === 'published' && empty($body['products'])) json_error('Add at least one product before publishing');

    return [$title, $slug, $status, substr((string) ($body['template_key'] ?? ''), 0, 50), $json('sections'), $json('products'), $json('settings')];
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
    $slug = substr($src['slug'], 0, 85) . '-copy-' . bin2hex(random_bytes(3));
    $db->prepare($insert)->execute([mb_substr($src['title'] . ' (copy)', 0, 200), $slug, 'draft', $src['template_key'], $src['sections'], $src['products'], $src['settings']]);
    $new = (int) $db->lastInsertId();
    log_audit($user, 'landing.duplicate', 'landing_page', $new, ['from' => (int) $src['id']]);
    json_response(['id' => $new], 201);
}

if ($method === 'POST' || ($method === 'PUT' && $id)) {
    $values = lp_input(json_decode(file_get_contents('php://input'), true));
    if ($method === 'PUT') lp_find($db, $id);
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
