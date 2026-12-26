// About + Services + Clients marquee + FAQ.

function About() {
  return (
    <section id="about" data-screen-label="02 About" className="section">
      <div className="about-grid">
        <PortraitSlot />

        <div>
          {/* The name is the heading. It replaced an "02 — About" label sitting
              above a heading that already said the same thing. */}
          <h2 className="display t-title about-name">
            Neros<span style={{ opacity: .3, margin: "0 0.04em" }}>_</span>Studio<span style={{ opacity: .5 }}>.</span>
          </h2>

          <p className="t-body measure about-body">
            Most of my work is somewhere else, so I travel. The first few frames are usually a person being photographed. I wait for the ones after that. Small crew, short days.
          </p>
          <p className="t-body measure about-body">
            I've been a model since 2015 and I still am, with agencies in a lot of countries through my mother agency, <a href="https://www.talentmanmodels.com/talent/drewneros" target="_blank" rel="noopener noreferrer" style={{ color: "var(--fg)", textDecoration: "underline", textUnderlineOffset: 3 }}>Talentman</a> (have a look at the list, it keeps growing). So I know what a booker looks for, and I shoot for that.
          </p>

          <div className="about-stats">
            <Stat n="60+" label="Editorials" />
            <Stat n="120+" label="Campaigns" />
            <Stat n="2015" label="In the industry since" />
          </div>
        </div>
      </div>

      <Services />
      <Faq />
    </section>
  );
}

function PortraitSlot({ src }) {
  const stored = src || (() => { try { return localStorage.getItem("drew.portrait.dataurl"); } catch { return null; } })() || "images/portrait.webp";
  if (stored) {
    return (
      <div className="print" data-tilt style={{ position: "relative", aspectRatio: "4/5" }}>
        <img src={stored} srcSet={stored === "images/portrait.webp" ? "images/sm/portrait.webp 720w, images/portrait.webp 1280w" : undefined}
          sizes="(max-width: 760px) 100vw, 30vw" width="1280" height="1600" loading="lazy" decoding="async" alt="Drew Neros, portrait" style={{
          width: "100%", height: "100%", objectFit: "cover", display: "block"
        }} />
      </div>
    );
  }
  return (
    <Placeholder
      shot={{ label: "Neros Studio", code: "NS", aw: 4, ah: 5, tone: "warm", year: "" }}
      hoverable={false} />
  );
}

function Stat({ n, label }) {
  return (
    <div>
      <div className="display" style={{ fontSize: "var(--t-sub)", letterSpacing: "-0.04em", fontWeight: 500 }}>{n}</div>
      <div className="meta" style={{ marginTop: 4 }}>{label}</div>
    </div>
  );
}

function Marquee() {
  const items = [...new Set(window.CLIENTS)];
  const list = [...items, ...items];
  const roll = React.useRef(null);
  // Letters carry their own empty space (an italic L more than an S). Take it
  // away at both ends of a name, so every dot sits exactly in the middle.
  const [edge, setEdge] = React.useState({});
  React.useEffect(() => {
    const els = [...roll.current.children].slice(0, items.length);
    const measure = () => {
      const pen = document.createElement("canvas").getContext("2d"), next = {};
      els.forEach((el, i) => {
        const cs = getComputedStyle(el), name = items[i];
        pen.font = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`;
        const a = pen.measureText(name[0]), z = pen.measureText(name.at(-1));
        next[name] = [a.actualBoundingBoxLeft / 100, (z.actualBoundingBoxRight - z.width) / 100];
      });
      setEdge(next);
    };
    document.fonts ? document.fonts.ready.then(measure) : measure();
  }, []);
  // Scroll faster and the names run faster, then settle back.
  React.useEffect(() => {
    const el = roll.current;
    const anim = el && el.getAnimations && el.getAnimations()[0];
    if (!anim || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = window.scrollY, rate = 1, raf = 0;
    const tick = () => {
      const v = Math.abs(window.scrollY - last); last = window.scrollY;
      rate += (1 + Math.min(v / 6, 7) - rate) * .12;
      anim.playbackRate = rate;
      raf = v > 0 || rate > 1.02 ? requestAnimationFrame(tick) : 0;
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="marquee-wrap">
      <div className="meta marquee-label">
        Selected clients & press
      </div>
      <div ref={roll} className="marq-roll" style={{
        display: "flex", whiteSpace: "nowrap",
        animation: "marq 75s linear infinite",
        width: "max-content"
      }}>
        {list.map((c, i) => (
          <span key={i} aria-hidden={i >= items.length ? "true" : undefined} className="display marq-name" style={{
            display: "flex", alignItems: "center", letterSpacing: "-0.035em", color: "var(--fg)", fontWeight: 500,
            fontStyle: (i % items.length) % 4 === 0 ? "italic" : "normal",
            opacity: .88, marginLeft: (edge[c] ? edge[c][0] : 0) + "em"
          }}>{c}<i className="marq-dot" style={{ "--edge": (edge[c] ? edge[c][1] : 0) + "em" }}/></span>
        ))}
      </div>
      <style>{`@keyframes marq{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
    </div>
  );
}

function Services() {
  return (
    <div id="services" data-screen-label="03 Services" className="services-block">
      <h3 className="display t-title services-head">What I shoot.</h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 0 }}>
        {window.SERVICES.map((s, i) => (
          <ServiceRow key={s.id} idx={i + 1} {...s} />
        ))}
      </div>
      <Btn href="#contact" className="cat-all">Tell me about your project</Btn>
    </div>
  );
}

// The row used to animate its own padding on hover, which reflows the list.
// The indent is a transform now, so the row slides instead of shoving.
function ServiceRow({ idx, name, line }) {
  return (
    <div className="service-row">
      <span className="display t-sub service-name">{name}</span>
      <span className="service-row-desc t-body">{line}</span>
    </div>
  );
}

function Faq() {
  return (
    <div className="faq-grid">
      <div>
        <h3 className="display t-title" style={{ margin: 0 }}>
          The boring<br /><span className="italic" style={{ opacity: .7 }}>but useful</span> bits.
        </h3>
      </div>
      <div>
        {window.FAQ.map((f, i) => (
          <FaqItem key={i} {...f} />
        ))}
      </div>
    </div>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div style={{ borderBottom: "1px solid var(--line)" }}>
      <button onClick={() => setOpen(!open)} style={{
        width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "18px 0", textAlign: "left"
      }}>
        <span style={{ fontFamily: "var(--sans)", fontSize: "var(--t-lead)", fontWeight: 500, letterSpacing: "-0.01em" }}>{q}</span>
        <span style={{
          fontSize: "var(--t-lead)", transition: "transform .35s ease",
          transform: open ? "rotate(45deg)" : "rotate(0)",
          color: "var(--fg-soft)"
        }}>+</span>
      </button>
      {/* Was `maxHeight: open ? 200 : 0`, which both thrashed layout every
          frame and silently clipped any answer taller than 200px. A 0fr -> 1fr
          grid track animates to the content's real height, so a longer answer
          can never be truncated. */}
      <div className={`faq-panel${open ? " is-open" : ""}`}>
        <div className="faq-panel-inner">
          <p className="t-body measure faq-answer">{a}</p>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { About, PortraitSlot });
