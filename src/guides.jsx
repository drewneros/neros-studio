// Guides: the three Gumroad PDFs plus the bundle. Bundle leads, singles follow.

const GUIDES_BUNDLE = {
  name: "Model Starter Pack",
  line: "What to shoot, what to send, and what to do when the door opens.",
  price: "$24",
  was: "$30",
  img: "images/guides/starter-pack.webp",
  href: "https://drewneros.gumroad.com/l/Model_Starter_Pack",
};

const GUIDES = [
  {
    id: "digitals",
    name: "Model Digitals Guide",
    line: "How to shoot digitals at home that don't get skipped in the first few seconds.",
    pages: 13, price: "$9",
    img: "images/guides/digitals-guide.webp",
    href: "https://drewneros.gumroad.com/l/Model_Digitals_Guide",
  },
  {
    id: "no-reply",
    name: "No Reply",
    line: "Grade your own photos before an agency does. The three emails are already written.",
    pages: 10, price: "$12",
    img: "images/guides/no-reply.webp",
    href: "https://drewneros.gumroad.com/l/no-reply",
  },
  {
    id: "casting",
    name: "Casting Survival Kit",
    line: "What the other side of the table is looking at, and why someone else gets picked.",
    pages: 12, price: "$9",
    img: "images/guides/casting-kit.webp",
    href: "https://drewneros.gumroad.com/l/Casting_kit",
  },
];

// Teasers. The hook sells the question, the article raises it, the PDF answers
// it. Never put the answer in either. `title` stays as the searched phrase.
const GUIDE_READS = [
  { href: "/model-digitals-at-home/", hook: "Your phone is changing your face.", title: "How to take model digitals at home" },
  { href: "/how-long-do-modeling-agencies-take-to-respond/", hook: "An agent checks four things. Your face isn't first.", title: "How long do modeling agencies take to respond?" },
  { href: "/what-to-wear-to-a-model-casting/", hook: "Twenty called. Three kept.", title: "What to wear to a model casting" },
];

// The buy button. The link around it carries data-buy, and buy.js plays the fold
// and opens Gumroad. The same markup sits in the three article pages.
function BuyBtn({ children }) {
  return (
    <span className="fs">
      <span className="fs-bg" />
      <svg className="fs-plane" viewBox="0 0 32 32" aria-hidden="true"><path d="M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z"/><path d="M14 18 L27.5 4.5"/><path d="M14 18 L14 18 L14 18"/></svg>
      <span className="fs-label">{children}</span>
    </span>
  );
}

function Guides() {
  const b = GUIDES_BUNDLE;
  return (
    <section id="guides" data-screen-label="04 Guides" className="section">
      <div className="guides-head">
        <h2 className="display t-title" style={{ margin: 0 }}>
          Guides for models.<br />
          <span className="italic">I still am one.</span>
        </h2>
        <span className="meta guides-count">PDF · Instant download</span>
      </div>

      <a href={b.href} target="_blank" rel="noopener noreferrer" data-buy className="guide-bundle grid-2col">
        <div className="guide-img print" data-tilt>
          <img src={b.img} alt="Model Starter Pack cover" loading="lazy" decoding="async" width="900" height="900" />
        </div>
        <div className="guide-bundle-body">
          <span className="meta" style={{ color: "var(--film-red)" }}>Bundle · 3 guides</span>
          <h3 className="display t-sub guide-name" style={{ margin: "var(--s-2) 0 var(--s-2)" }}>{b.name}</h3>
          <p className="t-body measure" style={{ color: "var(--fg-soft)", margin: "0 0 var(--s-4)" }}>{b.line}</p>
          <div className="guide-buy-row">
            <span className="display t-sub" style={{ fontWeight: 500 }}>{b.price}</span>
            <span className="meta" style={{ color: "var(--fg-faint)" }}><s>{b.was}</s> separately</span>
          </div>
          <BuyBtn>Get the pack</BuyBtn>
        </div>
      </a>

      <div className="guides-grid">
        {GUIDES.map(g => <GuideCard key={g.id} {...g} />)}
      </div>

      <div className="guides-reads">
        <h3 className="display t-title guides-reads-head">
          Agencies stay quiet.<br />I don't.
        </h3>
        {GUIDE_READS.map(r => (
          <a key={r.href} href={r.href} className="service-row guide-read">
            <span>
              <span className="display t-sub service-name guide-read-hook">{r.hook}</span>
              <span className="t-body guide-read-title">{r.title}</span>
            </span>
            <span className="meta guide-read-go">Read the start <span aria-hidden="true">→</span></span>
          </a>
        ))}
      </div>
    </section>
  );
}

function GuideCard({ name, line, pages, price, img, href }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" data-buy className="guide-card">
      <div className="guide-img print" data-tilt>
        <img src={img} alt={`${name} cover`} loading="lazy" decoding="async" width="900" height="900" />
      </div>
      <div className="guide-card-meta meta">
        <span>{pages} pages</span>
        <span style={{ color: "var(--fg)" }}>{price}</span>
      </div>
      <h3 className="display t-sub guide-name" style={{ margin: "var(--s-1) 0 var(--s-1)" }}>{name}</h3>
      <p className="t-body" style={{ color: "var(--fg-soft)", margin: "0 0 var(--s-2)" }}>{line}</p>
      <BuyBtn>Get the guide</BuyBtn>
    </a>
  );
}

Object.assign(window, { Guides });
