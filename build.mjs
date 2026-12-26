// Precompiles the site so the browser never runs Babel or React's dev build.
//
//   npm run build   ->  dist/app.js  (minified, React included)
//
// Commit dist/app.js with every source change. GitHub Pages serves it as is.
// The files are joined in the same order index.html used to load them, in one
// shared scope, exactly as the old <script type="text/babel"> tags behaved.
// admin.jsx is not part of the public bundle (console.html loads it itself).
import { build, transformSync } from "esbuild";
import vm from "node:vm";
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";

const ORDER = [
  "tweaks-panel", "data", "reactbits", "placeholder", "sidebar", "intro", "about",
  "gallery", "guides", "contact", "tweaks", "app",
];

const head = `
import * as React from "react";
import * as ReactDOMBase from "react-dom";
import * as ReactDOMClient from "react-dom/client";
window.React = React;
window.ReactDOM = Object.assign({}, ReactDOMBase, ReactDOMClient);
`;

// tweaks.jsx re-declares names that tweaks-panel.jsx already declares in the
// shared scope; as separate scripts it was legal, joined it is a clash.
const DUP = /^const \{ TweaksPanel, useTweaks[^\n]*\} = window;\s*$/m;
const body = ORDER.map((n) => {
  let src = readFileSync(`src/${n}.jsx`, "utf8");
  if (n === "tweaks") {
    if (!DUP.test(src)) throw new Error("tweaks.jsx: expected destructure line not found");
    src = src.replace(DUP, "");
  }
  return `\n// ---- src/${n}.jsx ----\n` + src;
}).join("\n");

mkdirSync(".build", { recursive: true });
mkdirSync("dist", { recursive: true });
writeFileSync(".build/entry.jsx", head + body);

try {
  await build({
    entryPoints: [".build/entry.jsx"],
    outfile: "dist/app.js",
    bundle: true,
    minify: true,
    format: "iife",
    target: ["es2020"],
    loader: { ".jsx": "jsx" },
    define: { "process.env.NODE_ENV": '"production"' },
    legalComments: "eof",
    absWorkingDir: process.cwd(),
  });
} finally {
  rmSync(".build", { recursive: true, force: true });
}

// Cache buster follows the file's content, so a rebuilt bundle is never
// served stale from GitHub Pages' 10-minute cache and nobody bumps it by hand.
const hash = createHash("sha1").update(readFileSync("dist/app.js")).digest("hex").slice(0, 8);
const html = readFileSync("index.html", "utf8");
const next = html.replace(/dist\/app\.js\?v=[\w]+/, `dist/app.js?v=${hash}`);
if (next === html && !html.includes(`dist/app.js?v=${hash}`)) throw new Error("index.html: dist/app.js tag not found");
writeFileSync("index.html", next);

// Category pages. Written from index.html on every build, so the styles and the
// bundle version always match. Never edit the generated files by hand.
const SITE = "https://nerosstudio.com";
const PAGES = [
  { id: "fashion-editorial", slug: "fashion-editorial", name: "Fashion Editorial",
    title: "Fashion Editorial Photography | Drew Neros",
    h1: "Fashion editorials, campaigns and covers",
    desc: "Magazine stories, campaigns and covers by Drew Neros, published in Moevir, Fienfh, GEZNO, MOB and Men Cruze. Shot in Sydney, Dubai, Bali and Moscow.",
    text: "Magazine stories, campaigns and covers, shot and retouched by Drew Neros. Published in Moevir Magazine, Fienfh Magazine, GEZNO Magazine, MOB, Men Cruze and Malvie Magazine." },
  { id: "talent", slug: "model-portraits", name: "Talent",
    title: "Model Portraits, Digitals and Agency Tests | Drew Neros",
    h1: "Model portraits, digitals and agency tests",
    desc: "Model portraits, agency digitals and test shoots by Drew Neros, a working model and photographer. Shot in Cape Town, Sydney, Dubai, Bali, Seoul and Athens.",
    text: "Portraits, agency digitals and test shoots of models by Drew Neros, who has modelled since 2015. Shot in Cape Town, Sydney, Dubai, Bali, Seoul, Athens and more." },
  { id: "ecommerce", slug: "product-photography", name: "Products",
    title: "Product Photography for Online Stores | Drew Neros",
    h1: "Product photography for online stores",
    desc: "Product photos for online stores by Drew Neros. Clean delivery, with every photo retouched in-house.",
    text: "Product photos for online stores, shot and retouched by Drew Neros." },
];
// The same photo order and descriptions the page itself uses, for the parts that
// have to exist before any script runs: preload, plain list, schema, sitemap.
const win = {};
vm.runInNewContext(transformSync(readFileSync("src/data.jsx", "utf8"), { loader: "jsx" }).code,
  { window: win, localStorage: { getItem: () => null }, console });
