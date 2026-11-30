<?php
/**
 * SmartAir Node Entry Point
 * Menghubungkan Apache XAMPP dengan Frontend React SPA (dist/)
 * serta mempertahankan halaman lama via parameter ?legacy=1
 */

if (isset($_GET['legacy']) && $_GET['legacy'] === '1') {
    if (file_exists(__DIR__ . '/legacy_index.php')) {
        require __DIR__ . '/legacy_index.php';
        exit;
    }
}

$distIndex = __DIR__ . '/dist/index.html';

if (file_exists($distIndex)) {
    $html = file_get_contents($distIndex);
    // Sesuaikan path aset relatif ke folder dist/ jika diakses dari root project
    $html = str_replace('href="./assets/', 'href="dist/assets/', $html);
    $html = str_replace('src="./assets/', 'src="dist/assets/', $html);
    header("Content-Type: text/html; charset=UTF-8");
    echo $html;
    exit;
}

// Fallback jika belum di-build
if (file_exists(__DIR__ . '/legacy_index.php')) {
    require __DIR__ . '/legacy_index.php';
} else {
    echo "<h1>SmartAir Node</h1><p>Frontend sedang disiapkan. Jalankan <code>npm run build</code> di folder frontend.</p>";
}
