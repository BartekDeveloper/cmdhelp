import { useState } from "react";
import { createCliRenderer, TextAttributes, Select } from "@opentui/core";
import { createRoot, type SelectProps } from "@opentui/react";
import { stdout } from "bun";
import { spawnSync } from "node:child_process";

const renderer = await createCliRenderer({
  screenMode: "split-footer",
  footerHeight: 20,
  maxFps: 60,
  width: 40,
  enableMouseMovement: true,
  exitOnCtrlC: true,
  exitSignals: [
    "SIGTERM",
    "SIGINT",
    "SIGQUIT",
    "SIGHUP",
    "SIGABRT",
    "SIGBREAK",
    "SIGPIPE",
    "SIGBUS"
  ],
  onDestroy: () => "Leaving..."
});

type Anything     = any      | any[];
type AnyOrNothing = Anything | undefined;
type ErrType      = string   | number;

type Result<T> = 
  | { ok: true;  value: T;       error: undefined } 
  | { ok: false; error: ErrType; value: undefined };

type VariableMap = { [key: string]: () => Result<any> };
type FunctionMap = { [key: string]: (...args: any[]) => Result<any> };

type ExecutionContext = {
  varMap: VariableMap;
  funMap: FunctionMap;
};

/**
 * Single, unified WrapInResult function.
 * If the first argument is a function, it executes it safely.
 * Otherwise, it wraps the raw value based on the `isErr` flag.
 */
function WrapInResult<T>(
  target: (() => T) | T | ErrType, 
  isErr: boolean = false
): Result<T> {
  if (typeof target === 'function') {
    try {
      const result = (target as () => T)();
      return {
        ok: true,
        value: result,
        error: undefined
      } as Result<T>;
    
    } catch (e: any) {
      return {
        ok: false,
        error: e.message || "Execution failed",
        value: undefined
      } as Result<T>;
    }
  }

  return {
    ok:    !isErr,
    value: !isErr ? target as T       : undefined,
    error: isErr  ? target as ErrType : undefined
  } as Result<T>;
}

/**
 * Parses and executes a command string.
 * It recursively evaluates arguments if they are variables or inner commands.
 */
function parseAndExecute(input: string, ctx: ExecutionContext): Result<any> {
  const cleanInput = input.trim();

  if (cleanInput.startsWith('$')) {
    const varName = cleanInput.slice(1);
    const varFn = ctx.varMap[varName];
    if (!varFn) return WrapInResult(`Variable '${varName}' not found`, true);
    return varFn();
  }

  if (cleanInput.startsWith('&')) {
    const arrowIndex = cleanInput.indexOf('<-');
    
    let commandPart = arrowIndex === -1 ? cleanInput : cleanInput.substring(0, arrowIndex);
    const argumentPart = arrowIndex === -1 ? '' : cleanInput.substring(arrowIndex);

    const cmdName = commandPart.replace(/[&;]/g, '').trim();
    const cmdFn = ctx.funMap[cmdName];
    if (!cmdFn) return WrapInResult(`Command '${cmdName}' not found`, true);

    let args: any[] = [];
    if (argumentPart) {
      const rawArgs = argumentPart.split('<-').map(s => s.trim()).filter(Boolean);

      for (let rawArg of rawArgs) {
        if (rawArg.endsWith(';')) rawArg = rawArg.slice(0, -1);

        if (rawArg.startsWith('&') || rawArg.startsWith('$')) {
          const evalResult = parseAndExecute(rawArg, ctx);
          if (!evalResult.ok) return evalResult; // Bubble up nested errors
          args.push(evalResult.value);
        
        } else {
          args.push(rawArg);
        }
      }
    }

    return cmdFn(...args);
  }

  return WrapInResult(cleanInput);
}

function App() {
  const varMap: VariableMap = {
    "ThisDir": () => WrapInResult(process.cwd),
  };
  
  const funMap: FunctionMap = {
    "listDirs": (...args: any[]) => {
      const targetDir = args[0] || ".";
      
      const child = spawnSync("ls", ["-aD"]);

      return WrapInResult<string>(child.stdout.toString());
    },

    "vscode": (...args: any[]) => {
      const targetDir = args[0] || ".";
      
      const child = spawnSync("code", [targetDir]);
      return WrapInResult<null>(null);
    },

    "nvim": (...args: any[]) => {
      const targetDir = args[0] || ".";
      
      const child = spawnSync("nvim", [targetDir]);
      return WrapInResult<null>(null);
    }
  };

  const ctx = { varMap, funMap };

  const [lastAction, setLastAction] = useState<string>("");
  const [hoveredAction, setHoveredAction] = useState<string>("");

  const handleSelect = (i: number, opt: SelectProps<string>) => {
    const name = opt?.name ?? "";
    const value = opt?.value ?? "";
    const description = opt?.description ?? "";
  
    if(name == "Exit") {
      renderer.destroy();
    }

    setLastAction(name + ": " + value + "\n" + description);

    const result = parseAndExecute(value, ctx);
    if (!result.ok) setHoveredAction(result.error);

    if(value != "" && result.ok) {
      renderer.destroy();
    }

    stdout.write(result.value);

  }

  return (
    <box
      alignItems="center"
      justifyContent="center"
      flexGrow={1}
      overflow="hidden"
      marginTop={1}
      padding={2}
    >
      <select
        focused={true}
        marginTop={2}
        overflow="scroll"
        alignItems="center"
        justifyContent="center"
        flexGrow={1}
        height={8}
        onSelect={handleSelect}
        onChange={(i, opt) => setHoveredAction((opt?.name ?? "") + ": " + (opt?.value ?? "") + "\n" + (opt?.description ?? ""))}
        minWidth={40}
        options={[
          { name: "List Directories", value: "&listDirs;<-$ThisDir;", description: "" },
          { name: "Open VSCode Here", value: "&vscode;<-$ThisDir;",   description: "" },
          { name: "Open NeoVim Here", value: "&nvim;<-$ThisDir;",     description: "" },
          { name: "Exit",             value: "",                      description: "" },
        ]}
      />

      <text>Hovered:   {hoveredAction}</text>
      <text>Sumbitted: {lastAction}</text>
    </box>
  );
}

/* Commands */
/*
 * &Command1;<-$Arg1
 * &Command1;<-$Arg1,<-$Arg2,<-$Arg3,<-&Command2,<-&Command3;
 *
*/

createRoot(renderer).render(<App />);
