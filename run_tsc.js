const { execSync } = require('child_process');
try {
  execSync('cd F:\\nexus_fieldforce\\apps\\web && .\\node_modules\\.bin\\tsc -b', {
    stdio: 'pipe',
  });
  process.exit(0);
} catch (e) {
  const output = e.stdout.toString() + e.stderr.toString();
  const ts2367Count = (output.match(/TS2367/g) || []).length;
  console.log('TS2367 error count:', ts2367Count);
  if (ts2367Count > 0) {
    // Output the TS2367 lines
    const ts2367Lines = output.split('\n').filter((l) => l.includes('TS2367'));
    ts2367Lines.slice(0, 10).forEach((l) => console.log(l));
  }
  process.exit(1);
}
