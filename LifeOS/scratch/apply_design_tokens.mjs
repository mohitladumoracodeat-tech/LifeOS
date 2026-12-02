import fs from 'fs';
import path from 'path';

const ROOTS = [
  'D:\\MOHIT\\life-os\\LifeOS\\src\\pages',
  'D:\\MOHIT\\life-os\\LifeOS\\src\\modules',
  'D:\\MOHIT\\life-os\\LifeOS\\src\\components',
];

function walk(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results = results.concat(walk(full));
    else if (entry.name.endsWith('.jsx')) results.push(full);
  }
  return results;
}

const replacements = [
  // Hardcoded white card/surface backgrounds paired with dark mode equivalents
  [/\bbg-white\/95\s+dark:bg-dark-(?:card|surface)\/95\b/g, 'bg-card/95'],
  [/\bbg-white\/90\s+dark:bg-dark-(?:card|surface)\/90\b/g, 'bg-card/90'],
  [/\bbg-white\/85\s+dark:bg-dark-(?:card|surface)\/85\b/g, 'bg-card/85'],
  [/\bbg-white\/80\s+dark:bg-dark-(?:card|surface)\/80\b/g, 'bg-card/80'],
  [/\bbg-white\/70\s+dark:bg-dark-(?:card|surface)\/70\b/g, 'bg-card/70'],
  [/\bbg-white\/70\s+dark:bg-dark-(?:card|surface)\/60\b/g, 'bg-card/70'],
  [/\bbg-white\s+dark:bg-dark-(?:card|surface)(?:\/\d+)?\b/g, 'bg-card'],
  [/\bbg-white\/(?:95|90|85|80|70|60)\b/g, 'bg-card/90'],

  // Hardcoded slate/gray surfaces
  [/\bbg-slate-(?:50|100)(?:\/\d+)?\s+dark:bg-dark-(?:surface|card)(?:\/\d+)?\b/g, 'bg-muted/70'],
  [/\bbg-slate-(?:50|100)(?:\/\d+)?\b/g, 'bg-muted/60'],
  [/\bbg-slate-200(?:\/\d+)?\s+dark:bg-dark-(?:surface|card|elevated)(?:\/\d+)?\b/g, 'bg-muted'],
  [/\bhover:bg-slate-(?:50|100)(?:\/\d+)?\s+dark:hover:bg-dark-(?:surface|hover|card)(?:\/\d+)?\b/g, 'hover:bg-muted'],

  // Hardcoded slate text colors
  [/\btext-slate-(?:900|800)\s+dark:text-dark-text-primary\b/g, 'text-foreground'],
  [/\btext-slate-700\s+dark:text-dark-text-secondary\b/g, 'text-foreground/90'],
  [/\btext-slate-(?:600|500|400)\s+dark:text-dark-text-(?:secondary|muted)\b/g, 'text-muted-foreground'],
  [/\btext-slate-(?:900|800)\b/g, 'text-foreground'],
  [/\btext-slate-(?:600|500|400)\b/g, 'text-muted-foreground'],

  // Hardcoded slate borders
  [/\bborder-slate-(?:100|200|300)(?:\/\d+)?\s+dark:border-(?:dark-border|white\/\d+)(?:\/\d+)?\b/g, 'border-border'],
  [/\bborder-slate-(?:100|200|300)(?:\/\d+)?\b/g, 'border-border'],

  // Legacy electric / indigo / violet / purple / cyan accents -> Organic Natural primary/accent
  [/\btext-indigo-(?:500|600|400)\b/g, 'text-primary'],
  [/\bbg-indigo-(?:500|600)\b/g, 'bg-primary'],
  [/\bborder-indigo-(?:500|600)(?:\/\d+)?\b/g, 'border-primary/40'],
];

let changedFiles = 0;
let totalEdits = 0;

for (const root of ROOTS) {
  for (const file of walk(root)) {
    let content = fs.readFileSync(file, 'utf8');
    const orig = content;
    let fileEdits = 0;

    for (const [regex, replacement] of replacements) {
      content = content.replace(regex, (m) => {
        fileEdits++;
        return replacement;
      });
    }

    if (content !== orig) {
      fs.writeFileSync(file, content, 'utf8');
      changedFiles++;
      totalEdits += fileEdits;
      console.log(`Updated ${path.relative('D:\\MOHIT\\life-os\\LifeOS', file)} (${fileEdits} replacements)`);
    }
  }
}

console.log(`\nDone: ${changedFiles} files updated, ${totalEdits} total token replacements.`);
