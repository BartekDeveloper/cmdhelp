---
name: cmdhelp-config
description: Guide for adding, editing, and removing commands and variables in cmdhelp.jsonc config files.
---

# CmdHelp Config Skill

How to work with `cmdhelp.jsonc` / `cmdhelp.json` configuration files.

## Config File Location

Resolution order (first found wins):
1. `./cmdhelp.jsonc` (preferred — allows comments)
2. `./cmdhelp.json`
3. `~/.config/cmdhelp/cmdhelp.jsonc`
4. `~/.config/cmdhelp/cmdhelp.json`
5. Built-in defaults (if none found)

Always prefer `.jsonc` over `.json` — it allows `//` and `/* */` comments.

## Schema

The config is validated against `cmdhelp.schema.json` (at project root). Add `"$schema": "./cmdhelp.schema.json"` to get editor autocompletion.

## Adding a Command

Add to the `commands` array:

```jsonc
{
  "name": "Run Tests",           // Display name in menu (required)
  "cmd": "bun test $ThisDir",    // Shell command, $VarName substituted (required)
  "color": "green",              // ANSI color for output (optional)
  "description": "Run all tests",// Hover text in status area (optional)
  "mode": "stay",                // "exit" closes TUI, "stay" keeps it open (required)
  "shortcut": "t"               // Single-key shortcut (optional, must be unique)
}
```

## Shortcuts

Each command can have an optional single-key shortcut (e.g. `"l"`, `"v"`, `"n"`).

- Must be a single alphanumeric character: `a-z`, `A-Z`, `0-9`
- Must be unique across all commands
- `q` is **reserved** for Ctrl+Q (global quit) — cannot be assigned
- Duplicates: first non-empty shortcut wins, others get a console warning and their shortcut is dropped
- Displayed in menu as `[l] List Directories`

## Adding a Variable

Add to the `variables` object:

```jsonc
{
  "variables": {
    // CWD — resolves to process.cwd()
    "ThisDir": { "type": "cwd" },

    // Environment variable
    "User": { "type": "env", "key": "USER" },

    // Shell command output (10s timeout)
    "GitBranch": { "type": "exec", "cmd": "git branch --show-current 2>/dev/null || echo N/A" }
  }
}
```

## Variable Types

| Type | Fields | Example |
|------|--------|---------|
| `cwd` | _(none)_ | `{ "type": "cwd" }` |
| `env` | `key: string` | `{ "type": "env", "key": "HOME" }` |
| `exec` | `cmd: string` | `{ "type": "exec", "cmd": "whoami" }` |

## Command Mode

- `"exit"` — Destroys TUI, runs command in terminal. Use for commands that need user interaction (editors, interactive tools).
- `"stay"` — Runs command, shows output above footer in TUI. Use for commands with informative output (ls, cat, git status).

## Color Options

Valid values: `black`, `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`, `white`, `gray`, `brightRed`, `brightGreen`, `brightYellow`, `brightBlue`, `brightMagenta`, `brightCyan`.

## Example Config

```jsonc
{
  "$schema": "./cmdhelp.schema.json",
  "variables": {
    "ThisDir": { "type": "cwd" }
  },
  "commands": [
    {
      "name": "List Files",
      "cmd": "ls -la $ThisDir",
      "color": "cyan",
      "mode": "stay",
      "shortcut": "l"
    },
    {
      "name": "Open Editor",
      "cmd": "nvim $ThisDir",
      "mode": "exit",
      "shortcut": "e"
    }
  ]
}
```

## Common Mistakes

- Using `$VarName` without defining the variable first
- Forgetting `"mode"` — it's required
- Using `"exit"` mode for commands that produce useful output (it goes to terminal, not TUI)
- Not escaping special characters in shell commands — use single quotes inside the cmd string
- Assigning `q` as a shortcut — it's reserved for Ctrl+Q
- Duplicate shortcuts — only the first non-empty one is kept, others get a warning
