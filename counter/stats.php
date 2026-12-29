<?php
require __DIR__ . '/store.php';

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
$password = $config['password'] ?? '';
$submitted = $_POST['password'] ?? '';
$allowed = $password !== '' && is_string($submitted) && hash_equals($password, $submitted);

$visits = $allowed ? readVisits() : [];
krsort($visits);
$totals = ['view' => [], 'cv' => []];
foreach ($visits as $events) {
    foreach ($events as $event => $sources) {
        foreach ($sources as $source => $count) {
            $totals[$event][$source] = ($totals[$event][$source] ?? 0) + $count;
        }
    }
}
$sources = array_keys($totals['view'] + $totals['cv']);
?>
<!doctype html>
<html lang="it">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visite del portfolio</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 1rem/1.5 system-ui, sans-serif; max-width: 40rem; margin: 2rem auto; padding: 0 1rem; }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: 0.4rem; border-bottom: 1px solid #8886; }
</style>
<h1>Visite del portfolio</h1>
<?php if (!$allowed): ?>
<?php if ($password === ''): ?><p>Manca la password in config.php.</p><?php endif ?>
<?php if ($submitted !== ''): ?><p>Password errata.</p><?php endif ?>
<form method="post">
  <label>Password <input type="password" name="password" autocomplete="current-password" required autofocus></label>
  <button>Apri</button>
</form>
<?php else: ?>
<h2>Per provenienza</h2>
<table>
  <tr><th>Provenienza<th>Visite<th>Clic sul CV
<?php foreach ($sources as $source): ?>
  <tr><td><?= htmlspecialchars($source) ?><td><?= $totals['view'][$source] ?? 0 ?><td><?= $totals['cv'][$source] ?? 0 ?>

<?php endforeach ?>
  <tr><th>Totale<th><?= array_sum($totals['view']) ?><th><?= array_sum($totals['cv']) ?>

</table>
<h2>Per giorno</h2>
<table>
  <tr><th>Giorno<th>Visite<th>Clic sul CV
<?php foreach ($visits as $day => $events): ?>
  <tr><td><?= htmlspecialchars($day) ?><td><?= array_sum($events['view'] ?? []) ?><td><?= array_sum($events['cv'] ?? []) ?>

<?php endforeach ?>
</table>
<?php endif ?>
</html>
