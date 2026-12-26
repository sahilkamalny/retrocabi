import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const key = process.env.RA_API_KEY;
if (!key || key.length < 8) {
  console.log('SCAN_SKIPPED: RA_API_KEY not set in runtime environment');
  process.exit(2);
}

let hits = 0;

function scanFile(path) {
  try {
    const buf = readFileSync(path);
    if (buf.includes(key)) {
      hits += 1;
    }
  } catch {
    // ignore unreadable files
  }
}

function walk(dir) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full);
    } else if (st.isFile() && st.size < 25 * 1024 * 1024) {
      scanFile(full);
    }
  }
}

// 1. Client bundle
walk('.next/static');

// 2. Logs & test reports
for (const dir of ['logs', 'playwright-report', 'test-results', 'lighthouse-reports']) {
  walk(dir);
}

// 3. Full git history (never prints matching lines or the secret)
try {
  const gitLog = execFileSync('git', ['log', '-p', '--all'], {
    maxBuffer: 100 * 1024 * 1024,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (gitLog.includes(key)) {
    hits += 1;
  }
} catch {
  // empty repo or no commits yet
}

// 4. Tracked working-tree files
try {
  const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
  for (const f of tracked) {
    if (f.startsWith('.env') && f !== '.env.example') continue;
    scanFile(f);
  }
} catch {
  // ignore
}

if (hits > 0) {
  console.log('SECRET_SCAN: FAIL');
  process.exit(1);
}
console.log('SECRET_SCAN: PASS');
