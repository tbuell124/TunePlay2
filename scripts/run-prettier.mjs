#!/usr/bin/env node
// This script wraps Prettier so that `npm run format` can either write
// changes or perform a formatting check depending on the flags that are
// passed by the workflow. The GitHub Actions workflow invokes
// `npm run format -- --check`, which should not modify files, while local
// developers can continue to run `npm run format` to apply changes.

import { spawn } from 'node:child_process';

// Determine whether the caller requested `--check`. NPM forwards any
// additional arguments after `--`, so we inspect process.argv for the flag.
const shouldCheck = process.argv.includes('--check');

// Build the Prettier argument list based on the requested mode. We always
// target the entire repository by passing `.` as the final argument.
const args = shouldCheck ? ['--check', '.'] : ['--write', '.'];

// Spawn the Prettier CLI bundled with the project. Using `npx --yes` keeps
// the command consistent across local machines and CI environments.
const child = spawn('npx', ['--yes', 'prettier', ...args], {
  stdio: 'inherit'
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
