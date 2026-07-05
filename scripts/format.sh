#!/usr/bin/env bash
set -euo pipefail

echo "Running Prettier..."
bun run format
echo "Done."
