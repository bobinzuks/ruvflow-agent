import { readFile, appendFile } from 'fs/promises';

const GAPS = '/run/media/bobinzuks/82ae4087-99fd-4170-b394-3f47ac90dca1/projects/old-ruflo-personal/data/gaps.jsonl';
const TILES = '/run/media/bobinzuks/82ae4087-99fd-4170-b394-3f47ac90dca1/projects/projects/tile-new/data/learned.jsonl';
const KEY = process.env.DEEPSEEK_API_KEY;

async function ask(q) {
  const r = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer '+KEY },
    body: JSON.stringify({ model: 'deepseek-chat', messages: [{ role: 'user', content: q }], max_tokens: 200 })
  });
  return (await r.json()).choices?.[0]?.message?.content || '';
}

const content = await readFile(GAPS, 'utf8').catch(() => '');
const gaps = content.trim().split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; }}).filter(Boolean);

const counts = {};
for (const g of gaps) {
  const k = g.query.slice(0, 60);
  counts[k] = (counts[k]||0)+1;
}

const top = Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,10);
console.log('Filling ' + top.length + ' gaps...');

let filled = 0;
for (const [q] of top) {
  const ans = await ask('Answer in one sentence under 80 chars: ' + q);
  if (ans) {
    await appendFile(TILES, JSON.stringify({ subject: q, predicate: 'gap-fill', object: ans, source: 'self-improve', confidence: 0.80, timestamp: new Date().toISOString(), truthGrind: { score: 0.80 } })+'\n');
    console.log('Filled: ' + q.slice(0,50));
    filled++;
  }
  await new Promise(r=>setTimeout(r,300));
}
console.log('Done: ' + filled + ' gaps filled');
