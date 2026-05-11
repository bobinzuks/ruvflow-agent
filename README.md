# ruvflow-agent

Tile-first autonomous execution agent — Claude Code equivalent on your stack.

## Hooks

- `hooks/pretrain-hook.mjs <repo-path> <language>` — Bootstrap tiles from source repo
- `hooks/autopilot-hook.mjs <project-dir>` — Self-healing build loop  
- `hooks/self-improve.mjs` — Mine gaps.jsonl, fill with tiles

## Usage

```bash
export DEEPSEEK_API_KEY=sk-xxx

# Before converting a new repo
node hooks/pretrain-hook.mjs ./source-python python

# After conversion — fix build until clean
node hooks/autopilot-hook.mjs /path/to/project

# After each project — fill knowledge gaps
node hooks/self-improve.mjs
```

## Flow
Pretrain → Convert → Autopilot build fix → Self-improve → Next project costs less
