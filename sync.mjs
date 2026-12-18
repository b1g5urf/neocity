// Fetches public AniList + Letterboxd data and writes site/feed.json.
// No API keys needed. If a source fails, its previous entries are kept.
import { readFile, writeFile } from "node:fs/promises";

const USER = process.env.HANDLE || "b1g5urf";
const OUT = "site/feed.json";

let old = { entries: [], characters: [] };
try { old = JSON.parse(await readFile(OUT, "utf8")); } catch {}

const gql = async (query, variables) => {
  const r = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables })
  });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors || r.status));
  return j.data;
};

async function anilist() {
  const u = await gql(`query($n:String){User(name:$n){id favourites{characters(perPage:9){nodes{name{full} siteUrl image{large}}}}}}`, { n: USER });
  const id = u.User.id;
  const characters = u.User.favourites.characters.nodes.map(c => ({ name: c.name.full, url: c.siteUrl, image: c.image.large }));
  const d = await gql(`query($id:Int){
    list:Page(perPage:20){mediaList(userId:$id,sort:UPDATED_TIME_DESC){score(format:POINT_10) progress status updatedAt media{siteUrl type episodes chapters title{romaji} coverImage{large}}}}
    text:Page(perPage:10){activities(userId:$id,type:TEXT,sort:ID_DESC){... on TextActivity{text createdAt siteUrl}}}
  }`, { id });
  const entries = [];
  for (const m of d.list.mediaList) {
    const unit = m.media.type === "ANIME" ? "ep" : "ch", total = m.media.type === "ANIME" ? m.media.episodes : m.media.chapters;
    entries.push({
      platform: "anilist", title: m.media.title.romaji, art: m.media.coverImage.large, url: m.media.siteUrl,
      date: new Date(m.updatedAt * 1000).toISOString(),
      rating: m.score ? `${m.score}/10` : "",
      progress: `${m.status.toLowerCase()} · ${unit} ${m.progress}${total ? "/" + total : ""}`,
      text: ""
    });
  }
  for (const t of d.text.activities) {
    if (!t.text) continue;
    entries.push({ platform: "anilist", title: "text post", art: "", url: t.siteUrl,
      date: new Date(t.createdAt * 1000).toISOString(), rating: "", progress: "",
      text: t.text.replace(/<[^>]+>/g, "").replace(/~{3}|img\d*\(.*?\)/g, "").trim() });
  }
  return { entries, characters };
}

async function letterboxd() {
  const r = await fetch(`https://letterboxd.com/${USER}/rss/`, { headers: { "User-Agent": "Mozilla/5.0 gobs-sync" } });
  if (!r.ok) throw new Error("letterboxd " + r.status);
  const xml = await r.text();
  const entries = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const t = m[1];
    const g = tag => (t.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)) || [])[1]?.replace(/<!\[CDATA\[|\]\]>/g, "").trim() || "";
    const desc = g("description");
    const rating = parseFloat(g("letterboxd:memberRating"));
    const stars = isNaN(rating) ? "" : "★".repeat(Math.floor(rating)) + (rating % 1 ? "½" : "");
    entries.push({
      platform: "letterboxd",
      title: g("letterboxd:filmTitle") + (g("letterboxd:filmYear") ? ` (${g("letterboxd:filmYear")})` : ""),
      art: (desc.match(/<img src="([^"]+)"/) || [])[1] || "",
      url: g("link"), date: new Date(g("pubDate")).toISOString(), rating: stars, progress: "",
      text: desc.replace(/<p><img[^>]*><\/p>/, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
    });
  }
  return { entries };
}

const status = {}, fresh = {};
for (const [name, fn] of [["anilist", anilist], ["letterboxd", letterboxd]]) {
  try { fresh[name] = await fn(); status[name] = "ok"; }
  catch (e) { console.warn(name, "failed:", e.message); status[name] = "failed (kept old data)"; }
}
const keep = p => old.entries.filter(e => e.platform === p);
const entries = [
  ...(fresh.anilist?.entries || keep("anilist")),
  ...(fresh.letterboxd?.entries || keep("letterboxd"))
].sort((a, b) => new Date(b.date) - new Date(a.date));

await writeFile(OUT, JSON.stringify({
  updated: new Date().toISOString(), status, entries,
  characters: fresh.anilist?.characters || old.characters
}, null, 1));
console.log(status);
