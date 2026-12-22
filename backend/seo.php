<?php
// Serves the React app shell (index.html) with page-specific title and share tags.
// Apache sends every non-file, non-API URL here (see .htaccess). If anything goes
// wrong the untouched index.html is sent, so the storefront never breaks.
define('APP_RUNNING', true);
ini_set('display_errors', '0');

$shell = __DIR__ . '/index.html';
$html  = @file_get_contents($shell);
if ($html === false) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Not found';
    exit;
}

try {
    if (is_file(__DIR__ . '/config.php')) {
        require_once __DIR__ . '/config.php';
        require_once __DIR__ . '/helpers/db.php';
        require_once __DIR__ . '/helpers/seo.php';

        $path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        $base = seo_base_url();
        $meta = seo_resolve(get_db(), $path, $base);

        if ($meta['redirect'] !== '') {
            header('Location: ' . $base . $meta['redirect'], true, 301);
            exit;
        }
        $html = seo_render($html, $meta, $base, $path);
    }
} catch (Throwable $e) {
    // fall through and serve the plain shell
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
echo $html;
