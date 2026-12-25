import { PortfolioData } from '../types/portfolio';
import { getContrastInk, hexToRgb } from './color';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateStandaloneHtml(data: PortfolioData): string {
  const { r, g, b } = hexToRgb(data.themeColor);
  const ink = getContrastInk(data.themeColor);
  const visibleSections = data.sections.filter((s) => s.visible);

  const worksJson = JSON.stringify(data.works.items).replace(/</g, '\\u003c');

  const expHtml = data.experience.items
    .map(
      (exp, idx) => `
      <div class="exp-item ${idx % 2 === 0 ? 'left' : 'right'}">
        <div class="exp-dot"></div>
        <div class="exp-card">
          <div class="exp-period">${esc(exp.period)}</div>
          <h3 class="exp-company">${esc(exp.company)}</h3>
          <div class="exp-role">${esc(exp.role)}</div>
          <p class="exp-desc">${esc(exp.description)}</p>
        </div>
      </div>`
    )
    .join('');

  const notesHtml = data.about.notes
    .map((n) => `<div class="note-pill">${esc(n.text)}</div>`)
    .join('');

  const tagsHtml = data.contact.tags
    .map((t) => `<span class="contact-tag">${esc(t)}</span>`)
    .join('');

  const navHtml = visibleSections
    .filter((s) => s.id !== 'contact')
    .map(
      (s, i) =>
        `<a href="#${s.id}" class="nav-link ${i === 0 ? 'active' : ''}">${esc(s.label)}</a>`
    )
    .join('');

  const hasContact = visibleSections.some((s) => s.id === 'contact');

  const sectionMarkup: Record<string, string> = {
    hero: `
      <section id="hero" class="hero-section">
        <div class="hero-stage-glow"></div>
        <div class="hero-rings">
          <div class="ring ring-1"></div>
          <div class="ring ring-2"></div>
        </div>
        <div class="hero-content">
          <div class="eyebrow">${esc(data.hero.eyebrow)}</div>
          <h1 class="hero-title">${esc(data.hero.titleStart)}<span class="accent">${esc(data.hero.titleAccent)}</span></h1>
          <p class="hero-subtitle">${esc(data.hero.subtitle)}</p>
          <a href="#works" class="hero-cta">${esc(data.hero.ctaText)} →</a>
        </div>
        <a href="#about" class="hero-figure" title="查看关于我">
          <svg viewBox="0 0 120 220" width="96" height="176">
            <defs>
              <linearGradient id="figGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#1e293b"/>
                <stop offset="100%" stop-color="#05080f"/>
              </linearGradient>
            </defs>
            <ellipse cx="60" cy="208" rx="32" ry="6" fill="rgba(${r},${g},${b},0.35)"/>
            <circle cx="60" cy="34" r="16" fill="url(#figGrad)" stroke="rgba(${r},${g},${b},0.7)" stroke-width="1.5"/>
            <path d="M35 64 C35 52 85 52 85 64 L90 126 L76 128 L74 198 L62 198 L60 140 L58 198 L46 198 L44 128 L30 126 Z" fill="url(#figGrad)" stroke="rgba(${r},${g},${b},0.45)" stroke-width="1.4"/>
          </svg>
        </a>
      </section>`,
    works: `
      <section id="works" class="section works-section">
        <div class="section-head">
          <h2>${esc(data.works.title)}</h2>
          <p>${esc(data.works.subtitle)}</p>
        </div>
        <div class="carousel-stage" id="carouselStage"></div>
        <div class="player-bar">
          <button class="player-btn" id="prevWork">‹</button>
          <div class="player-meta" id="playerMeta"></div>
          <button class="player-btn" id="nextWork">›</button>
        </div>
      </section>`,
    about: `
      <section id="about" class="section about-section">
        <div class="about-grid">
          <div class="about-left">
            <div class="eyebrow">${esc(data.about.greeting)}</div>
            <h2 class="about-name">${esc(data.about.prefix)} <span class="accent">${esc(data.about.name)}</span></h2>
            <div class="about-role">${esc(data.about.occupation)}</div>
            <p class="about-bio">${esc(data.about.bio)}</p>
            <div class="about-actions">
              <a href="#works" class="btn-primary">${esc(data.about.ctaPrimary)} ↗</a>
              <a href="#contact" class="btn-ghost">${esc(data.about.ctaSecondary)}</a>
            </div>
            <div class="notes-grid">${notesHtml}</div>
          </div>
          <div class="about-right">
            <div class="avatar-frame">
              <img src="${esc(data.about.avatar)}" alt="${esc(data.about.name)}" />
              ${
                data.about.statusBadge.visible
                  ? `<div class="now-badge"><span class="now-tag">${esc(data.about.statusBadge.tag)}</span><span>${esc(data.about.statusBadge.text)}</span></div>`
                  : ''
              }
            </div>
          </div>
        </div>
      </section>`,
    experience: `
      <section id="experience" class="section exp-section">
        <div class="section-head">
          <div class="eyebrow">${esc(data.experience.eyebrow)}</div>
          <h2>${esc(data.experience.enTitle)}</h2>
          <p>${esc(data.experience.subtitle)}</p>
        </div>
        <div class="timeline">${expHtml}</div>
      </section>`,
    contact: `
      <section id="contact" class="section contact-section">
        <div class="contact-card">
          <div class="contact-left">
            <div class="eyebrow">${esc(data.contact.eyebrow)}</div>
            <h2>${esc(data.contact.headline)}</h2>
            <p>${esc(data.contact.description)}</p>
            <div class="contact-tags">${tagsHtml}</div>
            <div class="contact-phone"><span>PHONE</span><strong>${esc(data.contact.phone)}</strong></div>
          </div>
          <div class="contact-right">
            <div class="qr-box">${
              data.contact.qrCode
                ? `<img src="${esc(data.contact.qrCode)}" alt="QR" />`
                : '<span>QR CODE</span>'
            }</div>
            <div class="qr-caption">${esc(data.contact.qrCaption)}</div>
          </div>
        </div>
      </section>`,
  };

  const bodySections = visibleSections.map((s) => sectionMarkup[s.id] || '').join('\n');

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(data.about.name)} · ${esc(data.hero.titleStart + data.hero.titleAccent)}</title>
<style>
  :root {
    --theme: ${data.themeColor};
    --theme-rgb: ${r}, ${g}, ${b};
    --ink: ${ink};
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; background: #04070d; color: #f8fafc; font-family: 'Inter', 'Noto Sans SC', system-ui, sans-serif; }
  body { overflow-x: hidden; background: #04070d; }
  .top-nav { position: fixed; top: 18px; left: 24px; right: 24px; z-index: 50; display: flex; justify-content: space-between; align-items: center; pointer-events: none; }
  .nav-pills { display: flex; gap: 8px; padding: 6px; border-radius: 999px; background: rgba(10, 15, 26, 0.72); backdrop-filter: blur(16px); border: 1px solid rgba(255,255,255,0.08); pointer-events: auto; }
  .nav-link { padding: 7px 14px; border-radius: 999px; color: #94a3b8; text-decoration: none; font-size: 13px; transition: .25s; }
  .nav-link:hover, .nav-link.active { color: #fff; background: rgba(var(--theme-rgb), 0.18); border: 1px solid rgba(var(--theme-rgb), 0.45); }
  .nav-cta { pointer-events: auto; padding: 8px 18px; border-radius: 999px; background: rgba(255,255,255,0.92); color: #05080f; font-size: 13px; font-weight: 600; text-decoration: none; }
  .hero-section { position: relative; min-height: 100vh; padding: 110px 24px 60px; display: flex; flex-direction: column; align-items: center; overflow: hidden; }
  .hero-stage-glow { position: absolute; inset: 0; background: radial-gradient(ellipse 70% 45% at 50% 82%, rgba(var(--theme-rgb), 0.32), transparent 72%); pointer-events: none; }
  .hero-rings .ring { position: absolute; left: 50%; transform: translateX(-50%); border-radius: 50%; border: 1.5px solid rgba(var(--theme-rgb), 0.5); box-shadow: 0 0 36px rgba(var(--theme-rgb), 0.25); pointer-events: none; }
  .ring-1 { bottom: -160px; width: 1200px; height: 420px; }
  .ring-2 { bottom: -110px; width: 820px; height: 280px; opacity: .7; }
  .hero-content { position: relative; z-index: 4; text-align: center; max-width: 720px; }
  .eyebrow { font-size: 12px; letter-spacing: 0.38em; color: #94a3b8; text-transform: uppercase; margin-bottom: 12px; }
  .hero-title { font-size: clamp(42px, 6vw, 68px); font-weight: 800; line-height: 1.1; margin-bottom: 14px; }
  .accent { color: var(--theme); }
  .hero-subtitle { color: #cbd5e1; font-size: 15px; line-height: 1.7; margin-bottom: 24px; }
  .hero-cta { display: inline-flex; align-items: center; gap: 8px; padding: 11px 24px; border-radius: 999px; background: var(--theme); color: var(--ink); font-weight: 600; font-size: 14px; text-decoration: none; box-shadow: 0 10px 30px rgba(var(--theme-rgb), 0.35); }
  .hero-gallery { position: relative; z-index: 3; width: min(1160px, 100%); height: 340px; margin-top: 28px; display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; align-items: center; }
  .hero-card { position: relative; border-radius: 16px; overflow: hidden; border: 1px solid rgba(255,255,255,0.12); aspect-ratio: 16/10; transition: transform .35s, border-color .35s, box-shadow .35s; }
  .hero-card:hover { transform: translateY(-8px) scale(1.04); border-color: var(--theme); box-shadow: 0 18px 40px rgba(var(--theme-rgb), 0.28); }
  .hero-card img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .hero-card-label { position: absolute; left: 10px; bottom: 8px; font-size: 11px; color: #fff; background: rgba(0,0,0,0.55); padding: 3px 8px; border-radius: 999px; }
  .hero-figure { position: relative; z-index: 5; margin-top: 16px; }
  .section { padding: 100px 24px; max-width: 1120px; margin: 0 auto; }
  .section-head { text-align: center; margin-bottom: 48px; }
  .section-head h2 { font-size: clamp(30px, 4vw, 44px); font-weight: 700; margin-bottom: 10px; }
  .section-head p { color: #94a3b8; font-size: 15px; }
  .carousel-stage { display: flex; justify-content: center; align-items: center; gap: 18px; min-height: 360px; perspective: 1200px; }
  .work-card { width: 280px; border-radius: 20px; overflow: hidden; background: #0d1322; border: 1px solid rgba(255,255,255,0.1); cursor: pointer; transition: .45s cubic-bezier(.22,1,.36,1); flex-shrink: 0; }
  .work-card.active { transform: scale(1.08); border-color: var(--theme); box-shadow: 0 24px 60px rgba(var(--theme-rgb), 0.26); z-index: 3; }
  .work-card.side { opacity: 0.55; transform: scale(0.88); }
  .work-card.hidden { display: none; }
  .work-card img { width: 100%; aspect-ratio: 1/1; object-fit: cover; display: block; }
  .work-info { padding: 16px; }
  .work-info h3 { font-size: 16px; margin-bottom: 4px; }
  .work-info p { font-size: 13px; color: #94a3b8; }
  .player-bar { margin: 28px auto 0; max-width: 480px; padding: 10px 16px; border-radius: 999px; background: rgba(15,23,42,0.8); border: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .player-btn { width: 34px; height: 34px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.16); background: transparent; color: #fff; cursor: pointer; font-size: 18px; }
  .player-meta { text-align: center; flex: 1; font-size: 13px; }
  .about-grid { display: grid; grid-template-columns: 1.2fr .8fr; gap: 48px; align-items: center; }
  .about-name { font-size: clamp(32px, 4vw, 48px); margin-bottom: 8px; }
  .about-role { color: #cbd5e1; margin-bottom: 14px; font-weight: 500; }
  .about-bio { color: #94a3b8; line-height: 1.8; margin-bottom: 24px; }
  .about-actions { display: flex; gap: 12px; margin-bottom: 28px; }
  .btn-primary { padding: 10px 22px; border-radius: 999px; background: var(--theme); color: var(--ink); text-decoration: none; font-weight: 600; font-size: 14px; }
  .btn-ghost { padding: 10px 22px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.2); color: #fff; text-decoration: none; font-size: 14px; }
  .notes-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .note-pill { padding: 12px 14px; border-radius: 12px; background: rgba(var(--theme-rgb), 0.1); border: 1px solid rgba(var(--theme-rgb), 0.25); font-size: 13px; }
  .avatar-frame { position: relative; border-radius: 26px; overflow: hidden; border: 1px solid rgba(255,255,255,0.12); background: #0c1220; }
  .avatar-frame img { width: 100%; aspect-ratio: 1/1; object-fit: cover; display: block; }
  .now-badge { position: absolute; left: 16px; bottom: 16px; right: 16px; padding: 10px 14px; border-radius: 14px; background: rgba(6,10,19,0.82); backdrop-filter: blur(12px); border: 1px solid rgba(var(--theme-rgb), 0.4); display: flex; align-items: center; gap: 10px; font-size: 13px; }
  .now-tag { padding: 2px 8px; border-radius: 999px; background: var(--theme); color: var(--ink); font-weight: 700; font-size: 11px; }
  .timeline { position: relative; display: flex; flex-direction: column; gap: 24px; padding-left: 24px; border-left: 2px solid rgba(var(--theme-rgb), 0.35); }
  .exp-item { position: relative; }
  .exp-dot { position: absolute; left: -31px; top: 18px; width: 12px; height: 12px; border-radius: 50%; background: var(--theme); box-shadow: 0 0 14px var(--theme); }
  .exp-card { padding: 20px 24px; border-radius: 18px; background: rgba(15,23,42,0.65); border: 1px solid rgba(255,255,255,0.08); }
  .exp-period { color: var(--theme); font-size: 12px; font-weight: 600; margin-bottom: 6px; }
  .exp-company { font-size: 18px; margin-bottom: 4px; }
  .exp-role { color: #cbd5e1; font-size: 14px; margin-bottom: 8px; }
  .exp-desc { color: #94a3b8; font-size: 14px; line-height: 1.7; }
  .contact-card { padding: 40px; border-radius: 28px; background: linear-gradient(135deg, rgba(15,23,42,0.9), rgba(var(--theme-rgb), 0.12)); border: 1px solid rgba(255,255,255,0.1); display: grid; grid-template-columns: 1.3fr .7fr; gap: 36px; align-items: center; }
  .contact-left h2 { font-size: 30px; margin-bottom: 12px; }
  .contact-left p { color: #94a3b8; margin-bottom: 20px; line-height: 1.7; }
  .contact-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 22px; }
  .contact-tag { padding: 6px 14px; border-radius: 999px; border: 1px solid rgba(var(--theme-rgb), 0.4); font-size: 13px; }
  .contact-phone { display: flex; flex-direction: column; gap: 4px; }
  .contact-phone span { font-size: 11px; letter-spacing: .2em; color: #94a3b8; }
  .contact-phone strong { font-size: 22px; color: var(--theme); }
  .contact-right { text-align: center; }
  .qr-box { width: 170px; height: 170px; margin: 0 auto 12px; border-radius: 18px; border: 1px dashed rgba(var(--theme-rgb), 0.5); display: flex; align-items: center; justify-content: center; overflow: hidden; background: rgba(0,0,0,0.3); color: #94a3b8; font-size: 12px; }
  .qr-box img { width: 100%; height: 100%; object-fit: cover; }
  .qr-caption { font-size: 13px; color: #cbd5e1; }
  @media (max-width: 820px) {
    .about-grid, .contact-card { grid-template-columns: 1fr; }
    .hero-gallery { height: auto; }
  }
</style>
</head>
<body>
  <header class="top-nav">
    <nav class="nav-pills">${navHtml}</nav>
    ${hasContact ? '<a href="#contact" class="nav-cta">联系我 ↗</a>' : ''}
  </header>
  ${bodySections}
  <script>
    const works = ${worksJson};
    let idx = Math.min(2, Math.max(0, works.length - 1));
    const stage = document.getElementById('carouselStage');
    const meta = document.getElementById('playerMeta');
    function renderCarousel() {
      if (!stage || !works.length) return;
      stage.innerHTML = works.map((w, i) => {
        const diff = i - idx;
        const cls = diff === 0 ? 'active' : Math.abs(diff) === 1 ? 'side' : 'hidden';
        return '<div class="work-card ' + cls + '" data-i="' + i + '"><img src="' + w.cover + '" alt="" /><div class="work-info"><h3>' + w.title + '</h3><p>' + w.subtitle + '</p></div></div>';
      }).join('');
      if (meta) meta.innerHTML = '<strong>' + works[idx].title + '</strong> · ' + String(idx+1).padStart(2,'0') + ' / ' + String(works.length).padStart(2,'0');
      stage.querySelectorAll('.work-card').forEach(el => {
        el.addEventListener('click', () => { idx = Number(el.dataset.i); renderCarousel(); });
      });
    }
    document.getElementById('prevWork')?.addEventListener('click', () => { idx = (idx - 1 + works.length) % works.length; renderCarousel(); });
    document.getElementById('nextWork')?.addEventListener('click', () => { idx = (idx + 1) % works.length; renderCarousel(); });
    renderCarousel();
  </script>
</body>
</html>`;
}
