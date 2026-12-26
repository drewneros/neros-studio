/*!
Fold Send from React Bits, https://reactbits.dev
MIT + Commons Clause License Condition v1.0. Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in the
Software without restriction, including without limitation the rights to use,
copy, modify, merge, publish, and distribute the Software as part of an
application, website, or product, subject to the following conditions: the above
copyright notice and this permission notice shall be included in all copies or
substantial portions of the Software. You may not sell, sublicense, or
redistribute the components themselves, alone, in a bundle, or as a ported
version. Full text: https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md

Rewritten without React or Motion so the article pages can use it too, with a
real link underneath: no script, a middle click or reduced motion just opens it.
*/
(() => {
  const PATHS = [["M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z", "M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z", "M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z"], ["M14 18 L27.5 4.5", "M12 15 L28 10", "M11 15.5 L29 12"], ["M14 18 L14 18 L14 18", "M12 15 L9 22 L15 18", "M11 15.5 L16 22 L17 14.5"]];
  const FOLD = 480, FLY = 570, RESET = 1700, EASE = "cubic-bezier(.22,1,.36,1)";
  const nums = PATHS.map(set => set.map(d => d.match(/-?[\d.]+/g).map(Number)));
  const morph = (paths, t) => paths.forEach((p, i) => {
    const [a, b] = t < .5 ? [0, 1] : [1, 2], k = t < .5 ? t * 2 : t * 2 - 1;
    let n = 0;
    p.setAttribute("d", PATHS[i][0].replace(/-?[\d.]+/g, () => { const v = nums[i][a][n] + (nums[i][b][n] - nums[i][a][n]) * k; n++; return v.toFixed(2); }));
  });
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  async function send(btn, href){
    const bg = btn.querySelector(".fs-bg"), plane = btn.querySelector(".fs-plane"), label = btn.querySelector(".fs-label");
    const paths = [...plane.querySelectorAll("path")], W = btn.offsetWidth, H = 50, runs = [];
    const go = (el, frames, o) => { const a = el.animate(frames, { fill: "both", easing: EASE, ...o }); runs.push(a); return a; };
    btn.dataset.busy = "1";
    btn.style.width = W + "px";
    go(label, [{ width: label.offsetWidth + "px", paddingLeft: "9px", opacity: 1 }, { opacity: 0, offset: .3 }, { width: 0, paddingLeft: 0, opacity: 0 }], { duration: 320 });
    go(bg, [{ width: W + "px", borderRadius: "15px" }, { width: H + 12 + "px", borderRadius: "19px" }], { duration: 320, delay: 70 });
    go(plane, [{ transform: "none" }, { transform: "perspective(160px) scale(.86) rotate(-16deg) rotateX(58deg) rotateY(20deg)" }, { transform: "none" }], { duration: FOLD, easing: "ease-in-out" });
    go(paths[2], [{ opacity: 0 }, { opacity: .85 }], { duration: FOLD });
    const t0 = performance.now();
    (function step(now){ const t = Math.max(0, Math.min(1, (now - t0) / FOLD)); morph(paths, t * t * (3 - 2 * t)); if(t < 1) requestAnimationFrame(step); })(t0);
    await wait(FOLD);

    // Off it goes, up and out. White on the button, dark once it is over the paper.
    const X = Math.min(W * .78, H * 2.35), at = (x, y, r, rx, s, o, c, offset) => ({ transform: `translate(${x}px,${y}px) perspective(160px) rotate(${r}deg) rotateX(${rx}deg) scale(${s})`, opacity: o, color: c, offset });
    go(plane, [at(0, 0, 0, 0, 1, 1, "#fafafa", 0), at(-6, 2, 6, 23, .94, 1, "#fafafa", .18), at(X * .15, -H * .1, -6, 4, 1.1, 1, "#fafafa", .46), at(X * .57, -H * .76, -23, -24, .94, .92, "#242426", .74), at(X, -H * 2.2, -43, -55, .55, 0, "#242426", 1)], { duration: FLY, easing: "ease-in" });
    await wait(FLY);

    const done = document.createElement("span");
    done.className = "fs-done";
    done.setAttribute("role", "status");
    done.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path pathLength="1" stroke-dasharray="1" d="M5.5 16 L12.5 23 L26.5 9"/></svg>Opening';
    btn.append(done);
    go(bg, [{ width: H + 12 + "px" }, { width: "128px" }], { duration: 320 });
    go(done, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    go(done.querySelector("path"), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 320 });

    // A blocked pop-up must not lose the sale: open it in this tab instead.
    const tab = window.open(href, "_blank");
    if(tab) tab.opener = null; else window.location.href = href;

    await wait(RESET);
    runs.forEach(a => a.cancel());
    done.remove();
    paths.forEach((p, i) => p.setAttribute("d", PATHS[i][0]));
    btn.style.width = "";
    delete btn.dataset.busy;
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest && e.target.closest("a[data-buy]"), btn = link && link.querySelector(".fs");
    if(!btn || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !btn.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if(!btn.dataset.busy) send(btn, link.href);
  });
})();
