// Gallery: category sections with masonry layout. Header shows the name only, no photo counts.
// Clicking an image opens a fullscreen lightbox with the AI-generated alt text.

const { useState: _gus, useEffect: _gue, useMemo: _gum } = React;

function GallerySection({ tweaks }){
  return (
    <section id="work" data-screen-label="01 Work" className="section">
      {/* No eyebrow. "Work worldwide." stays the big line. The h1 under it says
          who, what and where, because search engines read the h1 and the big
          line names none of the three. */}
      <header className="work-head work-home">
        <p className="display t-display work-big">
          <span className="slide-a">Work</span> <span className="slide-b"><span className="work-city">worldwide</span>.</span>
        </p>
        <h1 className="t-body work-who">Drew Neros, fashion photographer in {STUDIO.city}</h1>
        <p className="display t-sub italic work-note">I've stood on both<br /> sides of the lens.</p>
      </header>

      <CategoryGalleries tweaks={tweaks} />
    </section>
  );
}

function CategoryGalleries({ tweaks }){
  const [openShot, setOpenShot] = _gus(null);
  const [tick, setTick] = _gus(0);

  _gue(() => {
    const onPublish = () => setTick(t => t + 1);
    window.addEventListener("dn:published", onPublish);
    return () => window.removeEventListener("dn:published", onPublish);
  }, []);

  const populated = window.CATEGORIES.filter(cat =>
    window.ALL_SHOTS.some(s => s.cat === cat.id)
  );

  if (populated.length === 0) {
    return (
      <div style={{
        padding:"80px 0", textAlign:"center",
        display:"flex", flexDirection:"column", alignItems:"center", gap:16,
      }}>
        <div className="meta" style={{color:"var(--fg-faint)"}}>No images published yet</div>
        <p className="t-body" style={{color:"var(--fg-soft)", maxWidth:"36ch", margin:0}}>
          No images published yet.
        </p>
      </div>
    );
  }

  return (
    <div style={{display:"flex", flexDirection:"column", gap:"var(--s-7)"}}>
      {populated.map((cat, idx) => (
        <CategoryBlock key={cat.id} cat={cat} idx={idx} density={tweaks.galleryDensity} onOpen={setOpenShot}/>
      ))}
      {openShot && <Lightbox {...openShot} onClose={() => setOpenShot(null)}/>}
    </div>
  );
}

// The gallery column count follows the viewport, not just the density tweak:
// 4 on a desktop, 3 on a small laptop or tablet, 2 on a phone (a photographer's grid at one
// column is too sparse; at three, phone thumbnails were ~104px).
function useGalleryCols(density){
  const base = density === "compact" ? 5 : density === "loose" ? 3 : 4;
  const pick = (w) => w <= 700 ? Math.min(base, 2) : w <= 1200 ? Math.min(base, 3) : base;
  const [cols, setCols] = _gus(() => pick(typeof window !== "undefined" ? window.innerWidth : 1440));
  _gue(() => {
    const on = () => setCols(pick(window.innerWidth));
    window.addEventListener("resize", on, { passive: true });
    return () => window.removeEventListener("resize", on);
  }, [density]);
  return cols;
}

function CategoryBlock({ cat, idx, density, onOpen }){
  const shots = window.shotsFor(cat.id, true);
  if (!shots.length) return null;
  return (
    <div className="cat-block">
      <div className="cat-head">
        <h2 className="display t-title" style={{margin:0}}><a href={cat.path}>{cat.name}</a></h2>
      </div>
      <p className="t-body measure cat-blurb">{cat.blurb}</p>
      <ShotGrid shots={shots} density={density} eager={idx === 0} drift onOpen={onOpen}/>
      <Btn href={cat.path} className="cat-all">{cat.all}</Btn>
    </div>
  );
}

