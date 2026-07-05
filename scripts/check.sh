#!/usr/bin/env bash
set -euo pipefail

echo "=== CmdHelp Check ==="
echo ""

echo "[1/3] ESLint..."
bun run lint
echo "  OK"
echo ""

echo "[2/3] TypeScript..."
bunx tsc --noEmit
echo "  OK"
echo ""

echo "[3/3] Prettier (check)..."
bun run format:check
echo "  OK"
echo ""

echo "=== All checks passed ==="
