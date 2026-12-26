// Sidebar / left rail with brand, live clock, italic statement, nav, contact.
// Renders persistently and is the spine of the editorial layout.

const { useEffect: _useEffect, useState: _useState } = React;

function useClock({ format = "24h", seconds = true, tz, city }){
  const [now, setNow] = _useState(() => new Date());
  _useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const day = now.toLocaleDateString("en-US", { weekday: "short", timeZone: tz });
  const timeOpts = { hour: "2-digit", minute: "2-digit", hour12: format === "12h", timeZone: tz };
  if(seconds) timeOpts.second = "2-digit";
  const time = now.toLocaleTimeString("en-GB", timeOpts).toUpperCase();

  return { day, time, city };
}

function Sidebar({ tweaks, setTweak, onNav, current, onOpenAdmin, slideIn = true }){
  const side = tweaks.menuSide === "right" ? "right" : "left";

  // The rail slides away once you scroll and comes back at the top. Nothing is
  // resized: <main> keeps its width and slides half a rail over, so it ends up
  // centred. (Folding used to resize the page, which moved the scroll position
  // and unfolded it again.) Hidden, it opens over the page from the edge.
  const [away, setAway] = _useState(() => window.scrollY > 200);
  const [open, setOpen] = _useState(false);
  _useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      setAway(a => a ? y > 60 : y > 200);
      if (y <= 60) setOpen(false);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  _useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("rail-away", away);
    el.classList.toggle("rail-open", open);
  }, [away, open]);
  _useEffect(() => {
    if (!open) return;
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    const out = (e) => { if (!e.target.closest(".sidebar-desktop, .rail-tab")) setOpen(false); };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", out);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", out); };
  }, [open]);

  const [isMobile, setIsMobile] = _useState(
    typeof window !== "undefined" && window.matchMedia("(max-width: 860px)").matches
  );
  const [mobileOpen, setMobileOpen] = _useState(false);

  _useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const on = () => { setIsMobile(mq.matches); if (!mq.matches) setMobileOpen(false); };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // The film strip lies on top of the rail, so crossing between them is not leaving.
  const leave = (e) => {
    const to = e.relatedTarget;
    if (!(to && to.closest && to.closest(".sidebar-desktop, .film-fixed, .rail-tab"))) setOpen(false);
  };

  // Mobile drawer: CSS (index.html, <=860px) owns the slide + width via a
  // .nav-open class on <html>. Doing it in CSS instead of inline style avoids
  // races with React re-renders and the intro's slideIn transform.
  _useEffect(() => {
    document.documentElement.classList.toggle("nav-open", mobileOpen);
    if (isMobile) document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.documentElement.classList.remove("nav-open");
      document.body.style.overflow = "";
    };
  }, [isMobile, mobileOpen]);

  // The clock and city are Drew's (STUDIO in data.jsx), never the visitor's.
  const clock = useClock({ format: tweaks.clockFormat, seconds: tweaks.clockSeconds, ...STUDIO });

  const items = [
    { id: "work",      label: "Work" },
    { id: "about",     label: "About" },
    { id: "services",  label: "Services" },
    { id: "guides",    label: "Guides" },
    { id: "contact",   label: "Contact" },
  ];

  return (
    <>
    {/* Mobile: hamburger toggle (CSS shows it only <=860px) */}
    <button
      className="mobile-menu-btn"
      aria-label={mobileOpen ? "Close menu" : "Open menu"}
      aria-expanded={mobileOpen}
      onClick={() => setMobileOpen(v => !v)}
      style={{
        position:"fixed", top:14, [side]:14, zIndex:50,
        width:44, height:44, borderRadius:15,
        display:"none", alignItems:"center", justifyContent:"center",
        gap:4, flexDirection:"column",
        background:"var(--bg)", border:"1px solid var(--line-strong)",
      }}
    >
      {[0,1,2].map(i => (
        <span key={i} style={{
          width:18, height:1.5, background:"var(--fg)",
          transition:"transform .25s ease, opacity .2s ease",
          transform: mobileOpen
            ? (i === 0 ? "translateY(5.5px) rotate(45deg)" : i === 2 ? "translateY(-5.5px) rotate(-45deg)" : "none")
            : "none",
          opacity: mobileOpen && i === 1 ? 0 : 1,
        }}/>
      ))}
    </button>

    {/* Mobile drawer backdrop */}
    {isMobile && (
      <div onClick={() => setMobileOpen(false)} style={{
        position:"fixed", inset:0, zIndex:39,
        background:"rgba(10,10,9,.4)",
        opacity: mobileOpen ? 1 : 0,
        pointerEvents: mobileOpen ? "auto" : "none",
        transition:"opacity .3s ease",
      }}/>
    )}

    <FilmEdge fixed onMouseEnter={() => away && setOpen(true)} onMouseLeave={leave}/>
    <button className="rail-tab display" aria-expanded={open} tabIndex={away && !open ? 0 : -1}
      onMouseEnter={() => setOpen(true)} onClick={() => setOpen(true)}>Menu</button>

    <aside
      className="sidebar-desktop"
      onMouseLeave={leave}
      onFocus={() => away && setOpen(true)}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      style={{
        position:"fixed", top:0, [side]:0, height:"100vh",
        width: isMobile ? "min(320px, 82vw)" : "var(--rail-w)",
        padding:"32px 36px 28px", boxSizing:"border-box",
        display:"flex", flexDirection:"column",
        background:"var(--bg) url(/paper.webp) 0 0/320px",
        borderRight: side === "left" ? "1px solid var(--line)" : "none",
        borderLeft: side === "right" ? "1px solid var(--line)" : "none",
        overflow:"hidden",
        zIndex:40,
        boxShadow: (isMobile && mobileOpen) ? "0 0 60px rgba(0,0,0,.25)" : "none",
        transform: slideIn ? "translateX(0)" : (side === "left" ? "translateX(-100%)" : "translateX(100%)"),
        transition: "transform .7s cubic-bezier(.22,.8,.2,1)",
      }}
    >
      <FilmEdge/>
      <div style={{display:"flex", flexDirection:"column", flex:"1 1 auto", minHeight:0}}>
      {/* Clock row: Drew's local time and city */}
      <div className="meta" style={{display:"flex",gap:14,alignItems:"center",justifyContent:"space-between"}}>
        <span style={{fontVariantNumeric:"tabular-nums", flexShrink:1000}}>{clock.day} <span style={{opacity:.4,margin:"0 4px"}}>·</span> <span style={{whiteSpace:"nowrap"}}>{clock.time}</span></span>
        <span style={{color:"var(--fg)", opacity:.85, textAlign:"right"}}>{clock.city}</span>
      </div>

      {/* Brand */}
      <div style={{marginTop:44}}>
        <button onClick={() => { onNav && onNav("top"); setMobileOpen(false); }} style={{textAlign:"left"}}>
          <div className="display" style={{fontSize:"clamp(30px, 2.5vw, 36px)", lineHeight:1, letterSpacing:"-0.045em", fontWeight:600}}>
            Neros<span style={{opacity:.35, margin:"0 1px"}}>_</span>Studio<span style={{opacity:.5}}>.</span>
          </div>
          <div className="meta" style={{marginTop:14}}>Photographer / Retoucher</div>
        </button>
      </div>

      {/* Italic statement */}
      <p style={{
        marginTop:36, fontFamily:"var(--serif)", fontStyle:"italic",
        fontSize:17, lineHeight:1.35, color:"var(--fg-soft)", maxWidth:"24ch",
        margin:"36px 0 0",
      }}>
        Portraits, editorials<br/>and agency digitals.
      </p>

      {/* Nav */}
      <nav style={{marginTop:36, display:"flex", flexDirection:"column", gap:4}}>
        {items.map((it) => {
          const active = current === it.id;
          return (
            <button key={it.id} className="rail-link"
              onClick={() => { onNav && onNav(it.id); setMobileOpen(false); }}
              style={{
                display:"flex", alignItems:"center", gap:14,
                padding:"6px 0",
                color:"var(--fg)",
                textAlign:"left",
                opacity: active ? 1 : .85,
                transition:"opacity .2s",
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
              onMouseLeave={(e) => e.currentTarget.style.opacity = active ? 1 : .85}
            >
              <span style={{
                fontFamily:"var(--sans)", fontSize:18, fontWeight:500, letterSpacing:"-0.02em",
              }}>{it.label}</span>
              <span style={{
                marginLeft:"auto",
                transition:"transform .35s ease, opacity .35s ease",
                transform: active ? "translateX(0)" : "translateX(-6px)",
                opacity: active ? 1 : 0,
                width:14, height:1, background:"currentColor", alignSelf:"center",
              }} aria-hidden="true"/>
            </button>
          );
        })}
      </nav>

      <div style={{marginTop:"auto", display:"flex", flexDirection:"column", gap:18}}>
        {/* Status pill */}
        <div className="meta" style={{display:"flex",alignItems:"baseline",gap:8,color:"var(--fg-soft)"}}>
          <span className="dot" style={{flex:"none",width:7,height:7,borderRadius:999,background:"var(--film-olive)"}}/>
          <span>{STUDIO.status.map(l => <span key={l} style={{display:"block"}}>{l}</span>)}</span>
        </div>
        <a href="https://www.instagram.com/drewnerosph/" target="_blank" rel="noopener noreferrer"
          aria-label="Instagram, @drewnerosph" className="meta"
          style={{display:"inline-flex", alignItems:"center", gap:10, color:"var(--fg-soft)", alignSelf:"flex-start"}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5"/>
            <circle cx="12" cy="12" r="4"/>
            <circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>
          </svg>
          <span>@drewnerosph</span>
        </a>
      </div>
      </div>
    </aside>
    </>
  );
}

// The edge of a roll of film down the outside of the rail. It winds on as the
// page scrolls (CSS scroll timeline in index.html, still where unsupported).
function FilmEdge({ fixed, ...rest }){
  return (
    <div className={fixed ? "film-edge film-fixed" : "film-edge"} aria-hidden="true" {...rest}>
      <div className="film-roll">
        {Array.from({ length: 72 }, (_, i) => (
          <span key={i} className="film-frame"><i/><i/><i/><b>{(i >> 1) + 1}{i % 2 ? "A" : ""}</b></span>
        ))}
      </div>
    </div>
  );
}

Object.assign(window, { Sidebar, useClock });
