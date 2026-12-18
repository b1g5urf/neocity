/* ============ EDIT THIS PART ============ */
const C = {
  name: "GOBS",
  handle: "b1g5urf",
  tagline: "bats · moons · unfinished lists",      // edit me
  status: "under construction forever",              // edit me
  pages: [
    ["index", "home"], ["about", "about me"], ["gaming", "gaming"],
    ["anime-manga", "anime & manga"], ["shrines", "character shrines"],
    ["diary", "diary"], ["bookshelf", "bookshelf"], ["music", "music"],
    ["collections", "collections"], ["graphics", "graphics"],
    ["guestbook", "guestbook"], ["links", "neighbours"], ["activity", "activity log"]
  ],
  // Put .mp3 files in /music and list them here:
  tracks: [
    // { title: "Song name - Artist", src: "music/song.mp3" },
  ],
  blinkies: ["bats ✦ forever", "☾ midnight ☾", "stars & silver", "SOLDIER 2nd class"]
};
/* ======================================== */

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  lset(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};

/* ---------- layout ---------- */
function build() {
  const here = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
  document.title = `${C.name} ~ ${(C.pages.find(p => p[0] === here) || ["", ""])[1]}`;
  $("#top").innerHTML = `<h1>${esc(C.name)}</h1>
    <div class="sub">☾ ${esc(C.handle)} ☾ ${esc(C.tagline)}</div>
    <div>${C.blinkies.map(b => `<span class="blinkie">${esc(b)}</span>`).join("")}</div>`;
  $("#side").innerHTML = `
    <div class="panel"><h2>menu</h2><nav>
      ${C.pages.map(([f, n]) => `<a href="${f}.html" class="${f === here ? "here" : ""}">${esc(n)}</a>`).join("")}
    </nav><div class="sword"></div><span class="stamp">SOLDIER 2nd CLASS</span></div>
    <div class="panel" id="player"><h2>radio</h2><div class="now" id="now"></div>
      <button class="btn" id="prev">◂◂</button> <button class="btn" id="play">▶</button> <button class="btn" id="next">▸▸</button>
      <p style="margin-top:6px"><button class="btn" id="sfx"></button></p></div>
    <div class="panel"><h2>status</h2><p>${esc(C.status)}</p></div>`;
  $("#foot").innerHTML = `<div class="sword"></div>© ${new Date().getFullYear()} ${esc(C.handle)} · hand-coded on Neocities · best viewed in the dark ☾`;
  for (let i = 0; i < 3; i++) {
    const b = document.createElement("div");
    b.className = "bat"; b.style.top = 60 + i * 130 + "px"; b.style.animationDelay = -i * 9 + "s";
    document.body.appendChild(b);
  }
}

/* ---------- sound effects (WebAudio, no files needed) ---------- */
let ac, sfxOn = store.lget("sfx") !== "off";
function blip(freq, len = .07, vol = .04) {
  if (!sfxOn) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = "square"; o.frequency.value = freq; g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + len);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + len);
  } catch (e) {}
}
function sfxInit() {
  const b = $("#sfx");
  const label = () => b.textContent = "sfx: " + (sfxOn ? "on" : "off");
  label();
  b.onclick = () => { sfxOn = !sfxOn; store.lset("sfx", sfxOn ? "on" : "off"); label(); blip(660); };
  document.addEventListener("pointerover", e => { if (e.target.closest("a,button")) blip(880, .03, .02); });
  document.addEventListener("click", e => { if (e.target.closest("a,button")) blip(440, .09); });
}

