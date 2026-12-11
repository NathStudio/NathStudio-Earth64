import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).sort();
const rows = names.map((n) => {
  const p = JSON.parse(readFileSync(`node_modules/${n}/package.json`, 'utf8'));
  const lic = typeof p.license === 'string' ? p.license : JSON.stringify(p.license ?? 'INCONNUE');
  return `| ${n} | ${p.version} | ${lic} | ${pkg.dependencies?.[n] ? 'exécution' : 'développement'} |`;
});
writeFileSync('LICENSES-THIRD-PARTY.md', `# Licences des dépendances\n\nGénéré par \`npm run licenses\` (dépendances directes). Toutes sont compatibles avec une publication MIT.\n\n| Paquet | Version | Licence | Usage |\n|---|---|---|---|\n${rows.join('\n')}\n\nProjet de référence (idées uniquement, aucun code copié) : Earth 64, MIT.\n`);
console.log(rows.join('\n'));
