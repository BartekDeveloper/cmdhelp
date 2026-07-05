/**
 * @file builtins.ts
 * @brief Built-in variable resolution and command execution.
 *
 * Provides functions to resolve named variables from their definitions,
 * substitute `$VarName` references in command strings, and execute
 * shell commands synchronously.
 */

import { spawnSync } from "node:child_process";
import type { Result, VariableDef } from "./types";

/**
 * @brief Wrap a value in a success result.
 *
 * @param value The value to wrap.
 * @return A `Result<T>` with `ok: true`.
 */
function Ok<T>(value: T): Result<T> {
  return { ok: true, value, error: undefined };
}

/**
 * @brief Wrap an error string in a failure result.
 *
 * @param error The error message.
 * @return A `Result<T>` with `ok: false`.
 */
function Err<T = never>(error: string): Result<T> {
  return { ok: false, error, value: undefined };
}

/**
 * @brief Resolve a named variable from its definition.
 *
 * @param name The variable name (used for error messages).
 * @param def  The variable definition (`VariableDef`).
 * @return The resolved string value, or an error.
 *
 * @details
 * Dispatches on `def.type`:
 * - `"cwd"` → `process.cwd()`
 * - `"env"` → `process.env[def.key]`
 * - `"exec"` → stdout of `sh -c <def.cmd>` (10s timeout)
 */
export function resolveVariable(
  name: string,
  def: VariableDef,
): Result<string> {
  switch (def.type) {
    case "cwd":
      return Ok(process.cwd());

    case "env": {
      const val = process.env[def.key];
      if (val === undefined) {
        return Err(`Environment variable '${def.key}' not set`);
      }
      return Ok(val);
    }

    case "exec": {
      try {
        const child = spawnSync("sh", ["-c", def.cmd], {
          encoding: "utf-8",
          timeout: 10000,
        });
        if (child.error) {
          return Err(`Failed to run '${def.cmd}': ${child.error.message}`);
        }
        return Ok(child.stdout.trim());
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        return Err(`Failed to run '${def.cmd}': ${msg}`);
      }
    }

    default:
      return Err(
        `Unknown variable type '${(def as Record<string, unknown>).type}' for '$${name}'`,
      );
  }
}

/**
 * @brief Substitute `$VarName` references in a command string.
 *
 * @param cmd       The command string containing `$VarName` references.
 * @param variables Map of variable names to resolved string values.
 * @return The command string with all known variables substituted.
 *
 * @details
 * Unknown variable references (e.g. `$UNKNOWN`) are left as-is.
 * Uses the regex `/\$(\w+)/g` to match variable references.
 */
export function substituteVariables(
  cmd: string,
  variables: Record<string, string>,
): string {
  return cmd.replace(/\$(\w+)/g, (_match, varName: string) => {
    return variables[varName] ?? _match;
  });
}

/**
 * @brief Execute a shell command with variable substitution.
 *
 * @param cmd       The command string (may contain `$VarName` references).
 * @param variables Map of variable names to resolved string values.
 * @return The command's stdout on success, or an error message.
 *
 * @details
 * 1. Substitutes `$VarName` references via `substituteVariables()`.
 * 2. Runs the substituted command via `sh -c` with a 30s timeout.
 * 3. If the command exits non-zero and stdout is empty, returns stderr.
 */
export function executeCommand(
  cmd: string,
  variables: Record<string, string>,
): Result<string> {
  const substituted = substituteVariables(cmd, variables);

  try {
    const child = spawnSync("sh", ["-c", substituted], {
      encoding: "utf-8",
      timeout: 30000,
      stdio: ["pipe", "pipe", "pipe"],
    });

    if (child.error) {
      return Err(`Command failed: ${child.error.message}`);
    }

    const stderr = child.stderr?.trim();
    const stdout = child.stdout ?? "";

    if (child.status !== 0 && !stdout) {
      return Err(stderr || `Command exited with code ${child.status}`);
    }

    return Ok(stdout);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return Err(`Command failed: ${msg}`);
  }
}
