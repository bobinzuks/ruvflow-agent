import { readdir, readFile, appendFile, mkdir } from 'fs/promises';
import path from 'path';

const TILES_PATH = '/run/media/bobinzuks/82ae4087-99fd-4170-b394-3f47ac90dca1/projects/projects/tile-new/data/learned.jsonl';
const REPO_PATH = path.resolve(process.argv[2] || './source-python');
const LANGUAGE = process.argv[3] || 'python';

async function walk(dir, ext) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = [];
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...await walk(full, ext));
    else if (e.name.endsWith(ext)) files.push(full);
  }
  return files;
}

const ext = LANGUAGE === 'python' ? '.py' : '.js';
const files = await walk(REPO_PATH, ext);
let count = 0;

for (const f of files) {
  const source = await readFile(f, 'utf8').catch(() => '');
  if (!source || source.length < 20) continue;
  const name = path.basename(f, ext);
  if (['__init__', 'test', 'setup', 'conf'].includes(name)) continue;
  const strings = (source.match(/'([^']{4,40})'/g) || []).map(s => s.replace(/'/g,'')).slice(0,3).join(' ');
  const tile = {
    subject: 'convert ' + LANGUAGE + ' ' + name + ' to rust',
    predicate: 'pretrain-' + LANGUAGE + '-to-rust',
    object: source.slice(0, 600),
    source: 'pretrain',
    confidence: 0.80,
    timestamp: new Date().toISOString(),
    truthGrind: { score: 0.80 }
  };
  await appendFile(TILES_PATH, JSON.stringify(tile) + '\n');
  count++;
}
console.log('Pretrained ' + count + ' tiles from ' + REPO_PATH);
