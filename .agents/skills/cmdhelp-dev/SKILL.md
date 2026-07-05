---
name: cmdhelp-dev
description: Development guide for CmdHelp — building, testing, adding features, code patterns.
---

# CmdHelp Dev Skill

How to develop, build, and extend CmdHelp.

## Quick Reference

```bash
bun dev              # Dev mode (hot reload)
bun start            # Run directly
bun run build        # Build standalone executable → build/cmdhelp-linux-x64
bash scripts/check.sh  # Lint + typecheck + prettier check
```

## Source Files

| File | Purpose |
|------|---------|
| `src/index.tsx` | Entry point. Creates OpenTUI renderer, loads config, renders `<select>` menu inside rounded border box. |
| `src/config.ts` | Loads config via `jsonc-parser`. Searches `.jsonc` then `.json` in `./` then `~/.config/cmdhelp/`. |
| `src/builtins.ts` | `resolveVariable()` handles cwd/env/exec. `substituteVariables()` replaces `$VarName`. `executeCommand()` runs via `sh -c`. |
| `src/types.ts` | `Result<T>`, `VariableDef`, `CommandDef`, `AppConfig`. |

## Adding a New Variable Type

1. Add variant to `VariableDef` union in `src/types.ts`
2. Add case to `resolveVariable()` switch in `src/builtins.ts`
3. Add validation to `isValidVariableDef()` in `src/config.ts`
4. Update `cmdhelp.schema.json` definitions

## Adding a New Command to Defaults

Edit `defaultConfig()` in `src/config.ts`. Commands added there are used when no config file exists.

## Result Pattern

All fallible operations return `Result<T>`, never throw:

```typescript
import type { Result } from "./types";

function Ok<T>(value: T): Result<T> {
  return { ok: true, value, error: undefined };
}

function Err<T = never>(error: string): Result<T> {
  return { ok: false, error, value: undefined };
}

// Usage
const result = executeCommand("ls", variables);
if (!result.ok) {
  // handle error: result.error is string
  return;
}
// result.value is string
```

## Config Loading Flow

1. `loadConfig()` calls `getCandidatePaths()` → 4 paths (.jsonc, .json × 2 dirs)
2. For each path: check `existsSync()` → `readFileSync()` → `parse()` (jsonc-parser) → `validateConfig()`
3. First valid config wins. If none found, `defaultConfig()` is returned.

## Variable Substitution Flow

1. Config variables resolved once at mount via `resolveVariable(name, def)`
2. Result stored in `Record<string, string>` (resolvedVars)
3. On command select: `executeCommand(cmd, resolvedVars)` calls `substituteVariables()` then `sh -c`

## OpenTUI Patterns

- `<select>` component takes `options` array with `{ name, value, description }`
- `onSelect` fires on Enter — receives `(index, option)`
- `onChange` fires on arrow keys — receives `(index, option)`
- `<box>` with `borderStyle="rounded"` for the main container
- `<span fg="color">` for colored text inside `<text>`

## Build Script

`build.sh` runs `bun build --compile` with platform detection:
- Linux x64 → `linux-x64`
- macOS arm64 → `darwin-arm64`
- macOS x64 → `darwin-x64`

Output goes to `build/cmdhelp-<target>`.

## Before Committing

Always run `bash scripts/check.sh` — it runs ESLint, TypeScript, and Prettier checks in sequence. All three must pass.
