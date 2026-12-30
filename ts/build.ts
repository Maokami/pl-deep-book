#!/usr/bin/env node
/**
 * Compile all TypeScript browser bundles in ts/** to verso/static/** using esbuild.
 * Pass --check to assert that every tracked bundle in verso/static/** matches its TypeScript source.
 */
import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

interface BundleTarget {
  entry: string;
  outfile: string;
  mode: 'bundle-iife' | 'template-single';
}

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
const checkOnly = process.argv.includes('--check');

const BUNDLES: readonly BundleTarget[] = [
  { entry: 'ts/reader/reader.ts', outfile: 'verso/static/reader.js', mode: 'bundle-iife' },
  { entry: 'ts/reader/study-math.ts', outfile: 'verso/static/study-math.js', mode: 'bundle-iife' },
  { entry: 'ts/reader/term-popover.ts', outfile: 'verso/static/term-popover.js', mode: 'bundle-iife' },
  { entry: 'ts/reader/study.ts', outfile: 'verso/static/study.js', mode: 'bundle-iife' },
  { entry: 'ts/reader/composer.ts', outfile: 'verso/static/composer.js', mode: 'bundle-iife' },
  { entry: 'ts/reader/ui-next.ts', outfile: 'verso/static/ui-next.js', mode: 'bundle-iife' },
  { entry: 'ts/reader/lean-playground.ts', outfile: 'verso/static/lean-playground.js', mode: 'template-single' },
  { entry: 'ts/workbook/workbook-drafts.ts', outfile: 'verso/static/workbook-drafts.mjs', mode: 'template-single' },
  { entry: 'ts/workbook/workbook-views.ts', outfile: 'verso/static/workbook-views.mjs', mode: 'template-single' },
];

async function main(): Promise<void> {
  const stale: string[] = [];
  for (const target of BUNDLES) {
    const args =
      target.mode === 'bundle-iife'
        ? [join(root, target.entry), '--format=iife', '--bundle', '--target=es2022', '--charset=utf8']
        : [join(root, target.entry), '--target=es2022', '--charset=utf8', '--log-level=warning'];
    const result = spawnSync('esbuild', args, { cwd: root, encoding: 'utf8' });
    if (result.status !== 0) {
      process.stderr.write(result.stderr || `esbuild failed on ${target.entry}\n`);
      process.exit(result.status ?? 1);
    }
    let output = result.stdout;
    if (target.entry === 'ts/workbook/workbook-views.ts') {
      output = output.replace(/from\s*(["'])\.\/workbook-drafts\.ts\1/g, 'from "./workbook-drafts.mjs"');
    }
    const dest = join(root, target.outfile);
    if (checkOnly) {
      let existing = '';
      try {
        existing = await readFile(dest, 'utf8');
      } catch {
        existing = '';
      }
      if (existing !== output) {
        stale.push(target.outfile);
      }
    } else {
      await writeFile(dest, output, 'utf8');
    }
  }
  if (checkOnly) {
    if (stale.length > 0) {
      process.stderr.write(`Stale compiled TypeScript bundles: ${stale.join(', ')}\n`);
      process.exit(1);
    }
    process.stdout.write(`Verified ${BUNDLES.length} TypeScript static bundles are up-to-date.\n`);
  } else {
    process.stdout.write(`Built ${BUNDLES.length} TypeScript static bundles.\n`);
  }
}

void main();
