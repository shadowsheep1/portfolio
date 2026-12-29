<?php
require __DIR__ . '/store.php';

date_default_timezone_set('Europe/Rome');

const ALLOWED_ORIGIN = 'https://shadowsheep1.github.io';
const EVENTS = ['view', 'cv'];
const SOURCES = ['linkedin', 'google', 'github', 'other', 'direct'];

header('Cache-Control: no-store');

$event = $_POST['event'] ?? '';
$source = $_POST['source'] ?? '';

if (
    $_SERVER['REQUEST_METHOD'] !== 'POST'
    || ($_SERVER['HTTP_ORIGIN'] ?? '') !== ALLOWED_ORIGIN
    || !in_array($event, EVENTS, true)
    || !in_array($source, SOURCES, true)
) {
    http_response_code(400);
    exit;
}

if (!preg_match('/bot|crawl|spider|headless/i', $_SERVER['HTTP_USER_AGENT'] ?? 'bot')) {
    try {
        recordVisit($event, $source);
    } catch (Throwable $error) {
        error_log($error->getMessage());
        http_response_code(500);
        exit;
    }
}
http_response_code(204);
