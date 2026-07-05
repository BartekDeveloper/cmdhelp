/**
 * @file config.ts
 * @brief Configuration loading, validation, and default fallback.
 *
 * Loads `cmdhelp.jsonc` (preferred) or `cmdhelp.json` from the filesystem
 * with a fallback chain: local directory → home config directory → built-in defaults.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { parse } from "jsonc-parser";
import type { AppConfig, VariableDef, CommandDef } from "./types";
import { RESERVED_SHORTCUTS } from "./types";

/** @brief Config file extensions to search, in priority order. */
const CONFIG_EXTENSIONS = [".jsonc", ".json"];
/** @brief Base config filename without extension. */
const CONFIG_BASE = "cmdhelp";

/**
 * @brief Get candidate config file paths in resolution order.
 *
 * @return Array of absolute paths to check.
 *
 * @details
 * Returns paths in order:
 * 1. `./cmdhelp.jsonc` (preferred, local)
 * 2. `./cmdhelp.json` (local)
 * 3. `~/.config/cmdhelp/cmdhelp.jsonc` (preferred, home)
 * 4. `~/.config/cmdhelp/cmdhelp.json` (home)
 */
function getCandidatePaths(): string[] {
  const paths: string[] = [];
  const dirs = [process.cwd(), join(homedir(), ".config", "cmdhelp")];

  for (const dir of dirs) {
    for (const ext of CONFIG_EXTENSIONS) {
      paths.push(join(dir, `${CONFIG_BASE}${ext}`));
    }
  }

  return paths;
}

/**
 * @brief Return the built-in default configuration.
 *
 * @return An `AppConfig` with ThisDir variable and three commands
 *         (listDirs, vscode, nvim).
 */
function defaultConfig(): AppConfig {
  return {
    variables: {
      ThisDir: { type: "cwd" },
    },
    commands: [
      {
        name: "List Directories",
        cmd: "ls -aD $ThisDir",
        color: "cyan",
        description: "List all files and directories",
        mode: "stay",
      },
      {
        name: "Open VSCode",
        cmd: "code $ThisDir",
        description: "Open current directory in VSCode",
        mode: "exit",
      },
      {
        name: "Open NeoVim",
        cmd: "nvim $ThisDir",
        description: "Open current directory in NeoVim",
        mode: "exit",
      },
    ],
  };
}

/**
 * @brief Validate that an unknown value is a valid VariableDef.
 *
 * @param data The value to validate.
 * @return `true` if `data` matches one of the VariableDef shapes.
 */
function isValidVariableDef(data: unknown): data is VariableDef {
  if (typeof data !== "object" || data === null) return false;
  const obj = data as Record<string, unknown>;
  if (obj.type === "cwd") return true;
  if (obj.type === "env" && typeof obj.key === "string") return true;
  if (obj.type === "exec" && typeof obj.cmd === "string") return true;
  return false;
}

/**
 * @brief Validate that an unknown value is a valid CommandDef.
 *
 * @param data The value to validate.
 * @return `true` if `data` has required fields with correct types.
 */
function isValidCommandDef(data: unknown): data is CommandDef {
  if (typeof data !== "object" || data === null) return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.name !== "string") return false;
  if (typeof obj.cmd !== "string") return false;
  if (obj.mode !== "exit" && obj.mode !== "stay") return false;
  return true;
}

/**
 * @brief Check if a shortcut string is valid (single alphanumeric char, not reserved).
 *
 * @param shortcut The shortcut string to validate.
 * @return `true` if the shortcut is valid and can be assigned.
 */
function isValidShortcut(shortcut: unknown): shortcut is string {
  if (typeof shortcut !== "string") return false;
  if (shortcut.length !== 1) return false;
  if (!/^[a-zA-Z0-9]$/.test(shortcut)) return false;
  if (
    (RESERVED_SHORTCUTS as readonly string[]).includes(shortcut.toLowerCase())
  ) {
    return false;
  }
  return true;
}

/**
 * @brief Validate and normalize raw parsed JSON into an AppConfig.
 *
 * @param data The parsed JSON object (untrusted).
 * @return A valid `AppConfig`. Falls back to `defaultConfig()` if
 *         the input is invalid or has zero valid commands.
 *
 * @details
 * Iterates over `data.variables` and `data.commands`, keeping only
 * entries that pass validation. Duplicate shortcuts are warned about
 * and only the first non-empty shortcut for each key is kept.
 */
function validateConfig(data: unknown): AppConfig {
  if (typeof data !== "object" || data === null) {
    return defaultConfig();
  }

  const obj = data as Record<string, unknown>;

  const variables: Record<string, VariableDef> = {};
  if (typeof obj.variables === "object" && obj.variables !== null) {
    for (const [key, val] of Object.entries(
      obj.variables as Record<string, unknown>,
    )) {
      if (isValidVariableDef(val)) {
        variables[key] = val;
      }
    }
  }

  const commands: CommandDef[] = [];
  const seenShortcuts = new Map<string, string>();

  if (Array.isArray(obj.commands)) {
    for (const cmd of obj.commands) {
      if (!isValidCommandDef(cmd)) continue;

      let shortcut: string | undefined;

      if (isValidShortcut(cmd.shortcut)) {
        const key = cmd.shortcut.toLowerCase();
        const existing = seenShortcuts.get(key);

        if (existing) {
          console.error(
            `cmdhelp: shortcut '${cmd.shortcut}' already assigned to '${existing}', ` +
              `dropping from '${cmd.name}'`,
          );
          shortcut = undefined;
        } else {
          seenShortcuts.set(key, cmd.name);
          shortcut = cmd.shortcut;
        }
      }

      commands.push({
        name: cmd.name,
        cmd: cmd.cmd,
        color: typeof cmd.color === "string" ? cmd.color : undefined,
        description:
          typeof cmd.description === "string" ? cmd.description : undefined,
        mode: cmd.mode,
        shortcut,
      });
    }
  }

  if (commands.length === 0) {
    return defaultConfig();
  }

  return { variables, commands };
}

/**
 * @brief Load the application configuration from disk.
 *
 * @return A valid `AppConfig`.
 *
 * @details
 * Searches for config files using `jsonc-parser` (supports comments,
 * trailing commas). Resolution order:
 * 1. `./cmdhelp.jsonc` (preferred)
 * 2. `./cmdhelp.json`
 * 3. `~/.config/cmdhelp/cmdhelp.jsonc` (preferred)
 * 4. `~/.config/cmdhelp/cmdhelp.json`
 * 5. Built-in defaults
 */
export function loadConfig(): AppConfig {
  const candidates = getCandidatePaths();

  for (const path of candidates) {
    if (existsSync(path)) {
      try {
        const raw = readFileSync(path, "utf-8");
        const parsed = parse(raw);
        const config = validateConfig(parsed);
        return config;
      } catch {
        continue;
      }
    }
  }

  return defaultConfig();
}
