$result = & 'F:\nexus_fieldforce\apps\web\node_modules\.bin\tsc' -b 2>&1
$ts2367Errors = $result | Select-String 'TS2367'
Write-Output "TS2367 error count: $($ts2367Errors.Count)"
if ($ts2367Errors.Count -gt 0) {
    $ts2367Errors | Write-Output
}