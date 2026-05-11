# Next Session: tldr-rust

## What it is
Single Python file CLI → Rust binary
Source: /run/media/bobinzuks/.../projects/tldr-rust/source-python/tldr.py

## Existing Rust implementations to learn from
- tealdeer (crates.io) — most popular Rust tldr client
- Search GitHub: "tldr rust client reqwest"

## Conversion strategy
1. pretrain-hook on tldr.py (done — 2 tiles)
2. GitHub search tealdeer for architecture patterns
3. one-shot-convert — single file not rules system
4. autopilot-hook for build fix
5. self-improve after

## One prompt to run
node ../ruvflow-agent/hooks/pretrain-hook.mjs ./source-python python
DEEPSEEK_API_KEY=sk-xxx node one-shot-tldr.mjs
node ../ruvflow-agent/hooks/autopilot-hook.mjs .
node ../ruvflow-agent/hooks/self-improve.mjs

## Key features to implement
- tldr <command> — fetch and display page
- --update — refresh cache
- --list — list all pages
- colored output (colored crate)
- cache at ~/.cache/tldr
