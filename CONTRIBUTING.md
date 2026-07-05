# Contributing to CmdHelp

Thanks for your interest in contributing!

## Getting Started

1. Fork the repository
2. Clone your fork
3. Install dependencies: `bun install`
4. Create a feature branch: `git checkout -b my-feature`
5. Make your changes
6. Run checks: `bash scripts/check.sh`
7. Commit and push

## Development

```bash
# Dev mode with hot reload
bun dev

# Run all checks before committing
bash scripts/check.sh

# Format code
bash scripts/format.sh
```

## Pull Request Guidelines

- Keep PRs focused on a single change
- Add Doxygen-style comments to new functions
- Follow the code conventions in `CONVENTIONS.md`
- Ensure `bash scripts/check.sh` passes with no errors
- Write clear commit messages

## Reporting Issues

- Include steps to reproduce
- Include your OS and Bun version
- Include the config file you're using (if relevant)

## Code Style

- TypeScript with strict mode
- ESLint + Prettier for formatting
- See `CONVENTIONS.md` for detailed conventions