const photos = (id) => win.shotsFor(id).filter((s) => s.previewUrl)
  .map((s) => ({ src: s.previewUrl, alt: win.shotAlt(s), wide: (s.ah || 5) / (s.aw || 4) < 0.75 }));
const preload = (list) => {
  const lead = list[0].wide && list[1].wide;
  const sizes = lead ? "(max-width: 700px) 100vw, 50vw" : "(max-width: 700px) 50vw, (max-width: 1200px) 33vw, 22vw";
  return list.slice(0, 2).map((p) => `<link rel="preload" as="image" imagesrcset="${p.src.replace("images/", "images/sm/")} 720w, ${p.src} 1280w" imagesizes="${sizes}" fetchpriority="high">\n`).join("");
};
const esc = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
for (const p of PAGES) {
  const url = `${SITE}/${p.slug}/`;
  const pics = photos(p.id);
  let h = next;
  const swap = (re, to) => {
    if (!re.test(h)) throw new Error(`${p.slug}: nothing matches ${re}`);
    h = h.replace(re, () => to);
  };
  swap(/<meta charset="utf-8" \/>/, `<meta charset="utf-8" />\n<base href="/">`);
  swap(/<title>.*?<\/title>/, `<title>${esc(p.title)}</title>`);
  swap(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(p.desc)}">`);
  swap(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  swap(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(p.title)}">`);
  swap(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(p.desc)}">`);
  swap(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`);
  swap(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@graph": [
      { "@type": "CollectionPage", name: p.h1, description: p.desc, url, author: { "@type": "Person", "@id": `${SITE}/#drew`, name: "Drew Neros", url: `${SITE}/` },
        image: pics.map((x) => ({ "@type": "ImageObject", contentUrl: `${SITE}/${x.src}`, caption: x.alt, creditText: "Drew Neros" })) },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Neros Studio", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: p.name, item: url } ] } ] })}</script>`);
  swap(/<link rel="preload" as="font"/, `${preload(pics)}<link rel="preload" as="font"`);
  swap(/<!-- boot:[\s\S]*?<!-- \/boot -->\n/, "");
  swap(/(<main class="nojs-fallback"[^>]*>)[\s\S]*?<\/main>/, `${/<main class="nojs-fallback"[^>]*>/.exec(h)[0]}
    <h1>${esc(p.h1)}</h1>
    <p>${esc(p.text)}</p>
    <ul>${pics.map((x) => `<li><a href="/${x.src}">${esc(x.alt)}</a></li>`).join("")}</ul>
    <ul>${PAGES.filter(o => o !== p).map(o => `<li><a href="/${o.slug}/">${esc(o.h1)}</a></li>`).join("")}</ul>
    <p><a href="/">Neros Studio</a> · <a href="mailto:drew@nerosstudio.com">drew@nerosstudio.com</a></p>
  </main>`);
  swap(/<script defer src="dist\/app\.js/, `<script>window.__PAGE__=${JSON.stringify(p.id)}</script>\n<script defer src="dist/app.js`);
  mkdirSync(p.slug, { recursive: true });
  writeFileSync(`${p.slug}/index.html`, h);
}

// Each photo is listed under the page it lives on. Dates stay as written.
const map = readFileSync("sitemap.xml", "utf8").replace(/\s*<image:image>.*?<\/image:image>/g, "").replace(/(<\/lastmod>)\s*(<\/url>)/g, "$1$2");
writeFileSync("sitemap.xml", PAGES.reduce((m, p) => m.replace(
  new RegExp(`(<loc>${SITE}/${p.slug}/</loc><lastmod>[^<]*</lastmod>)`),
  (x) => x + photos(p.id).map((s) => `\n    <image:image><image:loc>${SITE}/${s.src}</image:loc></image:image>`).join("") + "\n  "), map));
console.log(`built dist/app.js (v=${hash}) and ${PAGES.length} category pages`);
