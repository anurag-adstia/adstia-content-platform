#!/usr/bin/env node
// Enforces the import rules from docs/architecture/design.md §3:
//   frontend/* must not depend on backend (the CMS), and the reverse;
//   packages/* must not depend on any app;
//   no relative import may reach into another workspace folder.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
// `backend` is one app (the CMS); `frontend` and `packages` hold one workspace per folder.
const groups = { backend: 'app', frontend: 'folder', packages: 'folder' };
const workspace = (group, dir) => {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  return { group, dir, name: pkg.name, pkg };
};
const workspaces = Object.entries(groups).flatMap(([group, kind]) =>
  kind === 'app'
    ? [workspace(group, join(root, group))]
    : readdirSync(join(root, group), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => workspace(group, join(root, group, entry.name))),
);
const groupOf = new Map(workspaces.map((w) => [w.name, w.group]));

const forbidden = {
  frontend: ['backend'],
  backend: ['frontend'],
  packages: ['backend', 'frontend'],
};

const errors = [];

for (const ws of workspaces) {
  const deps = { ...ws.pkg.dependencies, ...ws.pkg.devDependencies, ...ws.pkg.peerDependencies };
  for (const dep of Object.keys(deps)) {
    const depGroup = groupOf.get(dep);
    if (depGroup && forbidden[ws.group].includes(depGroup)) {
      errors.push(`${ws.name} (${ws.group}) must not depend on ${dep} (${depGroup})`);
    }
  }
}

const importPattern = /(?:from\s+|import\s*\(\s*|require\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
function* sourceFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.next', '.turbo', 'coverage'].includes(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(path);
    else if (/\.(c|m)?(t|j)sx?$/.test(entry.name)) yield path;
  }
}

for (const ws of workspaces) {
  for (const file of sourceFiles(ws.dir)) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(importPattern)) {
      const target = resolve(file, '..', match[1]);
      if (!target.startsWith(ws.dir + sep) && target !== ws.dir) {
        errors.push(
          `${relative(root, file)} imports "${match[1]}" outside its workspace; use the package name instead`,
        );
      }
    }
  }
}

if (errors.length) {
  console.error(`Boundary check failed:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`Boundary check passed (${workspaces.length} workspaces).`);
