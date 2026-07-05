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

/** @brief Number of items visible in the select. Each item takes 2 rows with descriptions. */
const SELECT_HEIGHT = 6;

/** @brief Maximum content width to prevent stretching on ultra-wide terminals. */
const MAX_WIDTH = 120;

/** @brief Horizontal padding on each side (total 4 cols). */
const H_PADDING = 2;

/** @brief Renderer instance — global, created at module level via top-level await. */
const renderer = await createCliRenderer({
  screenMode: "main-screen",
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
 * `cmdColor` and `shortcut`. Exit and Back are NOT included —
 * they're rendered separately as fixed elements below the select.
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
  /** Execution mode: `"exit"`, `"stay"`, or `"keep"`. */
  mode: "exit" | "stay" | "keep";
  /** Single-key shortcut (e.g. `"l"`), or empty string if none. */
  shortcut: string;
};

/**
 * @brief Build command menu options from the application configuration.
 *
 * @param config The loaded application configuration.
 * @return Array of `MenuOption` items (commands only, no Exit/Back).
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
 */
function executeMenuOption(
  menuOpt: MenuOption,
  resolvedVars: Record<string, string>,
  setLastAction: (v: string) => void,
  setHoveredDesc: (v: string) => void,
  setAppState: (v: "menu" | "viewing") => void,
  setViewingOutput: (v: string) => void,
  setViewingColor: (v: string) => void,
) {
  setLastAction(menuOpt.name);

  const result = executeCommand(menuOpt.value, resolvedVars);

  if (!result.ok) {
    setHoveredDesc(result.error);
    return;
  }

  if (menuOpt.mode === "exit") {
    renderer.destroy();
    stdout.write(result.value);
    return;
  }

  if (menuOpt.mode === "stay") {
    setViewingOutput(result.value);
    setViewingColor(menuOpt.cmdColor);
    setAppState("viewing");
    return;
  }

  if (menuOpt.mode === "keep") {
    setHoveredDesc("done");
    return;
  }
}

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
  const [hoveredDesc, setHoveredDesc] = useState(
    () => menuOptions[0]?.description ?? "",
  );
  const [appState, setAppState] = useState<"menu" | "viewing">("menu");
  const [viewingOutput, setViewingOutput] = useState("");
  const [viewingColor, setViewingColor] = useState("white");

  const resolvedVarsRef = useRef(resolvedVars);
  resolvedVarsRef.current = resolvedVars;

  const menuOptionsRef = useRef(menuOptions);
  menuOptionsRef.current = menuOptions;

  const shortcutMapRef = useRef(shortcutMap);
  shortcutMapRef.current = shortcutMap;

  const setLastActionRef = useRef(setLastAction);
  setLastActionRef.current = setLastAction;
  const setHoveredDescRef = useRef(setHoveredDesc);
  setHoveredDescRef.current = setHoveredDesc;
  const setAppStateRef = useRef(setAppState);
  setAppStateRef.current = setAppState;
  const setViewingOutputRef = useRef(setViewingOutput);
  setViewingOutputRef.current = setViewingOutput;
  const setViewingColorRef = useRef(setViewingColor);
  setViewingColorRef.current = setViewingColor;

  const appStateRef = useRef(appState);
  appStateRef.current = appState;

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

      if (key.name === "b") {
        if (appStateRef.current === "viewing") {
          setAppStateRef.current("menu");
        }
        return;
      }

      if (key.ctrl || key.meta || key.shift) return;

      if (appStateRef.current === "viewing") return;

      if (key.name === "q") {
        renderer.destroy();
        return;
      }

      if (key.name.length !== 1) return;

      const sc = shortcutMapRef.current.get(key.name.toLowerCase());
      if (sc) {
        executeMenuOption(
          sc,
          resolvedVarsRef.current,
          setLastActionRef.current,
          setHoveredDescRef.current,
          setAppStateRef.current,
          setViewingOutputRef.current,
          setViewingColorRef.current,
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
      setHoveredDescRef.current,
      setAppStateRef.current,
      setViewingOutputRef.current,
      setViewingColorRef.current,
    );
  }, []);

  const handleChange = useCallback((_i: number, _opt: unknown) => {
    const idx = (_i as number) ?? 0;
    const menuOpt = menuOptionsRef.current[idx];
    setHoveredDescRef.current(menuOpt?.description ?? "");
  }, []);

  const contentWidth = Math.min(termWidth - H_PADDING * 2, MAX_WIDTH);

  return (
    <box
      alignItems="center"
      position="absolute"
      bottom={0}
      overflow="hidden"
      marginBottom={1}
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
        {appState === "menu" && (
          <select
            focused
            flexGrow={1}
            overflow="scroll"
            height={SELECT_HEIGHT * 2}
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
        )}

        {appState === "viewing" && (
          <box
            flexGrow={1}
            overflow="scroll"
            borderStyle="single"
            borderColor="#333"
            padding={0}
          >
            <text>
              <span fg={viewingColor}>{viewingOutput}</span>
            </text>
          </box>
        )}

        <box flexDirection="row" marginTop={1} justifyContent="center" gap={2}>
          <box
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
            borderStyle="single"
            borderColor={appState === "viewing" ? "red" : "#333"}
            padding={0}
            justifyContent="center"
            onMouseDown={() => {
              if (appState === "viewing") {
                setAppState("menu");
              }
            }}
          >
            <text>
              <span fg={appState === "viewing" ? "red" : "#333"}>[b] Back</span>
            </text>
          </box>
        </box>

        {hoveredDesc || lastAction ? (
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
        ) : null}
      </box>
    </box>
  );
}

createRoot(renderer).render(<App />);
