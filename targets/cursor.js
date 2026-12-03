import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function writeSkill(id, fromDir, toPath) {
  const body = readFileSync(join(fromDir, 'SKILL.md'), 'utf8');
  mkdirSync(dirname(toPath), { recursive: true });
  const own = id.startsWith('idempiere-');
  const description = own ? body.match(/^description: (.+)$/m)?.[1] : null;
  let content = stripFrontmatter(body);
  if (own) {
    content = content.replace(/`((?:assets|references|scripts)\/[^`\s]+)`/g,
      (_, path) => `\`.rsc/skills/${id}/${path}\``);
    content = `Resource paths below are relative to the project root, not .cursor/rules.\n\n${content}`;
  }
  writeFileSync(toPath, `---\ndescription: ${description || `rsc skill ${id}`}\nalwaysApply: false\n---\n${content}`);
  return [toPath];
}

export function wireHook(paths, sourceMd, policy = {}) {
  const full = stripFrontmatter(readFileSync(sourceMd, 'utf8'));
  const body = policy.codeHooks === false
    ? `# rsc-suggest — always-on operations layer\n\nRead \`02-DOCS/wiki/harness/user-profile.md\` before acting. Use \`orient\` and offer missing skills through \`suggest\` only when needed.\n`
    : full;
  mkdirSync(dirname(paths.hookTarget), { recursive: true });
  writeFileSync(paths.hookTarget, `---\ndescription: rsc auto-suggest\nalwaysApply: true\n---\n${body}`);
  return [paths.hookTarget];
}

// Inverse of wireHook: the cursor detector is its own file, so just remove it.
export function unwireHook(paths) {
  if (!existsSync(paths.hookTarget)) return [];
  rmSync(paths.hookTarget, { force: true });
  return [paths.hookTarget];
}

function stripFrontmatter(md) {
  return md.replace(/^---\n[\s\S]*?\n---\n?/, '');
}
