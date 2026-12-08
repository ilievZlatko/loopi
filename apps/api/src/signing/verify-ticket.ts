import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import { checkFrame } from './ticket-qr';

/**
 * Checks a ticket QR frame the way an inspector's tool would, offline
 * (docs/ticket-qr.md). For development only.
 *
 *   pnpm verify-ticket 'LP1:…'            check a frame (or pipe it in)
 *   pnpm verify-ticket --keys <url|file>  where the public keys come from
 *
 * Keys are fetched from the API when it can be reached and kept in
 * data/ticket-keys.json, so later checks work without a connection.
 */

const defaultKeysUrl = `http://${process.env.LOOPI_HTTP_ADDR ?? '127.0.0.1:8080'}/v1/ticket-keys`;
const cacheFile = resolve(__dirname, '../../../../data/ticket-keys.json');

interface KeyList {
  keys: { key_id: string; public_key: string }[];
}

async function loadKeys(source: string): Promise<{ list: KeyList; from: string }> {
  if (!/^https?:/.test(source)) {
    return { list: JSON.parse(readFileSync(source, 'utf8')) as KeyList, from: source };
  }
  try {
    const res = await fetch(source, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list = (await res.json()) as KeyList;
    mkdirSync(dirname(cacheFile), { recursive: true });
    writeFileSync(cacheFile, JSON.stringify(list, null, 2));
    return { list, from: source };
  } catch (error) {
    try {
      const list = JSON.parse(readFileSync(cacheFile, 'utf8')) as KeyList;
      return { list, from: `${cacheFile} (offline: ${(error as Error).message})` };
    } catch {
      throw new Error(`Can't reach ${source} and no keys are cached yet.`);
    }
  }
}

async function readStdin(): Promise<string> {
  let text = '';
  for await (const chunk of process.stdin) text += String(chunk);
  return text;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const keysAt = args.indexOf('--keys');
  const source = keysAt >= 0 ? args.splice(keysAt, 2)[1] : defaultKeysUrl;
  if (!source) throw new Error('--keys needs a URL or a file');
  const frame = (args[0] ?? (process.stdin.isTTY ? '' : await readStdin())).trim();
  if (!frame) {
    console.error("Usage: pnpm verify-ticket 'LP1:…' [--keys <url|file>]");
    return 2;
  }
  const { list, from } = await loadKeys(source);
  const keys = new Map(list.keys.map((k) => [k.key_id, Buffer.from(k.public_key, 'base64url')]));
  const now = Math.floor(Date.now() / 1000);
  const result = checkFrame(frame, keys, now);
  const c = result.credential;
  console.log(`Keys:     ${list.keys.length} from ${from}`);
  if (c) {
    const time = (s: number) => new Date(s * 1000).toISOString();
    console.log(`Ticket:   ${c.productCode}, ${c.ticketIds.length} rider(s)`);
    console.log(`Valid:    ${time(c.validFrom)} – ${time(c.validUntil)}`);
    console.log(`Key:      ${c.keyId}`);
  }
  if (result.ok) {
    console.log(`Frame:    ${now - result.frameTime} s old`);
    console.log(`Code:     ${result.shortCode}`);
    console.log('Result:   ACCEPTED');
    return 0;
  }
  console.log(`Result:   REJECTED (${result.reason})`);
  return 1;
}

main().then(
  (code) => process.exit(code),
  (error: Error) => {
    console.error(error.message);
    process.exit(2);
  },
);
