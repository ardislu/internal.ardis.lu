import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readNames, writeNames } from '@ot-builder/io-bin-name';
import { readSfntOtf, SfntIoTableSink, writeSfntOtf } from '@ot-builder/io-bin-sfnt';
import { Blob, Face } from 'harfbuzzjs';
import subsetFont from 'subset-font';
import woff2 from 'wawoff2';

const headings = ['Machine Reference', 'Cloud Service Providers', 'Quick Access'];
const body = [
  'Machine Name HTTPS Alias Public IPv6 Public IPv4 Tailscale IP Internal IP',
  'Provider Name Abbreviation Console URL',
  'Enable JavaScript to load the directory.',
  'Could not load the directory. Check config.json and reload.',
  'Copied to clipboard',
  'Copy failed. Select the address and copy it manually.'
];
const mono = ['—'];

for (const path of ['../config.example.json', '../public/config.json']) {
  const file = new URL(path, import.meta.url);
  if (!existsSync(file)) { continue; }
  const config = JSON.parse(readFileSync(file, 'utf8'));
  headings.push(config.title);
  for (const group of config.groups) {
    headings.push(group.name);
    for (const item of group.items) {
      body.push(item.name, item.subtitle);
      for (const tag of item.tags ?? []) { body.push(tag[0].toUpperCase() + tag.slice(1)); }
    }
  }
  for (const machine of config.machines) {
    const alias = `https://${machine.name}.${config.tailnet}`;
    body.push(machine.name, alias);
    mono.push(alias, machine.ipv6, machine.ipv4, machine.tailscale, machine.internal);
  }
  for (const { name, abbr, url } of config.providers) {
    body.push(name, abbr, url);
    mono.push(abbr, url);
  }
}

async function build(filename, family, strings) {
  const source = readFileSync(new URL(filename, import.meta.url));
  const chars = [...new Set(strings.join(''))].sort();
  const subset = await subsetFont(source, chars.join(''), {
    targetFormat: 'sfnt',
    noHinting: true,
    preserveNameIds: [13, 14],
    keepFeatures: ['calt', 'ccmp', 'clig', 'kern', 'liga', 'locl', 'mark', 'mkmk', 'rlig'],
    dropTables: ['STAT']
  });
  const face = new Face(new Blob(subset));
  const supported = new Set(face.collectUnicodes());
  const missing = chars.filter(char => !supported.has(char.codePointAt(0)));
  if (missing.length) { console.warn(family, 'needs fallback for', missing); }

  // Modified faces need their own names to respect reserved font names.
  const font = readSfntOtf(subset);
  const names = readNames(font);
  for (const record of names.name.records) {
    if ([1, 3, 4].includes(record.nameID)) { record.value = family; }
    if (record.nameID === 6) { record.value = family.replaceAll(' ', ''); }
  }
  writeNames(new SfntIoTableSink(font), names);
  const output = await woff2.compress(writeSfntOtf(font));
  writeFileSync(new URL(`../public/${filename}`, import.meta.url), output);
}

await build('inter.woff2', 'Directory Sans', body);
await build('raleway.woff2', 'Directory Display', headings);
await build('source-code-pro-latin.woff2', 'Directory Mono', mono);
