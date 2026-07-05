#!/usr/bin/env bash
set -euo pipefail

echo "Running ESLint..."
bun run lint
echo "Done."
