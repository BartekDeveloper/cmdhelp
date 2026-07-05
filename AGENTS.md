# CmdHelp

Terminal UI command launcher. Bun + OpenTUI (React) + JSONC config.

## Commands

```bash
bun dev              # Dev mode with hot reload
bun start            # Run directly
bun run build        # Build standalone executable
bash scripts/check.sh  # Run all checks (lint + typecheck + prettier)
bash scripts/lint.sh   # ESLint only
bash scripts/format.sh # Prettier only
```

## Architecture

- `src/index.tsx` — Entry point. Creates OpenTUI renderer, loads config, renders App component with `<select>` menu.
- `src/config.ts` — Loads `cmdhelp.jsonc` (preferred) or `.json` from `./` then `~/.config/cmdhelp/`. Falls back to built-in defaults.
- `src/builtins.ts` — Resolves variables (`cwd`/`env`/`exec`), substitutes `$VarName` in command strings, executes via `spawnSync("sh", ["-c", ...])`.
- `src/types.ts` — `Result<T>`, `VariableDef`, `CommandDef`, `AppConfig`.
- `cmdhelp.schema.json` — JSON Schema for editor autocompletion.
- `cmdhelp.json` — Example config file.

## Conventions

- Doxygen comments on all functions (`@brief`, `@param`, `@return`, `@details`).
- `Result<T>` for error handling — never throw exceptions.
- JSONC preferred over JSON for config files (comments allowed).
- ESLint + Prettier enforced — run `bash scripts/check.sh` before committing.
- TypeScript strict mode. Use `import type` for type-only imports.
- `process.cwd()` not `process.cwd` — always call functions.

## Don'ts

- Don't add comments unless asked.
- Don't use `any` type (ESLint warns).
- Don't throw — wrap in `Result`.
- Don't hardcode commands — always use config.
- Don't edit `build/` or `node_modules/`.
