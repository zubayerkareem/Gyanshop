<?php
defined('APP_RUNNING') or die('Direct access forbidden');

// Server-side share tags (title, description, Open Graph, Twitter) for the SPA.
// Social crawlers do not run JavaScript, so these must be in the HTML we send.

const SEO_FALLBACK_NAME = 'আমার শপ';

// Fixed pages: path => [title, noindex]. Keep titles in sync with frontend usePageMeta calls.
const SEO_STATIC = [
    '/shop'          => ['সকল পণ্য', false],
    '/blog'          => ['ব্লগ', false],
    '/track-order'    => ['অর্ডার ট্র্যাক করুন', false],
    '/wishlist'      => ['উইশলিস্ট', true],
    '/checkout'      => ['চেকআউট', true],
    '/order-success' => ['অর্ডার সম্পন্ন', true],
    '/admin'         => ['অ্যাডমিন', true],
    '/lp-preview'    => ['প্রিভিউ', true],
];

function seo_base_url(): string {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    $host = strtolower($_SERVER['HTTP_HOST'] ?? '');
    if (!preg_match('/^[a-z0-9.-]+(:\d{1,5})?$/', $host)) {
        return rtrim(defined('SITE_URL') ? SITE_URL : '', '/');
    }
    return ($https ? 'https' : 'http') . '://' . $host;
}

function seo_abs(string $url, string $base): string {
    $url = trim(str_replace('{{BASE_URL}}', $base, $url));
    if ($url === '') return '';
    if (preg_match('#^https?://#i', $url)) return $url;
    if (str_starts_with($url, '//')) return 'https:' . $url;
    return $base . '/' . ltrim($url, '/');
}

