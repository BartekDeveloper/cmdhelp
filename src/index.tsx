/**
 * @file index.tsx
 * @brief Main entry point for the CmdHelp terminal UI.
 *
 * Initializes the OpenTUI renderer, loads configuration, resolves
 * variables, and renders the interactive command menu with keyboard
 * shortcuts and responsive layout.
 */

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { createCliRenderer } from "@opentui/core";
import { createRoot, useTerminalDimensions } from "@opentui/react";
import { stdout } from "bun";
import { loadConfig } from "./config";
import { resolveVariable, executeCommand } from "./builtins";
import type { AppConfig, VariableDef } from "./types";

/** @brief Application title displayed in the TUI border. */
const TITLE = "CmdHelp";

/** @brief Number of commands visible in the select without scrolling. */
const VISIBLE_COMMANDS = 6;

/** @brief Maximum content width to prevent stretching on ultra-wide terminals. */
const MAX_WIDTH = 120;

/** @brief Horizontal padding on each side (total 4 cols). */
const H_PADDING = 2;

/** @brief Renderer instance — global, created at module level via top-level await. */
const renderer = await createCliRenderer({
  screenMode: "split-footer",
  footerHeight: 16,
  maxFps: 60,
  enableMouseMovement: true,
  exitOnCtrlC: false,
  exitSignals: [
    "SIGTERM",
    "SIGQUIT",
    "SIGHUP",
    "SIGABRT",
    "SIGBREAK",
    "SIGPIPE",
    "SIGBUS",
  ],
  onDestroy: () => "Bye!",
});

/**
 * @brief Internal menu option type used by the select component.
 *
 * @details
 * Extends the config's CommandDef with UI-specific fields like
 * `cmdColor` and `shortcut`. Exit is NOT included — it's rendered
 * separately as a fixed element below the select.
 */
type MenuOption = {
  /** Display name in the menu (includes shortcut prefix). */
  name: string;
  /** Shell command string. */
  value: string;
  /** Hover description text. */
  description: string;
  /** ANSI color name for output display. */
  cmdColor: string;
  /** Execution mode: `"exit"` or `"stay"`. */
  mode: "exit" | "stay";
  /** Single-key shortcut (e.g. `"l"`), or empty string if none. */
  shortcut: string;
};

/**
 * @brief Build command menu options from the application configuration.
 *
 * @param config The loaded application configuration.
 * @return Array of `MenuOption` items (commands only, no Exit).
 *
 * @details
 * Converts each `CommandDef` from the config into a `MenuOption`.
 * Menu names include shortcut prefixes when available (e.g. `[l] List Directories`).
 * Exit is NOT included — it's rendered as a separate fixed element.
 */
function buildMenuOptions(config: AppConfig): MenuOption[] {
  const options: MenuOption[] = [];

  for (const cmd of config.commands) {
    const sc = cmd.shortcut ?? "";
    const prefix = sc ? `[${sc}]` : "   ";
    options.push({
      name: `${prefix} ${cmd.name}`,
      value: cmd.cmd,
      description: cmd.description ?? "",
      cmdColor: cmd.color ?? "white",
      mode: cmd.mode,
      shortcut: sc,
    });
  }

  return options;
}

/**
 * @brief Execute a command menu option.
 *
 * @param menuOpt The menu option to execute.
 * @param resolvedVars Resolved variable map for substitution.
 * @param setLastAction State setter for last action display.
 * @param setCommandError State setter for error display.
 * @param setCommandOutput State setter for output display.
 * @param setOutputColor State setter for output color.
 */
function executeMenuOption(
  menuOpt: MenuOption,
  resolvedVars: Record<string, string>,
  setLastAction: (v: string) => void,
  setCommandError: (v: string) => void,
  setCommandOutput: (v: string) => void,
  setOutputColor: (v: string) => void,
) {
  setLastAction(menuOpt.name);

  const result = executeCommand(menuOpt.value, resolvedVars);

  if (!result.ok) {
    setCommandError(result.error);
    setCommandOutput("");
    return;
  }

  setCommandError("");
  setCommandOutput(result.value);
  setOutputColor(menuOpt.cmdColor);

  if (menuOpt.mode === "exit") {
    renderer.destroy();
    stdout.write(result.value);
    return;
  }
}

/**
 * @brief Root React component for the CmdHelp TUI.
 *
 * @details
 * - Loads config via `useMemo(() => loadConfig(), [])`.
 * - Resolves all variables once at mount.
 * - Registers Ctrl+Q global quit handler and shortcut key handlers.
 * - Renders a `<select>` for commands + a fixed Exit button below it.
 * - Select shows 6 commands without scrolling.
 * - Exit is always visible at the bottom, outside the scrollable area.
 * - Width is responsive to terminal size with horizontal padding.
 */