/* ---------- music player (remembers position between pages) ---------- */
function player() {
  const a = new Audio(), now = $("#now"), pb = $("#play");
  let i = +(store.get("mi") || 0);
  if (!C.tracks.length) { now.textContent = "no tracks yet. see README"; return; }
  if (i >= C.tracks.length) i = 0;
  const load = (n, t = 0) => { i = (n + C.tracks.length) % C.tracks.length; a.src = C.tracks[i].src; a.currentTime = t; now.textContent = "♪ " + C.tracks[i].title; store.set("mi", i); };
  load(i, +(store.get("mt") || 0));
  const go = () => a.play().then(() => pb.textContent = "❚❚").catch(() => now.textContent += " (press play)");
  pb.onclick = () => a.paused ? go() : (a.pause(), pb.textContent = "▶");
  $("#next").onclick = () => { load(i + 1); go(); };
  $("#prev").onclick = () => { load(i - 1); go(); };
  a.onended = () => { load(i + 1); go(); };
  setInterval(() => { store.set("mt", a.currentTime); store.set("mp", a.paused ? "0" : "1"); }, 1000);
  if (store.get("mp") === "1") go();
}

/* ---------- activity feeds ---------- */
const LABEL = { anilist: "AniList", letterboxd: "Letterboxd", serializd: "Serializd", backloggery: "Backloggery" };
const ago = d => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (isNaN(s)) return "";
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + "m ago";
  if (s < 86400) return Math.round(s / 3600) + "h ago";
  if (s < 2592000) return Math.round(s / 86400) + "d ago";
  return new Date(d).toISOString().slice(0, 10);
};
function entryHTML(e) {
  const art = e.art ? `<img class="art" loading="lazy" src="${esc(e.art)}" alt="">` : `<div class="art none">✦</div>`;
  const text = (e.text || "").length > 220 ? e.text.slice(0, 220) + "…" : (e.text || "");
  return `<div class="entry">${art}<div>
    <div class="meta"><span class="tag">${esc(LABEL[e.platform] || e.platform)}</span>${esc(ago(e.date))}</div>
    <div class="ttl"><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a></div>
    <div class="rate">${esc([e.rating, e.progress].filter(Boolean).join("  ·  "))}</div>
    ${text ? `<div class="txt">${esc(text)}</div>` : ""}</div></div>`;
}
async function getJSON(u) { const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw 0; return r.json(); }
async function feeds() {
  const hooks = document.querySelectorAll("[data-feed]");
  const chars = $("#characters");
  if (!hooks.length && !chars) return;
  let all = [], feed = { entries: [], characters: [] };
  try { feed = await getJSON("feed.json"); } catch (e) {}
  try { const m = await getJSON("manual.json"); all = all.concat(m.entries || []); } catch (e) {}
  all = all.concat(feed.entries || []).sort((a, b) => new Date(b.date) - new Date(a.date));
  hooks.forEach(h => {
    const p = h.dataset.feed, n = +h.dataset.n || 999;
    const list = all.filter(e => p === "all" || e.platform === p).slice(0, n);
    h.innerHTML = list.length ? list.map(entryHTML).join("")
      : `<p class="empty">nothing here yet${["serializd", "backloggery"].includes(p) ? " (add entries in manual.json)" : " (feed unavailable, showing nothing rather than lying)"}.</p>`;
  });
  const f = $("#filters");
  if (f) f.onclick = e => { const p = e.target.dataset.p; if (p) $("[data-feed]").innerHTML = all.filter(x => p === "all" || x.platform === p).map(entryHTML).join("") || '<p class="empty">no entries.</p>'; };
  if (chars) {
    const c = (feed.characters || []).slice(0, 9);
    chars.innerHTML = c.length ? c.map(x => `<figure><a href="${esc(x.url)}" target="_blank" rel="noopener"><img src="${esc(x.image)}" alt="" loading="lazy">${esc(x.name)}</a></figure>`).join("")
      : `<p class="empty">favourites not synced yet. they appear after the first sync runs.</p>`;
  }
  const u = $("#updated"); if (u && feed.updated) u.textContent = "last synced " + ago(feed.updated);
}

/* ---------- tiny easter egg: type "zack" ---------- */
let typed = "";
addEventListener("keydown", e => {
  typed = (typed + e.key).slice(-4).toLowerCase();
  if (typed === "zack") {
    const d = document.createElement("div"); d.className = "egg"; d.textContent = "dreams ✦ honor ✦ keep on going"; // edit me
    document.body.appendChild(d); setTimeout(() => d.remove(), 3500);
  }
});

build(); sfxInit(); player(); feeds();
