<?php
// Retries Meta CAPI events that are still 'pending' in capi_outbox.
// Run from cPanel → Cron Jobs every 5-10 minutes, e.g.:
//   */10 * * * * /usr/local/bin/php /home/CPANELUSER/public_html/cron/capi-retry.php
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

define('APP_RUNNING', true);
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../helpers/cors.php';
require_once __DIR__ . '/../helpers/db.php';
require_once __DIR__ . '/../helpers/meta_capi.php';

echo 'Retried ' . capi_retry_pending() . " event(s)\n";
