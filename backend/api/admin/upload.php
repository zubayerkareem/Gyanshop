<?php
defined('APP_RUNNING') or die('Direct access forbidden');

require_auth();

// Browsers have to downscale huge camera/export-sized originals into small
// card/thumbnail/banner slots at render time, which looks visibly softer than
// a properly pre-resized image — cap the longest side once here instead so
// every context on the site gets a crisp, reasonably-sized file.
function resize_uploaded_image(string $path, string $mime, int $max_dim = 2000): void
{
    $info = @getimagesize($path);
    if (!$info) return;
    [$width, $height] = $info;
    if (!$width || !$height || max($width, $height) <= $max_dim) return;

    $src = match ($mime) {
        'image/jpeg' => @imagecreatefromjpeg($path),
        'image/png'  => @imagecreatefrompng($path),
        'image/webp' => @imagecreatefromwebp($path),
        default      => null,
    };
    if (!$src) return;

    $ratio      = $max_dim / max($width, $height);
    $new_width  = max(1, (int) round($width  * $ratio));
    $new_height = max(1, (int) round($height * $ratio));

    $dst = imagecreatetruecolor($new_width, $new_height);
    if ($mime === 'image/png' || $mime === 'image/webp') {
        imagealphablending($dst, false);
        imagesavealpha($dst, true);
    }
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $new_width, $new_height, $width, $height);

    match ($mime) {
        'image/jpeg' => imagejpeg($dst, $path, 92),
        'image/png'  => imagepng($dst, $path, 6),
        'image/webp' => imagewebp($dst, $path, 92),
        default      => null,
    };

    imagedestroy($src);
    imagedestroy($dst);
}

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'POST') {
    json_error('Method not allowed', 405);
}

if (empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    json_error('No file uploaded or upload error');
}

$file     = $_FILES['image'];
$max_size = 5 * 1024 * 1024; // 5 MB

if ($file['size'] > $max_size) {
    json_error('File too large. Maximum size is 5 MB.');
}

// Never trust $_FILES[...]['type'] or the original filename's extension — both
// are supplied by the client and trivially spoofed (e.g. a .php file uploaded
// with a faked "image/jpeg" content-type). Detect the real type by reading the
// file's actual content, and derive both the MIME and saved extension from
// that, so a non-image can never be saved with an executable extension.
$allowed_mimes = [
    IMAGETYPE_JPEG => ['ext' => 'jpg',  'mime' => 'image/jpeg'],
    IMAGETYPE_PNG  => ['ext' => 'png',  'mime' => 'image/png'],
    IMAGETYPE_WEBP => ['ext' => 'webp', 'mime' => 'image/webp'],
    IMAGETYPE_GIF  => ['ext' => 'gif',  'mime' => 'image/gif'],
];

$image_info = @getimagesize($file['tmp_name']);
if ($image_info === false || !isset($allowed_mimes[$image_info[2]])) {
    json_error('Invalid file type. Allowed: JPEG, PNG, WebP, GIF.');
}

$detected = $allowed_mimes[$image_info[2]];
$mime     = $detected['mime'];
$ext      = $detected['ext'];

$filename    = uniqid('img_', true) . '.' . $ext;
$upload_dir  = __DIR__ . '/../../uploads/';

if (!is_dir($upload_dir)) {
    mkdir($upload_dir, 0755, true);
}

if (!move_uploaded_file($file['tmp_name'], $upload_dir . $filename)) {
    json_error('Failed to save file.', 500);
}

resize_uploaded_image($upload_dir . $filename, $mime);

// Single-domain installs (set by the installer) store domain-independent links,
// so images keep working across http/https and www/non-www changes.
if (defined('RELATIVE_UPLOAD_URLS') && RELATIVE_UPLOAD_URLS) {
    json_response(['url' => '/uploads/' . $filename]);
}

$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$base_url  = $protocol . '://' . $_SERVER['HTTP_HOST'];

// Derive the mount prefix from where index.php actually sits relative to the
// domain root (every request is internally rewritten through it, so this
// reflects the real deployment layout) rather than hardcoding one — e.g. '/api'
// when the backend lives in a subfolder alongside the frontend, '' when it's
// deployed at its own domain root (local dev, or a dedicated api.* subdomain).
$mount  = dirname($_SERVER['SCRIPT_NAME']);
$prefix = in_array($mount, ['/', '.', '\\'], true) ? '' : $mount;

json_response(['url' => $base_url . $prefix . '/uploads/' . $filename]);
