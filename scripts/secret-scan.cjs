#!/usr/bin/env node
/**
 * Pre-commit secret guard (fallback when gitleaks is not installed).
 * - Blocks committing .env files (except .env.example)
 * - Scans staged file contents for obvious secret patterns
 * Exits non-zero to block the commit.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function run(cmd) {
  return execSync(cmd, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
}

function getStagedFiles() {
  const out = run('git diff --cached --name-only --diff-filter=ACMR');
  if (!out) return [];
  return out.split(/\r?\n/).filter(Boolean);
}

function isEnvFile(file) {
  const base = path.basename(file);
  return /^\.env(\..+)?$/i.test(base) && !/\.env\.example$/i.test(base);
}

const SECRET_PATTERNS = [
  { name: 'Private key block', re: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'Mongo URI with credentials', re: /mongodb(\+srv)?:\/\/[^:\s]+:[^@\s]+@/i },
  { name: 'JWT-like token', re: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { name: 'Generic API key assignment', re: /\b(AWS_SECRET_ACCESS_KEY|GOOGLE_API_KEY|API_KEY|SECRET_KEY|PRIVATE_KEY)\s*[:=]\s*['\"][^'\"]{8,}['\"]/i },
  { name: 'Password assignment', re: /\b(password|passwd|pwd)\s*[:=]\s*['\"][^'\"]{4,}['\"]/i },
];

function isProbablyBinary(buf) {
  // crude: presence of NUL byte
  return buf.includes(0);
}

function main() {
  let files;
  try {
    files = getStagedFiles();
  } catch (e) {
    console.error('[secret-scan] Could not read staged files. Blocking commit.');
    process.exit(1);
  }

  const offenders = [];
  const envFiles = files.filter(isEnvFile);
  if (envFiles.length > 0) {
    console.error('\n[secret-scan] BLOCKED: Attempting to commit env file(s):');
    for (const f of envFiles) console.error(`  - ${f}`);
    console.error('Only .env.example files may be committed. Remove these from staging.');
    process.exit(1);
  }

  for (const file of files) {
    let buf;
    try {
      buf = fs.readFileSync(file);
    } catch {
      continue; // deleted or unreadable
    }
    if (isProbablyBinary(buf)) continue;
    const content = buf.toString('utf8');
    for (const { name, re } of SECRET_PATTERNS) {
      if (re.test(content)) {
        // allow placeholders in .env.example
        if (/\.env\.example$/i.test(file)) continue;
        offenders.push({ file, name });
      }
    }
  }

  if (offenders.length > 0) {
    console.error('\n[secret-scan] BLOCKED: Potential secret(s) detected in staged files:');
    for (const o of offenders) console.error(`  - ${o.file}: ${o.name}`);
    console.error('Remove secrets before committing. Use .env files (gitignored) for real values.');
    process.exit(1);
  }

  console.log('[secret-scan] OK — no staged env files or obvious secrets detected.');
}

main();