// Magazine spreads are landscape and die at a third of the page, so the first
// two run side by side above the columns. Prints land slightly crooked and
// straighten as they come up; every second column drifts against the scroll.
function ShotGrid({ shots, density, eager, drift, onOpen }){
  const cols = useGalleryCols(density);
  const isWide = (s) => (s.ah || 5) / (s.aw || 4) < .75;
  const lead = shots.length > 1 && isWide(shots[0]) && isWide(shots[1]) ? shots.slice(0, 2) : [];
  const rest = shots.slice(lead.length);
  const ratios = shots.map(s => (s.ah || 5) / (s.aw || 4)).slice(lead.length);
  const ref = React.useRef(null);

  // Phones get the arrival once, by class, so no tile keeps its own GPU layer.
  _gue(() => {
    const box = ref.current;
    if(!box || !("IntersectionObserver" in window) || !window.matchMedia("(hover:none) and (prefers-reduced-motion: no-preference)").matches) return;
    const tiles = [...box.querySelectorAll(".tile")].filter(t => t.getBoundingClientRect().top > window.innerHeight);
    const io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.remove("wait"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
    tiles.forEach(t => { t.classList.add("wait"); io.observe(t); });
    return () => { io.disconnect(); tiles.forEach(t => t.classList.remove("wait")); };
  }, [cols, shots.length]);

  const tile = (s, i, sizes) => (
    <button key={s.id} className="tile" data-tilt onClick={() => onOpen({ shots, start: shots.indexOf(s) })} style={{"--tw": [-1.7, 1.3, 2, -1.1, 1.6][i % 5]}}>
      <ShotImage file={s.previewUrl ? s : null} shot={s} eager={eager && i < 3} sizes={sizes} />
    </button>
  );
  return (
    <div ref={ref} className={drift ? "shots drift" : "shots"}>
      {lead.length > 0 && <div className="shots-lead">{lead.map((s, i) => tile(s, i, "(max-width: 700px) 100vw, 50vw"))}</div>}
      <Masonry cols={cols} gap={14} ratios={ratios}>{rest.map((s, i) => tile(s, i + lead.length))}</Masonry>
    </div>
  );
}

// The pause in the middle of the scroll: one photo, edge to edge. The crosshair
// focuses on everything in it: him, each sheep, the leaves, the words. The stage keeps the photo's own shape while it
// covers the band, so the focus boxes stay on them at any screen size.
// left, top, width, height, in % of the photo. Later boxes win where they overlap.
const FULL_FOCUS = [
  [78, 14, 12.5, 25],          // leaves in the light
  [0, 64, 4, 8], [4.8, 63, 6.1, 10.8], [10.5, 62.4, 4.9, 11], [15, 64, 4.6, 9.8], [20.2, 63, 8.6, 12],
  [33.4, 62, 10.5, 12], [53.4, 57, 9.8, 15], [68.4, 53.4, 7, 14.4], [74.6, 53, 8, 16],
  [45.6, 44, 8.4, 50], [46.9, 44, 4.6, 10],   // him, then his face
];
function FocusBoxes({ at }){
  return at.map(([left, top, width, height], i) => (
    <span key={i} className="full-focus" data-crosshair-target style={{left:left+"%", top:top+"%", width:width+"%", height:height+"%"}}/>
  ));
}

function FullFrame(){
  const box = React.useRef(null);
  return (
    <section ref={box} className="full-frame" data-screen-label="Full frame" aria-label="Istanbul">
      <div className="full-stage">
        <img src="images/_-14_2.webp" alt="Man in a white tank top in a dry field, sheep grazing behind him, photographed by Drew Neros in Istanbul" loading="lazy" decoding="async" width="1600" height="900"/>
        <FocusBoxes at={FULL_FOCUS}/>
      </div>
      <p className="display t-title italic full-line"><span data-crosshair-target>I photograph people<br/>in cities I don't live in.</span></p>
      <span className="meta full-meta" data-crosshair-target>Istanbul</span>
      <Viewfinder within={box}/>
    </section>
  );
}

// One category on its own page (/fashion-editorial/, /model-portraits/,
// /product-photography/). build.mjs writes those pages from index.html and
// sets window.__PAGE__ to the category id.
function CategoryPage({ cat, tweaks }){
  const [openShot, setOpenShot] = _gus(null);
  const [city, setCity] = _gus(null);
  const all = window.shotsFor(cat.id);
  const cities = [...new Set(all.map(s => s.city).filter(Boolean))];
  const shots = city ? all.filter(s => s.city === city) : all;
  return (
    <section id="work" data-screen-label="01 Work" className="section">
      <header className="work-head">
        <p className="display t-display work-big">{cat.name}<span className="work-city">.</span></p>
        <h1 className="t-body work-who">{cat.heading}</h1>
      </header>
      <nav className="cat-tabs" aria-label="Work">
        {window.CATEGORIES.map(c => (
          <a key={c.id} href={c.path} className="display t-sub" aria-current={c.id === cat.id ? "page" : undefined}>{c.name}</a>
        ))}
      </nav>
      {cities.length > 3 && (
        <div className="city-tabs" role="group" aria-label="Filter by city">
          {[null, ...cities].map(c => (
            <button key={c || "all"} className="meta" aria-pressed={city === c} onClick={() => setCity(c)}>{c || "Everywhere"}</button>
          ))}
        </div>
      )}
      <ShotGrid key={city || "all"} shots={shots} density={tweaks.galleryDensity} eager onOpen={setOpenShot}/>
      <Btn href="/#work" back className="cat-all">Back to all work</Btn>
      {openShot && <Lightbox {...openShot} onClose={() => setOpenShot(null)}/>}
    </section>
  );
}

// `i % cols` dealt images across columns like cards, which both scrambled the
// reading order and left ragged columns whenever the aspect ratios differed.
// Placing each next image into whichever column is currently shortest keeps the
// order intact and evens the bottoms out.
function Masonry({cols=3, gap=16, ratios=[], children}){
  const arr = React.Children.toArray(children);
  const columns = Array.from({length: cols}, () => []);
  const heights = new Array(cols).fill(0);
  const tall = (i) => (ratios[i] || 1.25) + 0.05; // ratio is height per unit width
  arr.forEach((_, i) => {
    let c = 0;
    for (let k = 1; k < cols; k++) if (heights[k] < heights[c]) c = k;
    columns[c].push(i);
    heights[c] += tall(i);
  });
  // Then swap photos between columns, near the end only, while that makes the
  // bottoms more even. The first row never moves.
  const spread = (h) => { const m = h.reduce((a, b) => a + b, 0) / cols; return h.reduce((a, b) => a + (b - m) ** 2, 0); };
  for (let round = 0; round < 12; round++) {
    let best = null, now = spread(heights) - 1e-6;
    for (let a = 0; a < cols; a++) for (let b = a + 1; b < cols; b++)
      columns[a].forEach((x, ai) => columns[b].forEach((y, bi) => {
        if (!ai || !bi || Math.min(x, y) < arr.length - cols * 4) return;
        const h = heights.slice(), d = tall(y) - tall(x);
        h[a] += d; h[b] -= d;
        const v = spread(h);
        if (v < now) { now = v; best = { a, b, ai, bi, h }; }
      }));
    if (!best) break;
    const { a, b, ai, bi, h } = best;
    [columns[a][ai], columns[b][bi]] = [columns[b][bi], columns[a][ai]];
    h.forEach((v, k) => { heights[k] = v; });
  }
  return (
    <div style={{display:"grid", gridTemplateColumns:`repeat(${cols}, 1fr)`, gap}}>
      {columns.map((col, i) => (
        <div key={i} className="shots-col" style={{display:"flex", flexDirection:"column", gap}}>{col.map(i => arr[i])}</div>
      ))}
    </div>
  );
}

// Every photo of the group sits side by side in one snapping row: swipe on a
// phone, arrows or arrow keys on a computer. Only the open photo and its two
// neighbours are loaded.
function Lightbox({shots, start, onClose}){
  const row = React.useRef(null);
  const [cur, setCur] = _gus(start);
  const shot = shots[cur];
  const go = (d) => {
    const el = row.current, calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: (Math.round(el.scrollLeft / el.clientWidth) + d) * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  };
  React.useLayoutEffect(() => { row.current.scrollLeft = start * row.current.clientWidth; }, []);
  React.useEffect(() => {
    const onKey = (e) => {
      if(e.key === "Escape") onClose();
      if(e.key === "ArrowRight" || e.key === "ArrowLeft"){ e.preventDefault(); go(e.key === "ArrowRight" ? 1 : -1); }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    document.documentElement.classList.add("viewing");
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow=""; document.documentElement.classList.remove("viewing"); };
  }, []);
  // Sits on <body>: <main> slides sideways when the menu goes, and a moved
  // parent would drag a fixed child along with it.
  return ReactDOM.createPortal(
    <div role="dialog" aria-modal="true" aria-label="Photos" style={{
      position:"fixed", inset:0, zIndex:200,
      background:"rgba(8,8,7,.94)", color:"#F4F1EA",
      display:"grid", gridTemplateColumns:"minmax(0,1fr) 340px", gap:0,
      animation:"fadeIn .35s ease",
    }} className="lightbox-inner">
      <style>{`@keyframes fadeIn{from{opacity:0}to{opacity:1}}`}</style>

      {/* image side */}
      <div style={{position:"relative", minWidth:0, height:"100%", overflow:"hidden"}}>
        <div ref={row} className="lightbox-row" onScroll={(e) => {
          const el = e.currentTarget, i = Math.round(el.scrollLeft / el.clientWidth);
          if(shots[i]) setCur(i);
        }}>
          {shots.map((s, i) => (
            <div key={s.id} className="lightbox-slide" aria-hidden={i !== cur} onClick={(e) => { if(e.target === e.currentTarget) onClose(); }}>
              {Math.abs(i - cur) < 2 && <img src={s.previewUrl} alt={window.shotAlt(s)} style={{maxHeight:"90vh", maxWidth:"100%", objectFit:"contain", display:"block"}}/>}
            </div>
          ))}
        </div>
        <button onClick={onClose} className="lightbox-close-mobile meta" style={{
          position:"absolute", top:0, right:0, padding:"16px 16px 24px 32px",
          color:"rgba(255,255,255,.8)", display:"none", alignItems:"center", gap:6,
        }}>✕ Close</button>
        {cur > 0 && <button className="lightbox-arrow" style={{left:0}} aria-label="Previous photo" onClick={() => go(-1)}>←</button>}
        {cur < shots.length - 1 && <button className="lightbox-arrow" style={{right:0}} aria-label="Next photo" onClick={() => go(1)}>→</button>}
      </div>

      {/* meta side */}
      <div className="lightbox-meta" style={{
        padding:"40px 36px", borderLeft:"1px solid rgba(255,255,255,.12)",
        display:"flex", flexDirection:"column", gap:24,
      }}>
        <button onClick={onClose} className="meta" style={{
          alignSelf:"flex-end", color:"rgba(255,255,255,.7)",
          display:"flex", alignItems:"center", gap:8,
        }}>Close <span style={{fontSize:"var(--t-body)"}}>✕</span></button>

        <div className="meta" style={{color:"rgba(255,255,255,.5)"}}>{shot.code}</div>
        <h4 className="display t-sub" style={{margin:0}}>{shot.label}</h4>
        {shot.city && <div className="meta" style={{color:"rgba(255,255,255,.6)"}}>Shot in {shot.city}</div>}

      </div>
    </div>, document.body
  );
}

function Tag({label,value}){
  return (
    <div>
      <div className="meta" style={{color:"rgba(255,255,255,.45)"}}>{label}</div>
      <div style={{fontFamily:"var(--mono)", fontSize:"var(--t-body)", marginTop:4}}>{value}</div>
    </div>
  );
}

// ---------- Image analysis for alt text ----------

function _rgbToName(r,g,b){
  const max = Math.max(r,g,b), min = Math.min(r,g,b);
  const l = (max + min) / 2 / 255;
  const s = max === min ? 0 : (max - min) / (255 - Math.abs(2*max - 255));
  if (s < 0.10 || max - min < 22){
    if (l > 0.88) return "white";
    if (l > 0.65) return "light grey";
    if (l > 0.38) return "grey";
    if (l > 0.18) return "dark grey";
    return "black";
  }
  let h;
  const d = max - min;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = h * 60; if (h < 0) h += 360;
  const isDark = l < 0.30;
  const isPale = l > 0.78 && s < 0.5;
  const prefix = isDark ? "dark " : isPale ? "pale " : "";
  if (h < 12)  return prefix + "red";
  if (h < 22)  return prefix + "warm red";
  if (h < 38)  return prefix + (l < 0.45 ? "brown" : "orange");
  if (h < 52)  return prefix + (l < 0.5 ? "ochre" : "yellow");
  if (h < 70)  return prefix + "yellow";
  if (h < 95)  return prefix + (l < 0.4 ? "olive" : "yellow-green");
  if (h < 160) return prefix + "green";
  if (h < 195) return prefix + "teal";
  if (h < 230) return prefix + (l < 0.4 ? "navy" : "blue");
  if (h < 265) return prefix + "blue";
  if (h < 290) return prefix + "purple";
  if (h < 330) return prefix + "magenta";
  return prefix + "red";
}

function _loadImg(src){
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

async function analyzeImage(src){
  if (!src) return null;
  let img;
  try { img = await _loadImg(src); }
  catch(e){ return null; }
  const W = 64, H = Math.max(8, Math.round(64 * (img.naturalHeight || 64) / (img.naturalWidth || 64)));
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  try { ctx.drawImage(img, 0, 0, W, H); }
  catch(e){ return null; }

  let data;
  try { data = ctx.getImageData(0, 0, W, H).data; }
  catch(e){ return null; }

  const buckets = new Map();
  let totalBright = 0, totalSat = 0, n = 0;
  for (let i = 0; i < data.length; i += 4){
    const r = data[i], g = data[i+1], b = data[i+2];
    const max = Math.max(r,g,b), min = Math.min(r,g,b);
    totalBright += (r+g+b)/3;
    totalSat += max === 0 ? 0 : (max - min) / max;
    n++;
    const key = (r>>4) + "_" + (g>>4) + "_" + (b>>4);
    const cur = buckets.get(key) || { r:0,g:0,b:0,c:0 };
    cur.r += r; cur.g += g; cur.b += b; cur.c += 1;
    buckets.set(key, cur);
  }
  const palette = [...buckets.values()]
    .sort((a,b) => b.c - a.c)
    .slice(0, 5)
    .map(p => ({
      r: Math.round(p.r/p.c), g: Math.round(p.g/p.c), b: Math.round(p.b/p.c),
      pct: p.c / n,
      name: _rgbToName(Math.round(p.r/p.c), Math.round(p.g/p.c), Math.round(p.b/p.c)),
    }));

  const seen = new Set();
  const namedColors = [];
  for (const p of palette){
    if (seen.has(p.name)) continue;
    seen.add(p.name);
    namedColors.push({ name: p.name, pct: p.pct });
    if (namedColors.length >= 3) break;
  }

  const avgBright = totalBright / n / 255;
  const avgSat = totalSat / n;
  const monochrome = avgSat < 0.10;

  let darkX = 0, darkY = 0, darkN = 0;
  for (let y = 0; y < H; y++){
    for (let x = 0; x < W; x++){
      const i = (y * W + x) * 4;
      const l = (data[i] + data[i+1] + data[i+2]) / 3;
      if (l < avgBright * 255 * 0.7){
        darkX += x; darkY += y; darkN++;
      }
    }
  }
  let framing = "centered";
  if (darkN > 0){
    const cx = (darkX / darkN) / W;
    const cy = (darkY / darkN) / H;
    const h = cx < 0.38 ? "left" : cx > 0.62 ? "right" : "center";
    const v = cy < 0.40 ? "upper" : cy > 0.66 ? "lower" : "middle";
    framing = `${v} ${h}`;
  }

  return {
    aspect: `${img.naturalWidth || W}:${img.naturalHeight || H}`,
    colors: namedColors,
    monochrome,
    brightness: avgBright < 0.30 ? "dark" : avgBright > 0.70 ? "bright" : "mid-tone",
    framing,
  };
}

window.analyzeImage = analyzeImage;

function generateAlt(shot){
  const subjects = {
    "fashion-editorial": [
      "woman in a black dress standing against a textured wall",
      "model in tailored coat looking off to the side",
      "woman wearing layered knitwear, hands in pockets",
      "model in silk slip dress on a plain backdrop",
    ],
    "talent": [
      "woman with dark hair looking at the camera",
      "man in a white shirt, soft window light on his face",
      "model standing front-facing on a neutral seamless",
      "profile shot of a woman against a grey background",
    ],
    "ecommerce": [
      "white linen shirt photographed on a model against a plain backdrop",
      "wool coat shown from the front, buttons fastened",
      "denim jacket on a model, sleeves rolled up",
      "knit sweater displayed on a figure, cropped at the waist",
    ],
  }[shot.cat] || ["photograph"];
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sentence = pick(subjects);
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}

async function _imageToBase64(src, maxDim = 768){
  try {
    const img = await _loadImg(src);
    const w0 = img.naturalWidth || img.width;
    const h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) return null;
    const scale = Math.min(1, maxDim / Math.max(w0, h0));
    const W = Math.max(1, Math.round(w0 * scale));
    const H = Math.max(1, Math.round(h0 * scale));
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, W, H);
    const url = c.toDataURL("image/jpeg", 0.82);
    const m = /^data:([^;]+);base64,(.+)$/.exec(url);
    if (!m) return null;
    return { mediaType: m[1], data: m[2] };
  } catch (e) {
    return null;
  }
}

