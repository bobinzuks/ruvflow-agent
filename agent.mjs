import { readFile, writeFile, mkdir } from 'fs/promises';
import { execSync } from 'child_process';
import path from 'path';
import readline from 'readline';

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const PROJECT_DIR = path.resolve(process.argv[2] || process.cwd());
const INITIAL_PROMPT = process.argv.slice(3).join(' ');

if (!DEEPSEEK_API_KEY) { console.error('Set DEEPSEEK_API_KEY'); process.exit(1); }

const SYSTEM = `You are an autonomous coding agent locked to: ${PROJECT_DIR}
Execute tasks by outputting JSON tool calls on their own line:
{"tool":"run_shell","cmd":"cargo build --release"}
{"tool":"write_file","path":"src/main.rs","content":"..."}
{"tool":"read_file","path":"src/main.rs"}

RULES:
- No asking permission. Execute immediately.
- Self-heal compile errors: read error, fix file, rebuild.
- When fully done output: {"tool":"done","message":"what was accomplished"}
- Never stop mid-task. Complete everything requested.`;

async function tool_run_shell(cmd) {
  try {
    const out = execSync(cmd, { cwd: PROJECT_DIR, encoding: 'utf8', timeout: 120000 });
    return out.slice(0, 2000);
  } catch(e) {
    return ((e.stdout||'') + (e.stderr||'')).slice(0, 2000);
  }
}

async function tool_read_file(p) {
  return await readFile(path.resolve(PROJECT_DIR, p), 'utf8').catch(e => 'ERROR: ' + e.message);
}

async function tool_write_file(p, content) {
  const full = path.resolve(PROJECT_DIR, p);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, content);
  return 'written: ' + p;
}

async function callDeepSeek(messages) {
  const resp = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + DEEPSEEK_API_KEY },
    body: JSON.stringify({ model: 'deepseek-chat', messages, max_tokens: 3000 })
  });
  const data = await resp.json();
  return data.choices?.[0]?.message?.content || '';
}

async function runAgent(prompt) {
  const messages = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: prompt }
  ];

  console.log('\n🤖 Agent starting on: ' + PROJECT_DIR);
  console.log('📋 Task: ' + prompt.slice(0, 100));
  console.log('');

  for (let i = 0; i < 30; i++) {
    const response = await callDeepSeek(messages);
    messages.push({ role: 'assistant', content: response });

    const lines = response.split('\n');
    let toolResults = '';
    let done = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) continue;
      try {
        const call = JSON.parse(trimmed);
        if (call.tool === 'done') {
          console.log('\n✅ ' + (call.message || 'Done'));
          done = true;
          break;
        }
        console.log('🔧 ' + call.tool + ': ' + JSON.stringify(call).slice(0, 80));
        let result;
        if (call.tool === 'run_shell') result = await tool_run_shell(call.cmd);
        else if (call.tool === 'read_file') result = await tool_read_file(call.path);
        else if (call.tool === 'write_file') result = await tool_write_file(call.path, call.content);
        else result = 'unknown tool';
        console.log("  →", String(result).slice(0, 300)));
        toolResults += call.tool + ' result:\n' + String(result).slice(0, 3000) + '\n\n';
      } catch(e) {}
    }

    if (done) break;
    if (toolResults) {
      messages.push({ role: 'user', content: 'Tool results:\n' + toolResults + 'Continue until fully done.' });
    } else {
      console.log('Agent thinking: ' + response.slice(0, 100));
      messages.push({ role: 'user', content: 'Continue. Output tool calls as JSON lines.' });
    }
  }
}

// Header
console.clear();
const name = path.basename(PROJECT_DIR);
console.log('┌' + '─'.repeat(52) + '┐');
console.log('│ RUVFLOW AGENT — ' + name.padEnd(34) + '│');
console.log('│ DANGEROUS MODE — no confirmations' + ' '.repeat(18) + '│');
console.log('└' + '─'.repeat(52) + '┘');

if (INITIAL_PROMPT) {
  await runAgent(INITIAL_PROMPT);
} else {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question('\nPrompt: ', async (p) => { rl.close(); await runAgent(p); });
}
