<?php
defined('APP_RUNNING') or die('Direct access forbidden');

require_auth();

$db     = get_db();
$method = strtoupper($_SERVER['REQUEST_METHOD']);

if ($method !== 'GET') json_error('Method not allowed', 405);

$stmt = $db->query("
    SELECT
        customer_phone,
        MAX(customer_name)                     AS customer_name,
        MAX(COALESCE(customer_email, ''))       AS customer_email,
        MAX(address)                            AS address,
        COUNT(*)                               AS order_count,
        SUM(total)                             AS total_spent,
        MAX(created_at)                        AS last_order_at,
        MIN(created_at)                        AS first_order_at
    FROM orders
    GROUP BY customer_phone
    ORDER BY last_order_at DESC
");

json_response($stmt->fetchAll());