async function classifyImageAI(file, catIds) {
  const prompt = [
    "You are classifying photography for a professional photographer's portfolio. Look at this image carefully and assign it to exactly one category.",
    "Reply with ONLY the category id — one word/phrase, nothing else.",
    "",
    "CATEGORY DEFINITIONS:",
    "",
    "fashion-editorial",
    "  The image IS the art. High-concept, styled, magazine-worthy. Model wears curated, intentional outfits.",
    "  Dramatic lighting, editorial composition, props, or conceptual framing. Feels like a fashion spread or cover.",
    "  Could be studio or location. The styling and visual story are the point.",
    "",
    "talent",
    "  Any portrait, personal study, agency digital, casting shot, or polaroid-style test.",
    "  Includes close intimate portraits, studio headshots, model digitals, comp card shots.",
    "  The person is the subject — not selling a garment, not a fashion concept.",
    "",
    "ecommerce",
    "  A specific garment or accessory IS the product being sold. Shot to show the item for retail.",
    "  Person is a 'hanger' for the clothing — clean, consistent, often white/light background.",
    "  Functional, not artistic. Also includes product still life (no person).",
    "",
    "DECISION RULES (apply in order):",
    "1. If it's high-concept, styled, editorial, artistic fashion → fashion-editorial",
    "2. If a person is wearing clothes shown for retail sale, or is a product still life → ecommerce",
    "3. Everything else with a human subject → talent",
    "",
    "Reply with one of: fashion-editorial, talent, ecommerce",
  ].join("\n");

  if (file.previewUrl && window.claude && window.claude.complete) {
    try {
      const encoded = await _imageToBase64(file.previewUrl, 512);
      if (encoded) {
        const text = await window.claude.complete({
          messages: [{
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: encoded.mediaType, data: encoded.data } },
              { type: "text", text: prompt },
            ],
          }],
        });
        const result = String(text || "").trim().toLowerCase().replace(/[^a-z-]/g, "");
        const match = (catIds || []).find(id => result === id || result.includes(id));
        if (match) return { cat: match, confidence: 0.93 };
      }
    } catch (e) {
      console.warn("classifyImageAI API error:", e && e.message || e);
    }
  }

  // Filename heuristics fallback
  const name = (file.name || "").toLowerCase();
  const hints = [
    { words: ["editorial", "fashion", "vogue", "lookbook", "cover", "styling", "look_"], cat: "fashion-editorial" },
    { words: ["ecomm", "sku", "on-figure", "retail", "product", "bottle", "still", "tabletop"], cat: "ecommerce" },
    { words: ["model", "digital", "polaroid", "test", "casting", "comp", "portrait", "headshot", "face", "head", "lifestyle", "bts"], cat: "talent" },
  ];
  for (const { words, cat } of hints) {
    if (words.some(w => name.includes(w))) return { cat, confidence: 0.70 };
  }

  const cats = catIds || window.CATEGORIES.map(c => c.id);
  return { cat: cats[Math.floor(Math.random() * cats.length)], confidence: 0.52 };
}

