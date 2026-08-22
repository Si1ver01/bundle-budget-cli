import { access, readFile } from 'node:fs/promises';
const files = [
  'README.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'CHANGELOG.md',
  'RELEASE_NOTES.md',
  'docs/api.md',
  'docs/configuration.md',
  'docs/architecture.md',
  'docs/ci.md',
  'docs/privacy.md',
  'docs/troubleshooting.md',
  'examples/basic/budget.config.json',
];
for (const file of files) await access(file);
const readme = await readFile('README.md', 'utf8');
for (const token of ['bundle-budget', 'maxBytes', 'npm run verify'])
  if (!readme.includes(token)) throw new Error(`DOCS_RULE_FAILED:${token}`);
console.log(
  JSON.stringify({ level: 'INFO', message: 'documentation checks passed', pages: files.length }),
);
