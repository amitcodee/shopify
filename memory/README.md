# Claude memory (shared across machines)

Claude Code's auto-memory for this project. `CLAUDE.md` imports `MEMORY.md`, so any machine
that clones the repo sees it.

To make Claude also _write_ new memories here on a new machine (Windows), link Claude's
default memory folder to this one once. Open `~/.claude/projects/` after starting Claude in
the repo once, find the folder named after the repo path (e.g. `C--Users-you-shopify`), then:

```
rmdir /s /q "%USERPROFILE%\.claude\projects\<that-folder>\memory"
mklink /J "%USERPROFILE%\.claude\projects\<that-folder>\memory" "<repo path>\memory"
```

Pull before you start and push when you finish, so both machines stay in sync.