function seo_text(?string $html, int $max = 200): string {
    $text = html_entity_decode(strip_tags((string) $html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $text = trim(preg_replace('/\s+/u', ' ', $text));
    return mb_strlen($text) > $max ? rtrim(mb_substr($text, 0, $max - 1)) . '…' : $text;
}

function seo_full_title(string $page, string $site): string {
    return ($page === '' || $page === $site) ? $site : $page . ' | ' . $site;
}

// Builds (once) a 1200x630 JPEG card for a locally stored upload: the whole photo
// fitted over a blurred copy of itself, so nothing is cropped on any platform.
// Returns [url, width, height, mime] or null when the image is remote/unreadable.
function seo_og_card(string $image_url, string $base): ?array {
    $path = (string) parse_url($image_url, PHP_URL_PATH);
    if (!preg_match('#^/uploads/([A-Za-z0-9._-]+)$#', $path, $m)) return null;
    $root = dirname(__DIR__);
    $src  = $root . '/uploads/' . $m[1];
    if (!is_file($src) || !function_exists('imagecreatetruecolor')) return null;

    $key = md5($m[1] . '|' . filemtime($src) . '|v2');
    $dir = $root . '/uploads/og';
    $out = $dir . '/' . $key . '.jpg';
    $url = $base . '/uploads/og/' . $key . '.jpg';
    $card = [$url, 1200, 630, 'image/jpeg'];
    if (is_file($out)) return $card;

    $info = @getimagesize($src);
    if (!$info || $info[0] < 1 || $info[1] < 1 || $info[0] * $info[1] > 25000000) return null;
    [$w, $h, $type] = $info;
    $im = match ($type) {
        IMAGETYPE_JPEG => @imagecreatefromjpeg($src),
        IMAGETYPE_PNG  => @imagecreatefrompng($src),
        IMAGETYPE_WEBP => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($src) : false,
        IMAGETYPE_GIF  => @imagecreatefromgif($src),
        default        => false,
    };
    if (!$im) return null;
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) { imagedestroy($im); return null; }

    $cw = 1200; $ch = 630; $ratio = $cw / $ch;
    $canvas = imagecreatetruecolor($cw, $ch);

    // Cover crop of the source into a small canvas, blur it, scale up = soft background.
    if ($w / $h > $ratio) { $sh = $h; $sw = (int) round($h * $ratio); $sx = (int) (($w - $sw) / 2); $sy = 0; }
    else                  { $sw = $w; $sh = (int) round($w / $ratio); $sx = 0; $sy = (int) (($h - $sh) / 2); }
    $near = abs($w / $h - $ratio) < 0.08;   // already ~1.91:1 -> plain cover, no blur needed
    if ($near) {
        imagecopyresampled($canvas, $im, 0, 0, $sx, $sy, $cw, $ch, $sw, $sh);
    } else {
        $small = imagecreatetruecolor(200, 105);
        imagecopyresampled($small, $im, 0, 0, $sx, $sy, 200, 105, $sw, $sh);
        for ($i = 0; $i < 6; $i++) imagefilter($small, IMG_FILTER_GAUSSIAN_BLUR);
        $big = imagescale($small, $cw, $ch, IMG_BICUBIC);   // smooth upscale, no blocks
        imagedestroy($small);
        if ($big) {
            for ($i = 0; $i < 3; $i++) imagefilter($big, IMG_FILTER_GAUSSIAN_BLUR);
            imagecopy($canvas, $big, 0, 0, 0, 0, $cw, $ch);
            imagedestroy($big);
        }
        imagealphablending($canvas, true);
        imagefilledrectangle($canvas, 0, 0, $cw, $ch, imagecolorallocatealpha($canvas, 255, 255, 255, 70));
        // Foreground: whole image, centred, never upscaled more than 2x.
        $scale = min(($cw - 60) / $w, ($ch - 60) / $h, 2);
        $fw = max(1, (int) round($w * $scale)); $fh = max(1, (int) round($h * $scale));
        imagecopyresampled($canvas, $im, (int) (($cw - $fw) / 2), (int) (($ch - $fh) / 2), 0, 0, $fw, $fh, $w, $h);
    }
    $tmp  = $out . '.' . bin2hex(random_bytes(4)) . '.tmp';
    $done = @imagejpeg($canvas, $tmp, 88) && @rename($tmp, $out);
    if (!$done) @unlink($tmp);
    imagedestroy($im); imagedestroy($canvas);
    return $done ? $card : null;
}

function seo_first_section_image(array $sections): string {
    foreach ($sections as $s) {
        if (empty($s['enabled'])) continue;
        $p = $s['props'] ?? [];
        if (!empty($p['image']) && is_string($p['image'])) return $p['image'];
        if (!empty($p['images'][0]) && is_string($p['images'][0])) return $p['images'][0];
    }
    return '';
}

function seo_first_section_text(array $sections): string {
    foreach ($sections as $s) {
        if (empty($s['enabled'])) continue;
        $p = $s['props'] ?? [];
        foreach (['subheadline', 'description', 'text', 'headline'] as $k) {
            if (!empty($p[$k]) && is_string($p[$k])) return seo_text($p[$k], 200);
        }
    }
    return '';
}

// Works out what the page at $path should say about itself.
function seo_resolve(PDO $db, string $path, string $base): array {
    $path = '/' . trim($path, '/');
    $st   = $db->query("SELECT setting_key, setting_value FROM settings WHERE setting_key IN ('site_name','seo_description','og_image','site_logo_url')");
    $set  = $st->fetchAll(PDO::FETCH_KEY_PAIR);
    $site = trim($set['site_name'] ?? '') ?: SEO_FALLBACK_NAME;

    $default_image = trim($set['og_image'] ?? '') ?: trim($set['site_logo_url'] ?? '');
    if ($default_image === '') {
        $default_image = (string) ($db->query("SELECT image_url FROM sliders WHERE active = 1 AND image_url <> '' ORDER BY sort_order, id LIMIT 1")->fetchColumn() ?: '');
    }
    $meta = [
        'site' => $site, 'title' => $site, 'description' => trim($set['seo_description'] ?? ''),
        'image' => $default_image, 'type' => 'website', 'noindex' => false, 'extra' => [], 'redirect' => '',
    ];

    $segments = array_map('rawurldecode', array_values(array_filter(explode('/', $path), 'strlen')));
    $first    = $segments[0] ?? '';

    if ($path === '/') return $meta;

    if (isset(SEO_STATIC[$path]) || $first === 'admin') {
        [$title, $noindex] = SEO_STATIC[$path] ?? SEO_STATIC['/admin'];
        $meta['title'] = seo_full_title($title, $site);
        $meta['noindex'] = $noindex;
        if ($first === 'admin') $meta['image'] = '';
        return $meta;
    }

    if ($first === 'product' && isset($segments[1]) && ctype_digit($segments[1])) {
        $st = $db->prepare('SELECT name, short_description, description, long_description, image_url, price FROM products WHERE id = ?');
        $st->execute([(int) $segments[1]]);
        if ($row = $st->fetch()) {
            $meta['title'] = seo_full_title($row['name'], $site);
            $meta['description'] = seo_text($row['short_description'] ?: ($row['description'] ?: $row['long_description']), 200) ?: $meta['description'];
            if ($row['image_url']) $meta['image'] = $row['image_url'];
            $meta['type'] = 'product';
            $meta['extra'] = ['product:price:amount' => number_format((float) $row['price'], 2, '.', ''), 'product:price:currency' => 'BDT'];
        }
        return $meta;
    }

    if ($first === 'blog' && isset($segments[1])) {
        $st = $db->prepare('SELECT title, excerpt, content, cover_image FROM blog_posts WHERE slug = ? AND published = 1');
        $st->execute([$segments[1]]);
        if ($row = $st->fetch()) {
            $meta['title'] = seo_full_title($row['title'], $site);
            $meta['description'] = seo_text($row['excerpt'] ?: $row['content'], 200) ?: $meta['description'];
            if ($row['cover_image']) $meta['image'] = $row['cover_image'];
            $meta['type'] = 'article';
        }
        return $meta;
    }

    if ($first === 'page' && isset($segments[1])) {
        $st = $db->prepare('SELECT title, content FROM pages WHERE slug = ?');
        $st->execute([$segments[1]]);
        if ($row = $st->fetch()) {
            $meta['title'] = seo_full_title($row['title'], $site);
            $meta['description'] = seo_text($row['content'], 200) ?: $meta['description'];
        }
        return $meta;
    }

    if ($first === 'lp' && isset($segments[1])) {
        if (($segments[2] ?? '') === 'thank-you') {
            $meta['title'] = seo_full_title('অর্ডার সম্পন্ন হয়েছে', $site);
            $meta['noindex'] = true;
            return $meta;
        }
        $st = $db->prepare("SELECT slug, title, sections, products, settings FROM landing_pages WHERE slug = ? AND status = 'published' LIMIT 1");
        $st->execute([$segments[1]]);
        $row = $st->fetch();
        if (!$row) {
            $old = $db->prepare("SELECT slug, settings FROM landing_pages WHERE status = 'published' AND settings LIKE ?");
            $old->execute(['%"old_slugs"%']);
            foreach ($old->fetchAll() as $cand) {
                $cs = json_decode($cand['settings'], true);
                if (is_array($cs['old_slugs'] ?? null) && in_array($segments[1], $cs['old_slugs'], true)) {
                    $meta['redirect'] = '/lp/' . rawurlencode($cand['slug']);
                    return $meta;
                }
            }
            return $meta;
        }
        $settings = json_decode($row['settings'], true) ?: [];
        $sections = json_decode($row['sections'], true) ?: [];
        $products = json_decode($row['products'], true) ?: [];
        $meta['title'] = trim($settings['seo_title'] ?? '') ?: $row['title'];
        $first_product = null;
        if (!empty($products[0]['product_id'])) {
            $ps = $db->prepare('SELECT short_description, description, image_url FROM products WHERE id = ?');
            $ps->execute([(int) $products[0]['product_id']]);
            $first_product = $ps->fetch() ?: null;
        }
        $meta['description'] = trim($settings['seo_description'] ?? '')
            ?: seo_first_section_text($sections)
            ?: seo_text($first_product['short_description'] ?? ($first_product['description'] ?? ''), 200)
            ?: $meta['description'];
        $meta['image'] = trim($settings['og_image'] ?? '')
            ?: seo_first_section_image($sections)
            ?: ($first_product['image_url'] ?? '')
            ?: $meta['image'];
        return $meta;
    }

    return $meta;
}

function seo_render(string $html, array $meta, string $base, string $path): string {
    $e = fn(string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $title = $meta['title'];
    $url   = $base . ($path === '/' ? '/' : '/' . implode('/', array_map('rawurlencode', array_map('rawurldecode', array_values(array_filter(explode('/', $path), 'strlen'))))));
    $desc  = $meta['description'];

    $tags = [];
    if ($desc !== '') $tags[] = '<meta name="description" content="' . $e($desc) . '">';
    $tags[] = '<link rel="canonical" href="' . $e($url) . '">';
    if ($meta['noindex']) $tags[] = '<meta name="robots" content="noindex, nofollow">';
    $tags[] = '<meta property="og:site_name" content="' . $e($meta['site']) . '">';
    $tags[] = '<meta property="og:locale" content="bn_BD">';
    $tags[] = '<meta property="og:type" content="' . $e($meta['type']) . '">';
    $tags[] = '<meta property="og:title" content="' . $e($title) . '">';
    if ($desc !== '') $tags[] = '<meta property="og:description" content="' . $e($desc) . '">';
    $tags[] = '<meta property="og:url" content="' . $e($url) . '">';
    foreach ($meta['extra'] as $k => $v) $tags[] = '<meta property="' . $e($k) . '" content="' . $e($v) . '">';

    $image = '';
    if ($meta['image'] !== '') {
        $abs  = seo_abs($meta['image'], $base);
        $card = seo_og_card($abs, $base);
        $image = $card ? $card[0] : $abs;
        $tags[] = '<meta property="og:image" content="' . $e($image) . '">';
        if (str_starts_with($image, 'https://')) $tags[] = '<meta property="og:image:secure_url" content="' . $e($image) . '">';
        if ($card) {
            $tags[] = '<meta property="og:image:type" content="' . $card[3] . '">';
            $tags[] = '<meta property="og:image:width" content="' . $card[1] . '">';
            $tags[] = '<meta property="og:image:height" content="' . $card[2] . '">';
        }
        $tags[] = '<meta property="og:image:alt" content="' . $e($title) . '">';
    }
    $tags[] = '<meta name="twitter:card" content="' . ($image !== '' ? 'summary_large_image' : 'summary') . '">';
    $tags[] = '<meta name="twitter:title" content="' . $e($title) . '">';
    if ($desc !== '') $tags[] = '<meta name="twitter:description" content="' . $e($desc) . '">';
    if ($image !== '') $tags[] = '<meta name="twitter:image" content="' . $e($image) . '">';

    $block = "    <title>" . $e($title) . "</title>\n    " . implode("\n    ", $tags) . "\n  ";
    $stripped = preg_replace('#<title>.*?</title>\s*#si', '', $html, 1);
    if ($stripped !== null) $html = $stripped;
    $pos = stripos($html, '</head>');
    return $pos === false ? $html : substr_replace($html, $block, $pos, 0);
}
