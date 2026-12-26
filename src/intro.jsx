// Cinematic intro / loading sequence.
//
// Timeline:
//   0.0s  the photo, straight from the HTML
//   0.2s  "Look closer." rises in, centered, no sidebar
//   1.0s  "Scroll to enter" hint, and scroll / click fades to the site

const { useState: _is, useEffect: _ie, useRef: _ir } = React;

const INTRO_FOCUS = [
  [28, 59, 45, 30],  // shoulder
  [17, 36, 24, 22],  // wrist
  [71, 8, 29, 44],   // hair
  [51, 2, 27, 16],   // fingers
  [36, 14, 32, 26],  // hand
  [67, 41, 19, 9],   // ear
];

function Intro({ tweaks, onDone }){
  // phase: "image" → "text" → "ready" → "exit"
  const [phase, setPhase] = _is("image");
  const box = _ir(null);

  // The photo is already on screen: index.html draws it (.boot) before this
  // script arrives. Once ours is decoded on top of it, the first one goes.
  _ie(() => {
    const boot = document.querySelector(".boot");
    const done = () => boot && boot.remove();
    const im = box.current.querySelector("img");
    (im.decode ? im.decode() : Promise.resolve()).then(done, done);
    const ts = [
      setTimeout(done, 3000),
      setTimeout(() => setPhase("text"), 150),
      setTimeout(() => setPhase("ready"), 1000),
    ];
    return () => ts.forEach(clearTimeout);
  }, []);

  // .intro (set in index.html) keeps the page behind black and hidden on phones.
  _ie(() => {
    if (phase === "exit") document.documentElement.classList.remove("intro");
  }, [phase]);

  const doExit = _ir(null);
  _ie(() => {
    doExit.current = () => {
      setPhase(p => {
        if (p !== "ready") return p;
        setTimeout(onDone, 850);
        return "exit";
      });
    };
  });

  _ie(() => {
    if (phase !== "ready") return;
    const fn = () => doExit.current && doExit.current();
    window.addEventListener("wheel",    fn, { once: true, passive: true });
    window.addEventListener("touchmove",fn, { once: true, passive: true });
    window.addEventListener("keydown",  fn, { once: true });
    return () => {
      window.removeEventListener("wheel",    fn);
      window.removeEventListener("touchmove",fn);
      window.removeEventListener("keydown",  fn);
    };
  }, [phase]);

  const textVis = phase === "text" || phase === "ready" || phase === "exit";
  const hintVis = phase === "ready";
  const isExit  = phase === "exit";

  return (
    <div
      ref={box}
      onClick={() => doExit.current && doExit.current()}
      style={{
        position:"fixed", inset:0, zIndex:500,
        overflow:"hidden",
        background:"#0c0c0a",
        /* Exit is a cross-fade, not a slide. The old translateY(-100%) revealed
           the top of <main> before its content — a white band beside the fixed
           rail — for the length of the animation. The gallery is already
           rendered behind this at full opacity, so fading out just shows it. */
        opacity: isExit ? 0 : 1,
        transform: isExit ? "scale(1.04)" : "scale(1)",
        transition: isExit
          ? "opacity .7s ease, transform 1.1s cubic-bezier(.4,0,.2,1)"
          : "none",
        pointerEvents: isExit ? "none" : "auto",
        cursor: phase === "ready" ? "n-resize" : "default",
      }}
    >
      {/* The photo and its focus boxes share one shape, so the boxes stay on the
          hand, the ear and the shoulder at any screen size. */}
      <div className="intro-stage">
        <picture>
          <source media="(max-width:760px)" srcSet="images/sm/hero_bw.webp"/>
          <img src="images/hero_bw.webp" width="1067" height="1600" alt="" decoding="sync"/>
        </picture>
        <FocusBoxes at={INTRO_FOCUS}/>
      </div>
      <div className="intro-shade"/>

      {/* Film strip top */}
      <div style={{
        position:"absolute", top:0, left:0, right:0, height:44, background:"#000",
                display:"flex", alignItems:"center",
      }}>
        <div className="meta" style={{
          width:"100%", padding:"0 36px",
          display:"flex", justifyContent:"space-between",
          color:"rgba(255,255,255,.5)",
          opacity: textVis ? 1 : 0, transition:"opacity .8s ease",
        }}>
          <span data-crosshair-target>NEROS STUDIO</span>
          <span data-crosshair-target>EST. 2021</span>
        </div>
      </div>

      {/* Film strip bottom */}
      <div style={{
        position:"absolute", bottom:0, left:0, right:0, height:44, background:"#000",
                display:"flex", alignItems:"center",
      }}>
        <div className="meta" style={{
          width:"100%", padding:"0 36px",
          display:"flex", justifyContent:"space-between",
          color:"rgba(255,255,255,.5)",
          opacity: textVis ? 1 : 0, transition:"opacity .8s ease",
        }}>
          <span data-crosshair-target>Photographer / Retoucher</span>
          <span data-crosshair-target>Portfolio 2026</span>
        </div>
      </div>

      {/* "Look closer." — stays perfectly centered throughout */}
      <div style={{
        position:"absolute", inset:0,
        display:"flex", alignItems:"center", justifyContent:"center",
        pointerEvents:"none",
      }}>
        <div role="presentation" data-crosshair-target className="display italic" style={{
          pointerEvents:"auto",
          margin:0,
          fontSize:"clamp(40px, 12vw, 216px)",
          color:"#F4F1EA",
          fontWeight:500,
          letterSpacing:"-0.05em",
          lineHeight:.9,
          textShadow:"0 2px 40px rgba(0,0,0,.4)",
          whiteSpace:"nowrap",
          opacity: textVis ? 1 : 0,
          transform: textVis ? "translateY(0)" : "translateY(18px)",
          transition:"opacity .9s ease, transform .9s cubic-bezier(.2,.7,.2,1)",
          transitionDelay: textVis ? ".15s" : "0s",
        }}>
          Look closer<span style={{fontStyle:"normal"}}>.</span>
        </div>
      </div>

      <Viewfinder within={box}/>

      {/* Scroll hint */}
      <div style={{
        position:"absolute", bottom:60, left:"50%", transform:"translateX(-50%)",
        display:"flex", flexDirection:"column", alignItems:"center", gap:10,
        opacity: hintVis ? 1 : 0,
        transition:"opacity .7s ease",
        pointerEvents:"none",
      }}>
        <span className="meta" style={{color:"rgba(255,255,255,.55)", letterSpacing:".1em"}}>
          Scroll to enter
        </span>
        <div style={{width:1, height:32, background:"rgba(255,255,255,.35)"}}/>
      </div>
    </div>
  );
}

Object.assign(window, { Intro });
