# Building

## Prerequisites

- [Bun](https://bun.sh) v1.0 or later

## Development

```bash
# Install dependencies
bun install

# Run in dev mode (hot reload)
bun dev

# Run directly
bun start
```

## Standalone Executable

```bash
# Build for current platform
bun run build

# Or run build.sh directly
bash build.sh
```

The executable is output to `build/cmdhelp-<platform>-<arch>`.

### Supported Targets

| Platform | Architecture | Target String |
|----------|-------------|---------------|
| Linux | x64 | `linux-x64` |
| macOS | arm64 | `darwin-arm64` |
| macOS | x64 | `darwin-x64` |

## Checks

```bash
# Run all checks (lint + typecheck)
bash scripts/check.sh

# Lint only
bash scripts/lint.sh

# Format only
bash scripts/format.sh
```

## CI/CD

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push and PR:

1. Install dependencies
2. Lint (ESLint)
3. Type check (TypeScript)
4. Build standalone executable

See `.github/workflows/ci.yml` for details.
