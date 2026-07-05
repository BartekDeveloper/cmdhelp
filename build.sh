#!/usr/bin/env bash
set -euo pipefail

mkdir -p build

OS="$(uname -s)"
ARCH="$(uname -m)"

case "$OS" in
  Linux)  TARGET="linux-x64" ;;
  Darwin) 
    case "$ARCH" in
      arm64) TARGET="darwin-arm64" ;;
      *)     TARGET="darwin-x64" ;;
    esac
    ;;
  *) echo "Unsupported OS: $OS" >&2; exit 1 ;;
esac

echo "Building for $TARGET..."

bun build --compile src/index.tsx --outfile "build/cmdhelp-$TARGET"

echo "Done: build/cmdhelp-$TARGET"
