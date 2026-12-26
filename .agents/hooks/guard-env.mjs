import { readFileSync } from 'node:fs';

try {
  const raw = readFileSync(0, 'utf8');
  if (!raw.trim()) {
    process.stdout.write(JSON.stringify({ decision: 'allow' }));
    process.exit(0);
  }
  const payload = JSON.parse(raw);
  const name = payload?.toolCall?.name ?? '';
  const args = payload?.toolCall?.args ?? {};

  if (name === 'read_file') {
    const target = String(args.Path ?? '');
    if (/(^|[\\/])\.env(?!\.example(\b|$))/.test(target)) {
      process.stdout.write(
        JSON.stringify({
          decision: 'deny',
          reason: 'Blocked by workspace guard: never open .env* secret files (only .env.example is readable).',
        }),
      );
      process.exit(0);
    }
  }

  if (name === 'run_command') {
    const cmd = String(args.CommandLine ?? '');
    const touchesSecretEnv = /\.env(?!\.example)\b/.test(cmd);
    const usesSafeNodeEnvFile = /^\s*(node\s+--env-file=|[A-Za-z_]+=\S*\s+node\s+--env-file=)/.test(cmd) ||
      /\bnode\s+--env-file=\.env\.local\b/.test(cmd);
    const dumpsFile = /\b(cat|head|tail|less|more|bat|sed|awk|grep|rg|cut|strings|xxd|hexdump|cp|mv|tee|source)\b/.test(cmd) ||
      /\bprintenv\b/.test(cmd) ||
      /\becho\s+.*\$(\{?RA_API_KEY|\{?SESSION_SECRET|\{?DATABASE_URL|\{?REDIS_URL)/.test(cmd);
    const inspectsViaNodeFs = /\b(readFileSync|readFile|createReadStream)\b/.test(cmd) && touchesSecretEnv;

    if ((touchesSecretEnv && (dumpsFile || inspectsViaNodeFs)) || (!usesSafeNodeEnvFile && /\b(cat|head|tail|grep|source)\s+[^\n]*\.env\.local\b/.test(cmd))) {
      process.stdout.write(
        JSON.stringify({
          decision: 'deny',
          reason: 'Blocked by workspace guard: never print, copy, or read .env* files via shell commands. Use node --env-file=.env.local at runtime only.',
        }),
      );
      process.exit(0);
    }
  }

  process.stdout.write(JSON.stringify({ decision: 'allow' }));
} catch {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
}
