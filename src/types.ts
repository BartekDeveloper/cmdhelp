/**
 * @file types.ts
 * @brief Core type definitions for CmdHelp.
 *
 * Defines the result type, variable definitions, command definitions,
 * and the top-level application configuration structure.
 */

/**
 * @brief Discriminated union result type for error handling.
 *
 * @tparam T The success value type.
 *
 * @details
 * Use `Ok(value)` for success and `Err(error)` for failure.
 * Pattern matching on `ok` narrows the type automatically.
 */
export type Result<T> =
  | { ok: true; value: T; error: undefined }
  | { ok: false; error: string; value: undefined };

/**
 * @brief Variable definition — how to resolve a named variable.
 *
 * @details
 * Supported types:
 * - `"cwd"` — resolves to the current working directory.
 * - `"env"` — resolves to an environment variable (requires `key`).
 * - `"exec"` — resolves to the stdout of a shell command (requires `cmd`).
 */
export type VariableDef =
  | { type: "cwd" }
  | { type: "env"; key: string }
  | { type: "exec"; cmd: string };

/**
 * @brief Command definition — a single menu item.
 *
 * @details
 * Each command maps to a shell command string. `$VarName` references
 * are substituted before execution. The `mode` field controls whether
 * the TUI exits after running the command or stays open.
 * The optional `shortcut` field assigns a single-key keyboard shortcut.
 */
export type CommandDef = {
  /** Display name in the menu. */
  name: string;
  /** Shell command string (supports `$VarName` substitution). */
  cmd: string;
  /** ANSI color name for output display (e.g. `"cyan"`, `"red"`). */
  color?: string;
  /** Hover description shown in the status area. */
  description?: string;
  /** `"exit"` closes TUI after execution; `"stay"` keeps it open with output and Back; `"keep"` stays open, no output, shortcuts continue. */
  mode: "exit" | "stay" | "keep";
  /** Single-key keyboard shortcut (e.g. `"l"`, `"v"`). Must be unique. */
  shortcut?: string;
};

/**
 * @brief Top-level application configuration loaded from `cmdhelp.json`.
 *
 * @details
 * The config file is resolved in order:
 * 1. `./cmdhelp.jsonc` (preferred)
 * 2. `./cmdhelp.json`
 * 3. `~/.config/cmdhelp/cmdhelp.jsonc`
 * 4. `~/.config/cmdhelp/cmdhelp.json`
 * 5. Built-in defaults
 */
export type AppConfig = {
  /** Named variables available for `$VarName` substitution in commands. */
  variables?: Record<string, VariableDef>;
  /** Ordered list of menu commands. */
  commands: CommandDef[];
};

/** @brief Reserved shortcuts that can never be assigned to a command (single-key only). */
export const RESERVED_SHORTCUTS = ["q", "b"] as const;
