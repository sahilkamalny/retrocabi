import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const allowMissingKey = process.argv.includes('--allow-missing-key');
const key = process.env.RA_API_KEY;
const hasKey = Boolean(key && key.length >= 8);

if (!hasKey && !allowMissingKey) {
  console.log('SCAN_SKIPPED: RA_API_KEY not set in runtime environment');
  process.exit(2);
}

const SECRET_PATTERNS = [
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{36}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /[?&]y=[A-Za-z0-9]{24,}\b/,
];

let hits = 0;

function checkContent(text) {
  if (hasKey && text.includes(key)) {
    hits += 1;
    return;
  }
  for (const re of SECRET_PATTERNS) {
    if (re.test(text)) {
      hits += 1;
      return;
    }
  }
}

function scanFile(path) {
  try {
    const buf = readFileSync(path);
    if (hasKey && buf.includes(key)) {
      hits += 1;
      return;
    }
    const text = buf.toString('utf8');
    for (const re of SECRET_PATTERNS) {
      if (re.test(text)) {
        hits += 1;
        return;
      }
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
  checkContent(gitLog);
} catch {
  // empty repo or no commits yet
}

// 4. Tracked working-tree files & accidental .env commits
try {
  const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
  for (const f of tracked) {
    if (f.startsWith('.env') && f !== '.env.example') {
      hits += 1;
      continue;
    }
    scanFile(f);
  }
} catch {
  // ignore
}

if (hits > 0) {
  console.log('SECRET_SCAN: FAIL');
  process.exit(1);
}
console.log(hasKey ? 'SECRET_SCAN: PASS' : 'SECRET_SCAN: PASS (patterns; RA_API_KEY unset)');
