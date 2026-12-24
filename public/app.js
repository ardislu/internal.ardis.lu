// @ts-check
export {};

/**
 * @typedef {{name: string, ipv6?: string, ipv4?: string, tailscale: string, internal?: string}} Machine
 * @typedef {{name: string, abbr: string, url: string}} Provider
 * @typedef {'offline' | 'public' | 'deprecated'} Tag
 * @typedef {{name: string, subtitle: string, url: string, tags?: Tag[], quick?: number}} Service
 * @typedef {{name: string, icon?: string, items: Service[]}} Group
 * @typedef {{title: string, tailnet: string, machines: Machine[], providers: Provider[], groups: Group[]}} Config
 */

/** @param {string} selector */
function required(selector) {
  const node = document.querySelector(selector);
  if (!node) { throw new Error(`Missing element ${selector}`); }
  return node;
}

const theme = required('#theme');

/** @param {boolean} dark */
function setDarkMode(dark) {
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  theme.ariaPressed = String(dark);
}

const saved = localStorage.getItem('landing-dark');
setDarkMode(saved === null ? matchMedia('(prefers-color-scheme: dark)').matches : saved === 'true');
theme.addEventListener('click', () => {
  const dark = theme.ariaPressed !== 'true';
  setDarkMode(dark);
  localStorage.setItem('landing-dark', String(dark));
});

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {string} [text]
 * @returns {HTMLElementTagNameMap[K]}
 */
function element(tag, text = '') {
  const node = document.createElement(tag);
  if (text) { node.textContent = text; }
  return node;
}

const copyStatus = required('#copy-status');
const copyTemplate = document.querySelector('template')?.content.querySelector('button');
let clearStatus = 0;

/** @param {string} value */
function copyButton(value) {
  const button = copyTemplate?.cloneNode(true);
  if (!(button instanceof HTMLButtonElement)) { throw new Error('Missing copy button'); }
  button.ariaLabel = `Copy ${value}`;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      showCopyStatus('Copied to clipboard', button);
    }
    catch {
      showCopyStatus('Copy failed. Select the address and copy it manually.');
    }
  };
  return button;
}

/**
 * @param {string} message
 * @param {HTMLButtonElement} [button] Show a checkmark only on success.
 */
function showCopyStatus(message, button) {
  clearTimeout(clearStatus);
  document.querySelector('.copied')?.classList.remove('copied');
  button?.classList.add('copied');
  copyStatus.textContent = message;
  clearStatus = window.setTimeout(() => {
    button?.classList.remove('copied');
    copyStatus.textContent = '';
  }, 2200);
}

const mobile = matchMedia('(width <= 630px)');

const offlineButton = required('#offline-button');
const offline = required('#offline');

function updateConnection() {
  offlineButton.toggleAttribute('hidden', navigator.onLine || !mobile.matches);
  offline.toggleAttribute('popover', mobile.matches && !navigator.onLine);
  offline.toggleAttribute('hidden', navigator.onLine);
}

updateConnection();
window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
mobile.addEventListener('change', updateConnection);

/**
 * @param {'machines' | 'providers'} id
 * @param {[string, ...(string | undefined)[]][]} rows
 */
function renderReference(id, rows) {
  const table = `table[aria-labelledby="${id}"]`;
  const labels = document.querySelectorAll(`${table} th`);

  function populate() {
    const compact = mobile.matches;
    const container = required(compact ? `#mobile-${id}` : `${table} tbody`);
    for (const [name, ...values] of rows) {
      const row = element(compact ? 'details' : 'tr');
      row.append(element(compact ? 'summary' : 'td', name));
      const fields = compact ? element('dl') : row;
      for (const [index, value] of values.entries()) {
        if (compact) { fields.append(element('dt', labels.item(index + 1).textContent ?? '')); }
        const cell = element(compact ? 'dd' : 'td');
        if (id === 'providers' && index === 1 && value) {
          const link = element('a', value);
          link.href = value;
          cell.append(link);
        }
        else {
          cell.textContent = value ?? '—';
          if (id === 'machines' && value) { cell.append(copyButton(value)); }
        }
        fields.append(cell);
      }
      if (compact) { row.append(fields); }
      container.append(row);
    }
  }
  populate();
  mobile.addEventListener('change', populate, { once: true });
}

/** @param {string} id */
function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#' + id);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

/** @param {Service} item */
function serviceCard(item) {
  const link = element('a');
  link.href = item.url;
  const title = element('strong', item.name);
  for (const tag of item.tags ?? []) {
    const badge = element('span', tag);
    badge.dataset.tag = tag;
    badge.prepend(icon('tag-' + tag));
    title.append(badge);
  }
  link.append(title, element('small', item.subtitle));
  return link;
}

/** @param {Group} group */
function serviceGroup(group) {
  const section = element('section');
  const heading = element('h2', group.name);
  heading.prepend(icon(group.icon ?? 'server'));
  const cards = element('div');
  cards.append(...group.items.map(serviceCard));
  section.append(heading, cards);
  return section;
}

/** @param {Config} config */
function render({ title, tailnet, machines, providers, groups }) {
  document.title = required('h1').textContent = title;
  renderReference('machines', machines.map(m => [
    m.name, `https://${m.name}.${tailnet}`, m.ipv6, m.ipv4, m.tailscale, m.internal
  ]));
  renderReference('providers', providers.map(p => [p.name, p.abbr, p.url]));

  const quick = groups.flatMap(group => group.items)
    .filter(item => item.quick)
    .sort((a, b) => (a.quick ?? 0) - (b.quick ?? 0));
  const sections = groups.map(serviceGroup);
  if (quick.length) { sections.splice(1, 0, serviceGroup({ name: 'Quick Access', icon: 'star', items: quick })); }
  required('#groups').append(...sections);
}

try {
  const response = await fetch('config.json', { cache: 'no-cache' });
  if (!response.ok) { throw new Error(`config.json returned HTTP ${response.status}`); }
  render(await response.json());
  navigator.serviceWorker?.register('sw.js').catch(console.error);
}
catch (error) {
  required('[role="status"]').textContent = 'Could not load the directory. Check config.json and reload.';
  console.error(error);
}
