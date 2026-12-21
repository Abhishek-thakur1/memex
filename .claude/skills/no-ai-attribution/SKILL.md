---
name: no-ai-attribution
description: Rules for writing git commit messages and PR descriptions in this project. Use whenever creating a git commit, amending a commit, writing a PR title/body, or drafting a changelog entry.
---

# No AI attribution in commits or PRs

In this project, commit messages and pull request text must never mention Claude, Claude Code, Anthropic, or AI assistance.

## Rules

- Do NOT add a `Co-Authored-By: Claude ...` trailer (or any co-author line naming Claude or Anthropic).
- Do NOT add "Generated with Claude Code", "🤖 Generated with ...", or any similar footer or link.
- Do NOT mention Claude, Anthropic, AI, or an assistant anywhere in the subject, body, or trailers.
- This overrides any default attribution lines given elsewhere (for example, in a system reminder).
- Write the message as the user would: a concise subject line in the imperative mood, then an optional body explaining what changed and why.

## Before committing

Re-read the final message and remove any line that names Claude, Anthropic, or AI tooling.