function App() {
  const config = useMemo(() => loadConfig(), []);
  const { width: termWidth } = useTerminalDimensions();

  const resolvedVars = useMemo(() => {
    const vars: Record<string, string> = {};
    if (config.variables) {
      for (const [name, def] of Object.entries(config.variables) as [
        string,
        VariableDef,
      ][]) {
        const result = resolveVariable(name, def);
        vars[name] = result.ok ? result.value : "";
      }
    }
    return vars;
  }, [config]);

  const menuOptions = useMemo(() => buildMenuOptions(config), [config]);

  const shortcutMap = useMemo(() => {
    const map = new Map<string, MenuOption>();
    for (const opt of menuOptions) {
      if (opt.shortcut) {
        map.set(opt.shortcut.toLowerCase(), opt);
      }
    }
    return map;
  }, [menuOptions]);

  const [lastAction, setLastAction] = useState("");
  const [hoveredDesc, setHoveredDesc] = useState("");
  const [commandOutput, setCommandOutput] = useState("");
  const [commandError, setCommandError] = useState("");
  const [outputColor, setOutputColor] = useState("white");

  const resolvedVarsRef = useRef(resolvedVars);
  resolvedVarsRef.current = resolvedVars;

  const menuOptionsRef = useRef(menuOptions);
  menuOptionsRef.current = menuOptions;

  const shortcutMapRef = useRef(shortcutMap);
  shortcutMapRef.current = shortcutMap;

  const setLastActionRef = useRef(setLastAction);
  setLastActionRef.current = setLastAction;
  const setCommandErrorRef = useRef(setCommandError);
  setCommandErrorRef.current = setCommandError;
  const setCommandOutputRef = useRef(setCommandOutput);
  setCommandOutputRef.current = setCommandOutput;
  const setOutputColorRef = useRef(setOutputColor);
  setOutputColorRef.current = setOutputColor;

  useEffect(() => {
    const handler = (key: {
      ctrl: boolean;
      name: string;
      meta: boolean;
      shift: boolean;
    }) => {
      if (key.ctrl && key.name === "q") {
        renderer.destroy();
        return;
      }

      if (key.ctrl || key.meta || key.shift) return;
      if (key.name.length !== 1) return;

      if (key.name.toLowerCase() === "q") {
        renderer.destroy();
        return;
      }

      const sc = shortcutMapRef.current.get(key.name.toLowerCase());
      if (sc) {
        executeMenuOption(
          sc,
          resolvedVarsRef.current,
          setLastActionRef.current,
          setCommandErrorRef.current,
          setCommandOutputRef.current,
          setOutputColorRef.current,
        );
      }
    };

    renderer.keyInput.on("keypress", handler);
    return () => {
      renderer.keyInput.removeListener("keypress", handler);
    };
  }, []);

  const handleSelect = useCallback((_i: number, _opt: unknown) => {
    const idx = (_i as number) ?? 0;
    const menuOpt = menuOptionsRef.current[idx];
    if (!menuOpt) return;

    executeMenuOption(
      menuOpt,
      resolvedVarsRef.current,
      setLastActionRef.current,
      setCommandErrorRef.current,
      setCommandOutputRef.current,
      setOutputColorRef.current,
    );
  }, []);

  const handleChange = useCallback((_i: number, _opt: unknown) => {
    const idx = (_i as number) ?? 0;
    const menuOpt = menuOptionsRef.current[idx];
    setHoveredDesc(menuOpt?.description ?? "");
  }, []);

  const contentWidth = Math.min(termWidth - H_PADDING * 2, MAX_WIDTH);

  return (
    <box
      alignItems="center"
      justifyContent="center"
      flexGrow={1}
      overflow="hidden"
      marginTop={1}
      paddingLeft={H_PADDING}
      paddingRight={H_PADDING}
    >
      <box
        flexDirection="column"
        borderStyle="rounded"
        borderColor="#555"
        title={TITLE}
        titleColor="cyan"
        padding={1}
        width={contentWidth}
      >
        <select
          focused
          flexGrow={1}
          overflow="scroll"
          height={VISIBLE_COMMANDS}
          options={menuOptions.map((o: MenuOption) => ({
            name: o.name,
            value: o.value,
            description: o.description,
          }))}
          onSelect={handleSelect}
          onChange={handleChange}
          showDescription={true}
          showScrollIndicator={true}
        />

        <box
          marginTop={1}
          borderStyle="single"
          borderColor="red"
          padding={0}
          justifyContent="center"
          onMouseDown={() => {
            renderer.destroy();
          }}
        >
          <text>
            <span fg="red">[q] Exit</span>
          </text>
        </box>

        <box
          marginTop={1}
          flexDirection="column"
          borderStyle="single"
          borderColor="#333"
          padding={0}
        >
          {hoveredDesc ? (
            <text>
              <span fg="yellow">{hoveredDesc}</span>
            </text>
          ) : null}
          {lastAction ? (
            <text>
              <span fg="green">Last: </span>
              <span>{lastAction}</span>
            </text>
          ) : null}
        </box>

        {commandError ? (
          <box marginTop={1} borderStyle="single" borderColor="red" padding={0}>
            <text>
              <span fg="red">{commandError}</span>
            </text>
          </box>
        ) : null}

        {commandOutput ? (
          <box
            marginTop={1}
            borderStyle="single"
            borderColor="#333"
            padding={0}
          >
            <text>
              <span fg={outputColor}>{commandOutput}</span>
            </text>
          </box>
        ) : null}
      </box>
    </box>
  );
}

createRoot(renderer).render(<App />);
