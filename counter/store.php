<?php
// The leading exit keeps the data unreadable if data.php is requested directly.
const DATA_FILE = __DIR__ . '/data.php';
const DATA_GUARD = "<?php exit; ?>\n";

function parseVisits(string $content): array
{
    if ($content === '') {
        return [];
    }
    $visits = json_decode(substr($content, strlen(DATA_GUARD)), true);
    if (!is_array($visits)) {
        throw new RuntimeException('Unreadable data file');
    }
    return $visits;
}

function readVisits(): array
{
    if (!is_file(DATA_FILE)) {
        return [];
    }
    $file = fopen(DATA_FILE, 'r');
    flock($file, LOCK_SH);
    $content = stream_get_contents($file);
    fclose($file);
    return parseVisits($content);
}

function recordVisit(string $event, string $source): void
{
    $file = fopen(DATA_FILE, 'c+');
    if (!$file || !flock($file, LOCK_EX)) {
        throw new RuntimeException('Cannot open data file');
    }
    $visits = parseVisits(stream_get_contents($file));
    $day = date('Y-m-d');
    $visits[$day][$event][$source] = ($visits[$day][$event][$source] ?? 0) + 1;
    rewind($file);
    ftruncate($file, 0);
    fwrite($file, DATA_GUARD . json_encode($visits));
    fclose($file);
}
