const THEME_KEY = "photos_theme";
const PAGE = document.body.dataset.page || "home";   // home | gallery | about | contact
const PAGE_BASE = PAGE === "gallery" ? "" : "gallery.html";   // where album links point
let albums = [];
let activeTag = "All";
let cur = null;      // album open in the viewer
let idx = 0;         // slide shown
let homeY = 0;
let shown = 0;       // previously shown slide
let viewerReturnFocus = null;

/* ---------- Navbar and footer (same on every page) ---------- */
const NAV_LINKS = [["home", "index.html", "Home"], ["gallery", "gallery.html", "Gallery"], ["about", "about.html", "About"], ["contact", "contact.html", "Contact"]];
const THEME_BTN = `<button id="theme-btn" class="icon-btn" type="button" aria-label="Switch theme" onclick="toggleTheme()"><svg class="i-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="i-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button>`;
function toggleMenu() {
  const nav = document.getElementById("site-nav");
  const open = nav.classList.toggle("open");
  document.getElementById("menu-btn").setAttribute("aria-expanded", open);
}
(() => {
  const links = NAV_LINKS.map(([id, href, label]) =>
    `<a href="${href}"${id === PAGE ? ' class="on" aria-current="page"' : ""}>${label}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `
    <header class="site-nav" id="site-nav">
      <div class="nav-inner">
        <a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true">${SITE_HANDLE[0].toUpperCase()}</span>${SITE_HANDLE}</a>
        <nav class="nav-links" aria-label="Main">${links}</nav>
        ${THEME_BTN}
        <button id="menu-btn" class="icon-btn menu-btn" type="button" aria-label="Menu" aria-expanded="false" onclick="toggleMenu()"><span></span><span></span><span></span></button>
      </div>
    </header>`);
  document.body.insertAdjacentHTML("beforeend", `
    <footer class="site-footer">
      <div class="foot-inner">
        <a class="foot-name" href="index.html">${SITE_HANDLE}</a>
        <nav class="foot-links" aria-label="Footer navigation">${links.replace(/ class="on" aria-current="page"/, "")}</nav>
        <nav class="foot-social" aria-label="Social links">
          <a href="mailto:${CONTACT.email}" aria-label="Email">Email</a>
          <a href="${CONTACT.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="${CONTACT.github}" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="https://www.instagram.com/${CONTACT.instagram.replace(/^@/, "")}/" target="_blank" rel="noopener noreferrer">Instagram</a>
        </nav>
        <a class="to-top" href="#top" onclick="window.scrollTo({top:0,behavior:'smooth'});return false">↑ Top</a>
      </div>
      <p class="foot-meta">© ${new Date().getFullYear()} ${SITE_HANDLE} <span aria-hidden="true">·</span> Photographs taken and shared by me.</p>
    </footer>`);
})();

/* ---------- Theme ---------- */
function toggleTheme() {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.classList.add("theming");
  document.documentElement.setAttribute("data-theme", next);
  setTimeout(() => document.documentElement.classList.remove("theming"), 500);
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
}

/* ---------- Helpers ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function imgUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  const base = IMAGE_REPO_BASE_URL.endsWith("/") ? IMAGE_REPO_BASE_URL : IMAGE_REPO_BASE_URL + "/";
  return base + path.replace(/^\//, "");
}

/* ---------- Watermark ----------
   Each photo is drawn onto a canvas with WATERMARK_TEXT in the top-left corner, so saving
   the image from the page also saves the watermark. If the host blocks canvas
   access (no CORS), we fall back to a CSS overlay in the same spot. */
const wmCache = new Map();
function watermarked(url, max = 1600) {
  const key = url + "|" + max;
  if (wmCache.has(key)) return wmCache.get(key);
  const p = new Promise(resolve => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      try {
        const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(im.naturalWidth * s);
        c.height = Math.round(im.naturalHeight * s);
        const g = c.getContext("2d");
        g.drawImage(im, 0, 0, c.width, c.height);
        g.font = `600 ${Math.round(c.width * WATERMARK_SIZE)}px Georgia, serif`;
        g.textAlign = "left";
        g.textBaseline = "top";
        g.shadowColor = "rgba(0,0,0,.45)";
        g.shadowBlur = c.width * 0.012;
        g.fillStyle = `rgba(255,255,255,${WATERMARK_OPACITY})`;
        const pad = Math.round(c.width * WATERMARK_MARGIN);
        g.fillText(WATERMARK_TEXT, pad, pad);   // top-left corner
        c.toBlob(b => resolve({ src: URL.createObjectURL(b), baked: true }), "image/jpeg", 0.92);
      } catch (e) { resolve({ src: url, baked: false }); }
    };
    im.onerror = () => resolve({ src: url, baked: false });
    im.src = url;
  });
  wmCache.set(key, p);
  return p;
}

// Put a watermarked photo into an <img>. The holder stays in its placeholder state
// until the final image has loaded; failed sources get a readable fallback.
function fillImage(img, holder, path, max, shape = true) {
  const url = imgUrl(path);
  holder.classList.add("loading");
  img.classList.remove("is-loaded");
  img.loading = "lazy";
  img.decoding = "async";
  let settled = false;

  const unavailable = () => {
    if (settled) return;
    settled = true;
    holder.classList.remove("loading");
    holder.classList.add("image-unavailable");
    holder.setAttribute("data-image-state", "unavailable");
    if (!holder.querySelector(".image-fallback")) {
      const note = document.createElement("span");
      note.className = "image-fallback";
      note.textContent = "Photograph unavailable";
      holder.appendChild(note);
    }
  };

  img.onload = () => {
    if (settled) return;
    settled = true;
    if (shape && img.naturalWidth && img.naturalHeight) {
      holder.style.setProperty("--r", (img.naturalWidth / img.naturalHeight).toFixed(4));
    }
    holder.classList.remove("loading", "image-unavailable");
    holder.removeAttribute("data-image-state");
    const note = holder.querySelector(".image-fallback");
    if (note) note.remove();
    img.classList.add("is-loaded");
  };
  img.onerror = unavailable;

  watermarked(url, max).then(r => {
    if (!r.src) return unavailable();
    if (!r.baked) { holder.dataset.wm = WATERMARK_TEXT; holder.classList.add("wm-fallback"); }
    img.src = r.src;
  }).catch(unavailable);
}

// Start gallery image work only as tiles approach the viewport.
const imageObserver = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const tile = entry.target;
      imageObserver.unobserve(tile);
      const img = tile.querySelector("img");
      fillImage(img, tile, tile.dataset.imageSrc, 1600);
      delete tile.dataset.imageSrc;
    }), { rootMargin: "280px 0px" })
  : null;

function observeTile(tile, path) {
  tile.dataset.imageSrc = path;
  if (imageObserver) imageObserver.observe(tile);
  else {
    fillImage(tile.querySelector("img"), tile, path, 1600);
    delete tile.dataset.imageSrc;
  }
}

/* ---------- Loading ---------- */
function loadScript(src) {
  return new Promise(resolve => {
    const s = document.createElement("script");
    s.src = src; s.async = false;
    s.onload = resolve;
    s.onerror = () => { console.error(`Could not load ${src}. Check the name in photos/manifest.js.`); resolve(); };
    document.head.appendChild(s);
  });
}

async function loadAlbums() {
  await Promise.all(ALBUM_FILES.map(n => loadScript(`photos/${n}.js`)));
  const t = a => { const v = Date.parse(a.date); return Number.isNaN(v) ? 0 : v; };
  albums = [...ALBUMS].sort((a, b) => t(b) - t(a));
}

/* ---------- Front page ---------- */
function initProfile() {
  const set = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  set("handle", SITE_HANDLE);
  set("bio", SITE_BIO);
  const photoCount = albums.reduce((n, a) => n + a.photos.length, 0);
  set("counts", `${photoCount} photos in ${albums.length} albums`);

  const chips = document.getElementById("chips");
  if (!chips) return;   // only the Gallery page has tabs
  const tags = ["All", ...new Set(albums.flatMap(a => a.tags || []))];
  const n = t => t === "All" ? albums.length : albums.filter(a => (a.tags || []).includes(t)).length;
  chips.innerHTML = tags.map(t =>
    `<button type="button" class="chip${t === "All" ? " on" : ""}" data-tag="${esc(t)}">${esc(t)}<small>${n(t)}</small></button>`).join("");
  chips.addEventListener("click", e => {
    const b = e.target.closest(".chip");
    if (!b) return;
    activeTag = b.dataset.tag;
    chips.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c === b));
    renderGrid();
  });
}

function renderGrid(limit = 0) {
  let list = activeTag === "All" ? albums : albums.filter(a => (a.tags || []).includes(activeTag));
  if (limit) list = list.slice(0, limit);
  const grid = document.getElementById("grid");
  if (!grid) return;
  const empty = document.getElementById("empty");
  if (empty) empty.hidden = list.length > 0;
  grid.innerHTML = list.map((a, i) => `
    <a class="tile loading" style="--i:${Math.min(i, 14)}" href="${PAGE_BASE}#${encodeURIComponent(a.id)}" aria-label="${esc(a.title)}">
      <img alt="${esc(a.title)}" />
      ${a.photos.length > 1 ? `<span class="badge" aria-label="${a.photos.length} photos">⧉ ${a.photos.length}</span>` : ""}
      <span class="tile-title">${esc(a.title)}</span>
    </a>`).join("");
  grid.querySelectorAll(".tile").forEach((tile, i) => observeTile(tile, list[i].photos[0].src));
}

/* Gentle 3D tilt on tiles (mouse only) */
(() => {
  const grid = document.getElementById("grid");
  if (!grid) return;
  grid.addEventListener("pointermove", e => {
    const t = e.target.closest(".tile");
    if (!t || e.pointerType !== "mouse") return;
    const r = t.getBoundingClientRect();
    t.style.setProperty("--rx", (((e.clientX - r.left) / r.width - .5) * 6).toFixed(2) + "deg");
    t.style.setProperty("--ry", (-((e.clientY - r.top) / r.height - .5) * 6).toFixed(2) + "deg");
  });
  grid.addEventListener("pointerout", e => {
    const t = e.target.closest(".tile");
    if (t) { t.style.removeProperty("--rx"); t.style.removeProperty("--ry"); }
  });
})();

/* ---------- Viewer ---------- */
function row(label, value) { return value ? `<div class="row"><dt>${label}</dt><dd>${esc(value)}</dd></div>` : ""; }

/* ---------- Mixed-ratio carousel ---------- */
const MIN_RATIO = 3 / 4, MAX_RATIO = 1.91;

// One box for the whole album: the tallest photo decides, within the limits.
function shapeCarousel(a) {
  const stage = document.getElementById("stage");
  let tallest = Infinity;
  stage.style.removeProperty("--r");
  a.photos.forEach(p => {
    const probe = new Image();
    probe.crossOrigin = "anonymous";   // same request type as the watermark loader, so it's cached
    probe.onload = () => {
      if (cur !== a) return;           // another album was opened meanwhile
      tallest = Math.min(tallest, probe.naturalWidth / probe.naturalHeight);
      stage.style.setProperty("--r", Math.min(MAX_RATIO, Math.max(MIN_RATIO, tallest)));
    };
    probe.src = imgUrl(p.src);
  });
}

function buildSlides(a) {
  const track = document.getElementById("track");
  track.innerHTML = a.photos.map(p => `<div class="slide"><img alt="${esc(p.title || a.title)}" draggable="false" /></div>`).join("");
  shapeCarousel(a);
}

// Show slide `idx`, loading it and its two neighbours.
function showSlide(animate) {
  const track = document.getElementById("track");
  [idx, idx + 1, idx - 1].forEach(i => {
    const slide = track.children[i];
    if (!slide || slide.dataset.filled) return;
    slide.dataset.filled = "1";
    fillImage(slide.querySelector("img"), slide, cur.photos[i].src, 2048, false);
  });
  track.style.transition = animate ? "" : "none";
  track.style.transform = `translateX(${-100 * idx}%)`;
}

function renderSlide() {
  const a = cur, p = a.photos[idx];
  const stage = document.getElementById("stage");
  // Slide for neighbouring photos; jump straight there for longer moves
  const fresh = document.getElementById("track").dataset.album !== a.id;
  if (fresh) { document.getElementById("track").dataset.album = a.id; buildSlides(a); }
  showSlide(!fresh && Math.abs(idx - shown) === 1);
  shown = idx;

  const many = a.photos.length > 1;
  stage.classList.toggle("single", !many);
  const dotsEl = document.getElementById("dots");
  dotsEl.classList.toggle("counter", a.photos.length > 12);
  dotsEl.innerHTML = a.photos.length > 12 ? `<span>${idx + 1} / ${a.photos.length}</span>` : many
    ? a.photos.map((_, i) => `<button type="button" class="dot${i === idx ? " on" : ""}" aria-label="Photo ${i + 1}" onclick="go(${i})"></button>`).join("")
    : "";

  const loc = p.location || a.location, cam = p.camera || a.camera;
  document.getElementById("info").innerHTML = `
    <h2>${esc(p.title || a.title)}</h2>
    ${many ? `<p class="album-line">${esc(a.title)}, photo ${idx + 1} of ${a.photos.length}</p>` : ""}
    <p class="desc">${esc(p.description || a.caption)}</p>
    ${p.description && a.caption && many ? `<p class="album-caption">${esc(a.caption)}</p>` : ""}
    <dl>
      ${row("Clicked on", p.taken || a.taken)}
      ${row("Location", loc)}
      ${row("Camera", cam)}
      ${row("Settings", p.settings)}
      ${row("Posted", a.date)}
    </dl>
    ${(a.tags || []).length ? `<div class="tags">${a.tags.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : ""}`;
}

function setHash(h) { history.replaceState(null, "", h ? `#${h}` : location.pathname + location.search); }
function go(i) {
  idx = (i + cur.photos.length) % cur.photos.length; setHash(`${encodeURIComponent(cur.id)}${idx ? "/" + (idx + 1) : ""}`); renderSlide(); }
function step(d) { if (cur && cur.photos.length > 1) go(idx + d); }

function openViewer(a, i) {
  const viewer = document.getElementById("viewer");
  if (viewer.hidden) {
    homeY = window.scrollY;
    viewerReturnFocus = document.activeElement;
  }
  cur = a; idx = i;
  viewer.hidden = false;
  document.body.classList.add("locked");
  renderSlide();
  document.getElementById("info").scrollTop = 0;
  document.title = `${a.title} · ${SITE_HANDLE}`;
  syncViewerControls();
  document.getElementById("close-viewer")?.focus({ preventScroll: true });
}

function syncViewerControls() {
  const viewer = document.getElementById("viewer");
  const infoButton = document.getElementById("info-toggle");
  const fullButton = document.getElementById("fullscreen-toggle");
  if (!viewer || !infoButton || !fullButton) return;
  const infoVisible = !viewer.classList.contains("info-hidden");
  infoButton.setAttribute("aria-pressed", String(infoVisible));
  infoButton.innerHTML = `ⓘ <span>${infoVisible ? "Hide info" : "Show info"}</span>`;
  const isFullscreen = !!document.fullscreenElement;
  fullButton.setAttribute("aria-pressed", String(isFullscreen));
  fullButton.innerHTML = `⛶ <span>${isFullscreen ? "Exit fullscreen" : "Fullscreen"}</span>`;
}

function togglePhotoInfo() {
  const viewer = document.getElementById("viewer");
  if (!viewer) return;
  viewer.classList.toggle("info-hidden");
  syncViewerControls();
}

async function togglePhotoFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.getElementById("viewer").requestFullscreen();
  } catch (e) {
    // Fullscreen may be unavailable in embedded or restricted browsers; the viewer remains usable.
  }
  syncViewerControls();
}

document.addEventListener("fullscreenchange", syncViewerControls);

function closeViewer() {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (location.hash) history.pushState(null, "", location.pathname + location.search);
  route();
  if (viewerReturnFocus && typeof viewerReturnFocus.focus === "function") {
    viewerReturnFocus.focus({ preventScroll: true });
    viewerReturnFocus = null;
  }
}

function route() {
  if (!document.getElementById("viewer")) return;   // viewer exists only on the Gallery page
  const [rawId, rawN] = decodeURIComponent(location.hash.slice(1)).split("/");
  const viewer = document.getElementById("viewer");
  if (rawId === "discover") {
    const choices = albums.flatMap(album => album.photos.map((photo, photoIndex) => ({ album, photoIndex })));
    if (!choices.length) return;
    let pool = choices;
    if (cur && choices.length > 1) pool = choices.filter(item => !(item.album.id === cur.id && item.photoIndex === idx));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    openViewer(pick.album, pick.photoIndex);
    return;
  }
  const a = rawId && albums.find(x => x.id === rawId);
  if (a) {
    const n = Math.min(Math.max(parseInt(rawN, 10) || 1, 1), a.photos.length) - 1;
    openViewer(a, n);
  } else {
    viewer.hidden = true;
    cur = null;
    document.getElementById("track").dataset.album = "";
    document.body.classList.remove("locked");
    document.title = `${SITE_HANDLE} · Photographs`;
    window.scrollTo({ top: homeY, behavior: "instant" });
  }
}

window.addEventListener("hashchange", route);
window.addEventListener("popstate", route);
window.addEventListener("keydown", e => {
  if (!cur) return;
  if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  else if (e.key === "Escape") closeViewer();
  else if (e.key.toLowerCase() === "i" && !e.repeat) togglePhotoInfo();
  else if (e.key.toLowerCase() === "f" && !e.repeat) togglePhotoFullscreen();
});

// Swipe on touch screens
(() => {
  let x0 = null;
  const stage = document.getElementById("stage");
  if (!stage) return;
  stage.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    x0 = null;
  }, { passive: true });
})();

