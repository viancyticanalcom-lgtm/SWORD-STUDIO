import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const humanRoot = process.argv[2];
if (!humanRoot) throw new Error('Pass the checked-out HumanForge repository path.');
const catalogPath = path.join(humanRoot, 'src/human/catalog.ts');
let catalog = readFileSync(catalogPath, 'utf8');
const oldSlot = "id.startsWith('shoes') ? 'shoes' : /hijab|amira|shayla|scarf|turban/.test(id) ? 'headwear' : /hat|fedora|cap|helmet/.test(id) ? 'hat' : 'outfit'";
const newSlot = "/_boots|_shoes|_flats|_booties|_t-bar|^shoes/.test(id) ? 'shoes' : /glasses/.test(id) ? 'headwear' : /hijab|amira|shayla|scarf|turban/.test(id) ? 'headwear' : /hat|fedora|cap|helmet|bag_on_head/.test(id) ? 'hat' : 'outfit'";
if (!catalog.includes(oldSlot)) throw new Error('Could not find HumanForge clothing slot classifier.');
catalog = catalog.replace(oldSlot, newSlot);
if (!catalog.includes("const fit: Fit = id.startsWith('female') ? 'female' : id.startsWith('male') ? 'male' : 'unisex';")) throw new Error('Could not find HumanForge clothing fit classifier.');
catalog = catalog.replace("const fit: Fit = id.startsWith('female') ? 'female' : id.startsWith('male') ? 'male' : 'unisex';", "const fit: Fit = /^female_|_female(?:_|$)/i.test(id) ? 'female' : /^male_|_male(?:_|$)/i.test(id) ? 'male' : 'unisex';");
writeFileSync(catalogPath, catalog);

const previewPath = path.join(humanRoot, 'tools/build-previews.mts');
let preview = readFileSync(previewPath, 'utf8');
const oldBranch = "if (info.slot === 'outfit') spec = { config: { ...neutral, ...base, clothes: [p.id, base.clothes[1]] }, shot: 'body', yaw: 0.3 };";
const newBranch = "if (/beard|moustache/i.test(p.id)) spec = { config: { ...neutral, ...BODY.male, clothes: [...BODY.male.clothes, p.id] }, shot: 'head', yaw: 0.3 };\n    else if (info.slot === 'outfit') spec = { config: { ...neutral, ...base, clothes: [p.id, base.clothes[1]] }, shot: 'body', yaw: 0.3 };";
if (!preview.includes(oldBranch)) throw new Error('Could not find HumanForge clothing preview branch.');
preview = preview.replace(oldBranch, newBranch);
writeFileSync(previewPath, preview);
console.log('Prepared clear head previews for facial hair and correct head/feet preview slots for accessories.');
