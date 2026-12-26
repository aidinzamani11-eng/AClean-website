// Fills shared blocks into every page, in place.
//   <!-- @head --><!-- /@head -->                       shared <head> assets
//   <!-- @header --><!-- /@header -->                   site header + mobile menu
//   <!-- @footer --><!-- /@footer -->                   footer + mobile call bar
//   <!-- @quote-form id="x" source="Y" --><!-- /@quote-form -->   quote form
// Whatever sits between a pair is replaced, so running this twice changes nothing.
// Usage: node build.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8').replace(/\r\n/g, '\n').trimEnd();
const hash = (p) => crypto.createHash('sha1').update(fs.readFileSync(path.join(root, p))).digest('hex').slice(0, 8);
const partials = {
  // Asset URLs carry a content hash so year-long caching never serves stale files.
  head: read('partials/head.html').replace('{{css}}', hash('css/site.css')).replace('{{js}}', hash('js/site.js')),
  header: read('partials/header.html'),
  footer: read('partials/footer.html'),
  'quote-form': read('partials/quote-form.html'),
};
const SKIP = new Set(['node_modules', '.git', 'temporary screenshots', 'partials', '.claude', '.agents', 'website pictures', 'brand_assets']);

function pages(dir = root, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP.has(e.name)) pages(path.join(dir, e.name), out); }
    else if (e.name === 'index.html') out.push(path.join(dir, e.name));
  }
  return out;
}

function attrs(s) {
  const o = {};
  for (const m of s.matchAll(/(\w+)="([^"]*)"/g)) o[m[1]] = m[2];
  return o;
}

let changed = 0;
for (const file of pages()) {
  const before = fs.readFileSync(file, 'utf8');
  let html = before.replace(/\r\n/g, '\n');
  const hasQuote = /id="quote"/.test(html);
  const rel = '/' + path.relative(root, path.dirname(file)).split(path.sep).join('/');
  const here = rel === '/' ? '/' : rel + '/';

  html = html.replace(/<!-- @([\w-]+)([^>]*?)-->[\s\S]*?<!-- \/@\1 -->/g, (all, name, rest) => {
    let body = partials[name];
    if (body == null) throw new Error(`${file}: unknown block @${name}`);
    const a = attrs(rest);
    if (name === 'quote-form') {
      body = body.replaceAll('{{id}}', a.id || 'q').replaceAll('{{source}}', a.source || 'Website');
      if (a.service) body = body.replace('<form class="qform qf"', `<form class="qform qf" data-service="${a.service}"`);
    }
    if (name === 'header' || name === 'footer') {
      // Quote links stay on the page when it has its own form.
      if (hasQuote) body = body.replaceAll('href="/#quote"', 'href="#quote"');
      // Mark the current page in the nav.
      body = body.replace(`<a href="${here}">`, `<a href="${here}" aria-current="page">`);
    }
    return `<!-- @${name}${rest}-->\n${body}\n<!-- /@${name} -->`;
  });

  if (html !== before.replace(/\r\n/g, '\n')) {
    fs.writeFileSync(file, html);
    changed++;
    console.log('built', path.relative(root, file));
  }
}
console.log(changed ? `${changed} page(s) updated` : 'no changes');