window.classifyImageAI = classifyImageAI;

async function generateAltAI(fileOrShot){
  const file = fileOrShot && fileOrShot.shot ? fileOrShot : null;
  const shot = file ? file.shot : fileOrShot;
  const src = (file && file.previewUrl) || (shot && window.getShotPreviewUrl && window.getShotPreviewUrl(shot));

  const instructions = [
    "Look at the image and write one short alt-text caption.",
    "",
    "Describe ONLY what is literally visible. Cover, in order:",
    "1. Subject — if a person, say woman / man / child / group (use what the image shows).",
    "2. Main items / clothing / objects in the frame.",
    "3. Dominant colors actually present in the image.",
    "4. The overall structure: pose or placement (lying, standing, close-up), and what's in the background.",
    "",
    "Hard rules:",
    "- One sentence, 12–24 words.",
    "- Plain and factual. No mood words ('striking', 'evocative', 'cinematic', 'dreamy', 'haunting').",
    "- No interpretation of feelings. Just what's in the picture.",
    "- Do NOT start with 'A photo of', 'Image of', 'Photograph of', 'This image'. Start with the subject.",
    "- Do not mention file name, year, or aspect ratio.",
    "- No quotes, no markdown. Just the sentence.",
    "",
    "Examples of the right tone:",
    "'Woman lying on a red background wearing gold earrings and a black slip dress.'",
    "'Man in a brown wool coat standing in front of a grey brick wall, looking left.'",
    "'Pair of black leather boots placed on a white linen sheet, photographed from above.'",
  ].join("\n");

  if (src) {
    try {
      const encoded = await _imageToBase64(src, 768);
      if (encoded && window.claude && window.claude.complete) {
        const text = await window.claude.complete({
          messages: [{
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: encoded.mediaType, data: encoded.data } },
              { type: "text", text: instructions },
            ],
          }],
        });
        const clean = String(text || "").trim().replace(/^["']|["']$/g, "");
        if (clean) return clean;
      }
    } catch (e) {}
  }

  let analysis = null;
  if (src) { try { analysis = await window.analyzeImage(src); } catch(e){} }
  const cat = window.CATEGORIES.find(c => c.id === (shot && shot.cat));
  const colorLine = analysis && analysis.colors && analysis.colors.length
    ? analysis.colors.map(c => `${c.name} (${Math.round(c.pct*100)}%)`).join(", ")
    : "unknown";
  const textPrompt = [
    instructions,
    "",
    "(You cannot see the image directly. Use these sampled facts as the only source of truth.)",
    `- Dominant colors: ${colorLine}`,
    `- Tone: ${analysis ? (analysis.monochrome ? "monochrome / black-and-white" : "color") : "unknown"}`,
    `- Brightness: ${analysis ? analysis.brightness : "unknown"}`,
    `- Subject position: ${analysis ? analysis.framing : "unknown"}`,
    `- Category hint (do not mention): ${cat ? cat.name : (shot && shot.cat) || "unknown"}`,
  ].join("\n");

  try {
    if (!window.claude || !window.claude.complete) throw new Error("no claude");
    const text = await window.claude.complete(textPrompt);
    const clean = String(text || "").trim().replace(/^["']|["']$/g, "");
    if (clean) return clean;
  } catch (e) {}

  return generateAlt(shot);
}

window.useMemo = React.useMemo;
Object.assign(window, { GallerySection, generateAlt, generateAltAI, Masonry, Lightbox });
