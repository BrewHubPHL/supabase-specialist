#!/usr/bin/env node
/**
 * Validates supabase-specialist SKILL.md frontmatter and required paths.
 * Usage: node scripts/validate-skill.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const REQUIRED_FILES = [
  'SKILL.md',
  'README.md',
  'AGENTS.md',
  'anti-patterns.md',
  'patterns/rls-policies.md',
  'patterns/dual-client-auth.md',
  'patterns/rpc-atomic-operations.md',
  'patterns/connection-pooling.md',
  'patterns/migrations.md',
  'patterns/query-optimization.md',
  'examples/brew-hub-integration.md',
  'references/official-docs-links.md',
];

const REQUIRED_FRONTMATTER_KEYS = ['name', 'description'];

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const block = match[1];
  const result = {};
  for (const line of block.split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (value.startsWith('>')) value = value.slice(1).trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    result[key] = value;
  }
  return result;
}

let failed = false;

for (const rel of REQUIRED_FILES) {
  const path = join(root, rel);
  if (!existsSync(path)) {
    console.error(`MISSING: ${rel}`);
    failed = true;
  }
}

const skillPath = join(root, 'SKILL.md');
const skillContent = readFileSync(skillPath, 'utf8');
const fm = parseFrontmatter(skillContent);

if (!fm) {
  console.error('SKILL.md: missing YAML frontmatter');
  failed = true;
} else {
  for (const key of REQUIRED_FRONTMATTER_KEYS) {
    if (!fm[key]) {
      console.error(`SKILL.md: missing frontmatter key "${key}"`);
      failed = true;
    }
  }
  if (fm.name !== 'supabase-specialist') {
    console.error(`SKILL.md: name must be "supabase-specialist", got "${fm.name}"`);
    failed = true;
  }
  if (fm.description && fm.description.length > 1024) {
    console.error('SKILL.md: description exceeds 1024 characters (Agent Skills limit)');
    failed = true;
  }
}

const skillLines = skillContent.split('\n').length;
if (skillLines > 500) {
  console.warn(`WARN: SKILL.md is ${skillLines} lines — consider moving detail to patterns/`);
}

if (failed) {
  process.exit(1);
}

console.log('validate-skill: OK');