/* ---------- About and Contact pages ---------- */
function initAbout() {
  const box = document.getElementById("about-text");
  if (box) box.innerHTML = ABOUT_TEXT.map(t => `<p>${esc(t)}</p>`).join("");
}

function initContact() {
  const list = document.getElementById("contact-list");
  if (!list) return;
  const items = [
    ["Email", CONTACT.email, CONTACT.email && `mailto:${CONTACT.email}`],
    ["LinkedIn", CONTACT.linkedin && CONTACT.linkedin.replace(/^https?:\/\//, "").replace(/\/$/, ""), CONTACT.linkedin],
    ["GitHub", CONTACT.github && CONTACT.github.replace(/^https?:\/\//, "").replace(/\/$/, ""), CONTACT.github],
    ["Instagram", CONTACT.instagram, CONTACT.instagram && `https://instagram.com/${CONTACT.instagram.replace(/^@/, "")}`],
  ].filter(i => i[1]);
  list.innerHTML = items.map(([k, v, href]) =>
    `<li><a class="contact-card" href="${esc(href)}" target="_blank" rel="noopener"><span>${k}</span><strong>${esc(v)}</strong></a></li>`).join("")
    || `<li class="empty">Contact details are not set yet.</li>`;
}

/* ---------- Start ---------- */
window.addEventListener("DOMContentLoaded", async () => {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  await loadAlbums();
  initProfile();
  initAbout();
  initContact();
  renderGrid(PAGE === "home" ? 6 : 0);   // Home shows the six newest albums
  route();
});
