<?php
defined('APP_RUNNING') or die('Direct access forbidden');

if (strtoupper($_SERVER['REQUEST_METHOD']) !== 'POST') {
    json_error('Method not allowed', 405);
}

$body = json_decode(file_get_contents('php://input'), true);

if (empty($body['username']) || empty($body['password'])) {
    json_error('Username and password are required');
}

$db = get_db();

// Login lockout: block after too many recent failures for this username,
// independent of whether the credentials about to be checked would be
// correct — 5 failures inside a 15-minute rolling window locks it out.
const LOGIN_ATTEMPT_LIMIT  = 5;
const LOGIN_ATTEMPT_WINDOW = 15 * 60; // seconds

$db->prepare('DELETE FROM login_attempts WHERE attempted_at < ?')
   ->execute([date('Y-m-d H:i:s', time() - LOGIN_ATTEMPT_WINDOW)]);

$stmt = $db->prepare('SELECT COUNT(*) FROM login_attempts WHERE username = ?');
$stmt->execute([$body['username']]);
if ((int) $stmt->fetchColumn() >= LOGIN_ATTEMPT_LIMIT) {
    json_error('অনেকবার ভুল চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।', 429);
}

$stmt = $db->prepare('SELECT id, password_hash, role, active FROM admins WHERE username = ? LIMIT 1');
$stmt->execute([$body['username']]);
$admin = $stmt->fetch();

// Always run password_verify even on miss to prevent timing attacks
$hash   = $admin['password_hash'] ?? '$2y$12$invalidhashpadding000000000000000000000000000000000000';
$valid  = password_verify($body['password'], $hash);

if (!$admin || !$valid) {
    $db->prepare('INSERT INTO login_attempts (username, attempted_at) VALUES (?, NOW())')
       ->execute([$body['username']]);
    json_error('Invalid credentials', 401);
}

// Only told to someone who knows the password.
if (!(int) $admin['active']) {
    json_error('This account has been deactivated', 403);
}

// Successful login clears this username's recent failures so a correct
// password isn't later blocked by attempts that happened before it.
$db->prepare('DELETE FROM login_attempts WHERE username = ?')->execute([$body['username']]);

$token      = create_session((int) $admin['id']);
$expires_at = date('Y-m-d\TH:i:s\Z', time() + SESSION_TTL);

json_response([
    'token'      => $token,
    'expires_at' => $expires_at,
    'role'       => $admin['role'],
]);
