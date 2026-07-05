# CmdHelp

A compact, configurable terminal UI (TUI) command launcher built with [OpenTUI](https://github.com/anomalyco/opentui) and [Bun](https://bun.sh).

## Features

- **JSON config** — define commands and variables in `cmdhelp.json`
- **Colored output** — per-command color for output display
- **Two modes** — `"exit"` (close TUI, run in terminal) or `"stay"` (show output in TUI)
- **Variable substitution** — `$VarName` references in commands, resolved at startup
- **Built-in variables** — `cwd`, `env`, `exec` types for dynamic values
- **Standalone binary** — compile to a single executable via `bun build --compile`
- **Scrollable compact UI** — rounded borders, scroll indicator, ~16 row height

## Quick Start

```bash
# Install dependencies
bun install

# Run in dev mode (with hot reload)
bun dev

# Run directly
bun start

# Build standalone executable
bun run build
```

## Configuration

Create a `cmdhelp.json` next to the executable or in `~/.config/cmdhelp/`.

```json
{
  "variables": {
    "ThisDir": { "type": "cwd" },
    "GitBranch": { "type": "exec", "cmd": "git branch --show-current 2>/dev/null || echo N/A" }
  },
  "commands": [
    {
      "name": "List Directories",
      "cmd": "ls -aD $ThisDir",
      "color": "cyan",
      "description": "List all files and directories",
      "mode": "stay"
    },
    {
      "name": "Open VSCode",
      "cmd": "code $ThisDir",
      "description": "Open current directory in VSCode",
      "mode": "exit"
    }
  ]
}
```

### Config Fields

| Field | Type | Description |
|-------|------|-------------|
| `variables` | `Record<string, VariableDef>` | Named variables for `$VarName` substitution |
| `commands` | `CommandDef[]` | Ordered list of menu commands |

### Variable Types

| Type | Fields | Description |
|------|--------|-------------|
| `"cwd"` | — | Resolves to `process.cwd()` |
| `"env"` | `key: string` | Resolves to `process.env[key]` |
| `"exec"` | `cmd: string` | Resolves to stdout of a shell command |

### Command Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | `string` | Yes | Display name in the menu |
| `cmd` | `string` | Yes | Shell command string (`$VarName` supported) |
| `color` | `string` | No | ANSI color for output (default: `"white"`) |
| `description` | `string` | No | Hover text shown in status area |
| `mode` | `"exit"` or `"stay"` | Yes | `"exit"` closes TUI; `"stay"` keeps it open |

### Config Resolution Order

1. `./cmdhelp.json` (next to executable)
2. `~/.config/cmdhelp/cmdhelp.json`
3. Built-in defaults (listDirs, vscode, nvim)

## Project Structure

```
cmdhelp-src/
├── src/
│   ├── index.tsx        # Main entry, renderer, App component
│   ├── config.ts        # Config loading, validation, defaults
│   ├── builtins.ts      # Variable resolution, command execution
│   └── types.ts         # Type definitions
├── cmdhelp.json         # Example config
├── build.sh             # Build script for standalone executable
├── scripts/
│   ├── lint.sh          # Run ESLint
│   ├── format.sh        # Run Prettier
│   └── check.sh         # Run all checks (lint + typecheck)
├── .github/
│   └── workflows/
│       └── ci.yml       # CI/CD pipeline
├── eslint.config.js     # ESLint flat config
├── .prettierrc          # Prettier config
└── package.json
```

## License

MIT
