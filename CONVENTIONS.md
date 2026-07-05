# Code Conventions

## TypeScript

- **Strict mode** — always enabled in `tsconfig.json`
- **Module system** — ESNext with `"module": "Preserve"`
- **No unused locals/parameters** — disabled in tsconfig, warnings via ESLint
- **Explicit returns** — prefer explicit return types on exported functions

## Naming

- **Files** — `kebab-case` for config files, `camelCase` for source files
- **Functions** — `camelCase` (e.g. `loadConfig`, `resolveVariable`)
- **Types** — `PascalCase` (e.g. `AppConfig`, `CommandDef`)
- **Constants** — `UPPER_SNAKE_CASE` for module-level constants (e.g. `TITLE`, `CONFIG_FILENAME`)
- **Private helpers** — no prefix, just unexported (e.g. `defaultConfig`, `Ok`, `Err`)

## Comments

- **Doxygen-style** for all functions — `/** @brief */`, `@param`, `@return`, `@details`
- **File headers** — `@file` and `@brief` at the top of every source file
- **No inline comments** unless explaining non-obvious logic

## Formatting

- **Prettier** — 2-space indent, double quotes, trailing commas, 80 char width
- **Semicolons** — always
- **Trailing commas** — always (ES5+ style)
- **Arrow functions** — always use parens: `(x) => x`

## Imports

- **Order**: React → third-party → local → types
- **Type imports** — use `import type` for type-only imports
- **No barrel imports** — import directly from the module

## Error Handling

- **Result type** — use `Result<T>` for all fallible operations
- **No thrown exceptions** — catch and wrap in `Result`
- **Error messages** — descriptive, include the failed operation name

## React/JSX

- **Functional components only** — no class components
- **Hooks** — `useMemo` for config/variable resolution, `useState` for UI state
- **Component structure** — single `App` function, helpers outside the component

## Config

- **JSON only** — no YAML/TOML
- **Validation** — runtime validation with `isValidXxx` type guards
- **Defaults** — always fall back to sensible defaults on invalid/missing config
