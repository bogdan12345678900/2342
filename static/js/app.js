const $ = s => document.querySelector(s);
const audio = new Audio();
const GENRES = ["pop","rock","electronic","hiphop","jazz","classical","ambient","lofi","metal","reggae","folk"];
const S = {tracks: [], queue: [], i: -1, favs: new Set(), view: "discover", tag: "", q: "", offset: 0, shuffle: false, repeat: false};
const csrf = () => (document.cookie.match(/csrftoken=([^;]+)/) || [])[1] || "";
const fmt = s => { s = Math.floor(s || 0); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

async function api(url, opt) {
  const r = await fetch(url, opt);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || "Ошибка " + r.status), {status: r.status});
  return d;
}

function showMsg(t) { const m = $("#msg"); m.textContent = t || ""; m.hidden = !t; }

async function load(reset = true) {
  if (reset) { S.tracks = []; S.offset = 0; $("#grid").innerHTML = ""; }
  showMsg("");
  try {
    const d = S.view === "favorites"
      ? await api("/api/favorites/")
      : await api(`/api/tracks/?q=${encodeURIComponent(S.q)}&tag=${S.tag}&offset=${S.offset}`);
    d.fav_ids.forEach(id => S.favs.add(id));
    S.tracks.push(...d.tracks);
    S.offset += d.tracks.length;
    render(d.tracks);
    $("#more").hidden = S.view === "favorites" || d.tracks.length < 24;
    if (!S.tracks.length) showMsg(S.view === "favorites" ? "Пока пусто — нажмите ♡ на любом треке." : "Ничего не найдено.");
  } catch (e) {
    showMsg(e.status === 401 ? "Войдите в аккаунт, чтобы видеть избранное." : e.message);
  }
  $("#heading").textContent = S.view === "favorites" ? "Избранное"
    : S.q ? `Результаты: «${S.q}»` : S.tag ? `Жанр: ${S.tag}` : "Популярное за неделю";
}

function render(batch) {
  const base = S.tracks.length - batch.length;
  $("#grid").insertAdjacentHTML("beforeend", batch.map((t, k) => `
    <div class="card" data-i="${base + k}" data-id="${esc(t.id)}">
      <img loading="lazy" src="${esc(t.image)}" alt="">
      <button class="fav ${S.favs.has(t.id) ? "on" : ""}" title="В избранное">${S.favs.has(t.id) ? "♥" : "♡"}</button>
      <b>${esc(t.title)}</b><small>${esc(t.artist)} · ${fmt(t.duration)}</small>
    </div>`).join(""));
  markPlaying();
}

function cur() { return S.queue[S.i]; }
function markPlaying() {
  document.querySelectorAll(".card").forEach(c => c.classList.toggle("playing", !!cur() && c.dataset.id === cur().id));
}

function play(i) {
  const t = S.queue[i]; if (!t) return;
  S.i = i; audio.src = t.audio; audio.play().catch(() => {});
  $("#p-title").textContent = t.title; $("#p-artist").textContent = t.artist; $("#p-img").src = t.image;
  document.title = `${t.title} — ${t.artist}`;
  syncFav(); markPlaying();
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({title: t.title, artist: t.artist, album: t.album || "", artwork: [{src: t.image, sizes: "300x300"}]});
  }
}
function next(auto) {
  if (!S.queue.length) return;
  if (auto && S.repeat) return play(S.i);
  play(S.shuffle ? Math.floor(Math.random() * S.queue.length) : (S.i + 1) % S.queue.length);
}
function prev() { if (audio.currentTime > 3) audio.currentTime = 0; else play((S.i - 1 + S.queue.length) % S.queue.length); }
function toggle() { if (!cur()) return S.tracks.length && (S.queue = S.tracks, play(0)); audio.paused ? audio.play() : audio.pause(); }

function syncFav() {
  const b = $("#p-fav"), on = cur() && S.favs.has(cur().id);
  b.classList.toggle("on", !!on); b.textContent = on ? "♥" : "♡";
}
async function toggleFav(t) {
  try {
    const d = await api("/api/favorites/", {method: "POST", headers: {"Content-Type": "application/json", "X-CSRFToken": csrf()}, body: JSON.stringify(t)});
    d.favorite ? S.favs.add(t.id) : S.favs.delete(t.id);
    document.querySelectorAll(`.card[data-id="${t.id}"] .fav`).forEach(b => { b.classList.toggle("on", d.favorite); b.textContent = d.favorite ? "♥" : "♡"; });
    syncFav();
    if (S.view === "favorites" && !d.favorite) load();
  } catch (e) { if (e.status === 401) location.href = "/accounts/login/"; else showMsg(e.message); }
}

// События
$("#grid").addEventListener("click", e => {
  const card = e.target.closest(".card"); if (!card) return;
  const t = S.tracks[card.dataset.i];
  if (e.target.closest(".fav")) return toggleFav(t);
  S.queue = S.tracks; play(+card.dataset.i);
});
$("#play").onclick = toggle; $("#next").onclick = () => next(false); $("#prev").onclick = prev;
$("#p-fav").onclick = () => cur() && toggleFav(cur());
$("#shuffle").onclick = e => e.currentTarget.classList.toggle("on", S.shuffle = !S.shuffle);
$("#repeat").onclick = e => e.currentTarget.classList.toggle("on", S.repeat = !S.repeat);
$("#vol").oninput = e => audio.volume = e.target.value; audio.volume = 0.8;
$("#seek").oninput = e => { if (audio.duration) audio.currentTime = e.target.value / 100 * audio.duration; };
audio.ontimeupdate = () => { $("#cur").textContent = fmt(audio.currentTime); if (audio.duration) $("#seek").value = audio.currentTime / audio.duration * 100; };
audio.onloadedmetadata = () => $("#dur").textContent = fmt(audio.duration);
audio.onplay = () => $("#play").textContent = "⏸"; audio.onpause = () => $("#play").textContent = "▶";
audio.onended = () => next(true);
audio.onerror = () => { showMsg("Не удалось загрузить трек, переключаю на следующий…"); setTimeout(() => next(false), 1200); };
document.addEventListener("keydown", e => {
  if (e.target.matches("input") || e.code !== "Space") return; e.preventDefault(); toggle();
});
if ("mediaSession" in navigator) {
  navigator.mediaSession.setActionHandler("play", toggle); navigator.mediaSession.setActionHandler("pause", toggle);
  navigator.mediaSession.setActionHandler("nexttrack", () => next(false)); navigator.mediaSession.setActionHandler("previoustrack", prev);
}

let timer;
$("#search").oninput = e => { clearTimeout(timer); timer = setTimeout(() => { S.q = e.target.value.trim(); S.tag = ""; setView("discover", false); load(); }, 400); };
$("#more").onclick = () => load(false);
document.querySelectorAll(".tab").forEach(b => b.onclick = () => { setView(b.dataset.view, true); load(); });
function setView(v, clear) {
  S.view = v; if (clear) { S.q = ""; S.tag = ""; $("#search").value = ""; }
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.view === v));
  $("#chips").style.display = v === "discover" ? "flex" : "none"; drawChips();
}
function drawChips() {
  $("#chips").innerHTML = GENRES.map(g => `<button class="chip ${S.tag === g ? "active" : ""}" data-g="${g}">${g}</button>`).join("");
}
$("#chips").onclick = e => { const g = e.target.dataset.g; if (!g) return; S.tag = S.tag === g ? "" : g; S.q = ""; $("#search").value = ""; drawChips(); load(); };

drawChips(); load();
