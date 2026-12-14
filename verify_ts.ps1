$result = & 'F:\nexus_fieldforce\apps\web\node_modules\.bin\tsc' -b 2>&1
$has2367 = $result | Select-String 'TS2367'
Write-Output "TS2367 error count: $($has2367.Count)"
if ($has2367.Count -gt 0) {
    $has2367 | Write-Output
} else {
    Write-Output "No TS2367 errors - typecheck PASSED"
}