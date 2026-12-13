(() => {
  "use strict";

  const TOPICS = window.TOPICS;
  const REELS = window.REELS;
  const topicById = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
  const reelById = Object.fromEntries(REELS.map((r) => [r.id, r]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---------- persistence ----------
  const KEY = "kernelreels.v1";
  const blank = () => ({ liked: [], saved: [], seen: [], follows: [], notes: {}, quiz: {}, autoNext: false });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { S = blank(); }
  const sets = { liked: new Set(S.liked), saved: new Set(S.saved), seen: new Set(S.seen), follows: new Set(S.follows) };
  function persist() {
    for (const k in sets) S[k] = [...sets[k]];
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  }

  // ---------- text helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const md = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/==(.+?)==/g, "<mark>$1</mark>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
  const codeHtml = (s) => esc(s).split("\n").map((ln) => ln.replace(/(^|\s)(\/\/.*|# .*)$/, '$1<span class="cm">$2</span>')).join("\n");
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const fmtCount = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "K" : String(n));
  const topicVars = (t) => `--c1:${t.c1};--c2:${t.c2}`;
  const frameText = (f) => [f.head, f.body, f.q, f.why, f.caption, f.code, ...(f.items || []), ...(f.options || [])].filter(Boolean).join(" ");
  const lecLabel = (r) => (r.lec ? `Lecture${/[–,]/.test(r.lec) ? "s" : ""} ${r.lec}` : "");
  const reelText = (r) => [r.title, r.caption, r.tip, lecLabel(r), r.lec ? "L" + r.lec : "", ...(r.tags || []), ...r.frames.map(frameText)].join(" ").toLowerCase();

  function frameDuration(f) {
    if (f.type === "quiz") return Infinity;
    if (f.type === "pic") return 8000;
    const words = frameText(f).split(/\s+/).length;
    if (f.type === "code") return Math.min(22000, 4000 + f.code.split("\n").length * 750 + words * 60);
    return Math.min(18000, Math.max(4200, 2200 + words * 260));
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 1700);
  }

  // ---------- frame rendering ----------
  function renderFrame(f, ctx = {}) {
    let i = 0;
    const d = () => `style="--i:${i++}"`;
    switch (f.type) {
      case "text":
        return `<h2 class="f-head" ${d()}>${md(f.head)}</h2><div class="f-body" ${d()}>${md(f.body)}</div>`;
      case "list":
        return `<h2 class="f-head" ${d()}>${md(f.head)}</h2><ul class="f-list">${f.items.map((it, k) => `<li style="--i:${k}">${md(it)}</li>`).join("")}</ul>`;
      case "code":
        return `<h2 class="f-head" ${d()}>${md(f.head)}</h2><pre class="f-code" ${d()}>${codeHtml(f.code)}</pre>${f.caption ? `<div class="f-cap" ${d()}>${md(f.caption)}</div>` : ""}`;
      case "pic":
        return `<h2 class="f-head" ${d()}>${md(f.head)}</h2><div class="pic-wrap" ${d()}>${(window.PICS || {})[f.pic] || ""}</div>${f.caption ? `<div class="f-cap" ${d()}>${md(f.caption)}</div>` : ""}`;
      case "quiz":
        return `<span class="quiz-tag" ${d()}>Exam check</span><div class="quiz-q" ${d()}>${md(f.q)}</div>
          <div class="opts" ${d()}>${f.options.map((o, k) => `<button class="opt" data-k="${k}">${String.fromCharCode(65 + k)}. ${md(o)}</button>`).join("")}</div>
          <div class="quiz-fb"></div>`;
    }
    return "";
  }

  function answerQuiz(container, f, k, key, onDone) {
    if (container.classList.contains("answered")) return;
    container.classList.add("answered");
    const ok = k === f.answer;
    $$(".opt", container).forEach((b, idx) => {
      if (idx === f.answer) b.classList.add("right");
      else if (idx === k) b.classList.add("wrong");
    });
    S.quiz[key] = ok;
    persist();
    SOUND.sfx(ok ? "right" : "wrong");
    if (SOUND.voiceOn) SOUND.speak((ok ? "Correct! " : `Not quite. The answer is ${"ABCD"[f.answer]}. `) + (f.why || ""));
    $(".quiz-fb", container).innerHTML = `<div class="why ${ok ? "" : "bad"}"><div class="why-title">${ok ? "✅ Correct!" : "❌ Not quite — answer " + String.fromCharCode(65 + f.answer)}</div>${md(f.why || "")}</div>${onDone ? `<button class="cont">Continue →</button>` : ""}`;
    if (onDone) $(".cont", container).addEventListener("click", (e) => { e.stopPropagation(); onDone(); });
  }

  // ---------- feed ----------
  const feed = $("#feed");
  let list = [];
  let filter = "all";
  const player = { el: null, reel: null, idx: 0, start: 0, elapsed: 0, dur: 0, paused: false, holding: false, raf: 0 };

  function reelHtml(r) {
    const t = topicById[r.topic];
    const likes = 120 + (hash(r.id) % 9800) + (sets.liked.has(r.id) ? 1 : 0);
    const notes = (S.notes[r.id] || []).length + (r.tip ? 1 : 0);
    const glyphs = Array.from({ length: 5 }, (_, k) => {
      const g = t.glyphs[(hash(r.id + k) % t.glyphs.length)];
      const h = hash(r.id + "g" + k);
      return `<span class="glyph" style="left:${(h % 80)}%;top:${60 + (h % 40)}%;--s:${18 + (h % 26)}px;--d:${16 + (h % 14)}s;--delay:-${h % 16}s">${esc(g)}</span>`;
    }).join("");
    return `<section class="reel" data-id="${r.id}" style="${topicVars(t)}">
      <div class="reel-bg"></div><div class="cover-wrap">${(window.COVERS || {})[r.topic] || ""}</div>${glyphs}
      <div class="progress">${r.frames.map(() => `<div class="seg"><i></i></div>`).join("")}</div>
      <div class="stage">${r.frames.map((f, k) => `<div class="frame ${f.type}" data-k="${k}">${renderFrame(f)}</div>`).join("")}</div>
      <div class="pause-ind">❚❚</div>
      <div class="end-hint">${filter === "all" || list.length > 1 ? "swipe up for the next reel ↑" : "tap to replay"}</div>
      <div class="rail">
        <button class="rbtn like ${sets.liked.has(r.id) ? "liked" : ""}" title="Like (L)"><span class="ic">${sets.liked.has(r.id) ? "♥" : "♡"}</span><span class="n">${fmtCount(likes)}</span></button>
        <button class="rbtn dive" title="Deep dive (C)"><span class="ic">💬</span><span class="n">${notes}</span></button>
        <button class="rbtn save ${sets.saved.has(r.id) ? "saved" : ""}" title="Save (S)"><span class="ic">${sets.saved.has(r.id) ? "★" : "☆"}</span><span>Save</span></button>
        <button class="rbtn share" title="Copy link"><span class="ic">➤</span><span>Share</span></button>
        <div class="disc">${t.emoji}</div>
      </div>
      <div class="info">
        <div class="who"><span class="avatar">${t.emoji}</span>${esc(t.handle)}
          <button class="follow ${sets.follows.has(t.id) ? "on" : ""}" data-topic="${t.id}">${sets.follows.has(t.id) ? "Following" : "Follow"}</button></div>
        <div class="r-title">${md(r.title)}</div>${r.lec ? `<div class="lec-badge">📚 ${esc(lecLabel(r))}</div>` : ""}
        <div class="caption">${md(r.caption)} <span class="tags">${(r.tags || []).map((g) => "#" + esc(g.replace(/\s+/g, ""))).join(" ")}</span></div>
        <div class="audio" title="Tap for sound"><span class="snd">${SOUND.musicOn ? "🔊" : "🔇"}</span> ♪ <span class="mq">${esc(SOUND.trackInfo(r.id, r.topic))} · original audio — ${esc(t.handle)}</span></div>
      </div>
    </section>`;
  }

  function buildList(f) {
    if (f === "all") return REELS.slice();
    if (f === "shuffle") {
      const a = REELS.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }
    if (f === "following") return REELS.filter((r) => sets.follows.has(r.topic));
    if (f === "unseen") return REELS.filter((r) => !sets.seen.has(r.id));
    return REELS.filter((r) => r.topic === f);
  }

  function renderFeed(startId) {
    stopPlayer();
    list = buildList(filter);
    if (!list.length) {
      feed.innerHTML = `<div class="empty" style="padding-top:160px">${filter === "following" ? "Follow a few topic accounts to fill this feed." : "You've watched every reel. 🎉"}</div>`;
      return;
    }
    feed.innerHTML = list.map(reelHtml).join("");
    $$(".reel", feed).forEach((el) => { io.observe(el); wireReel(el); });
    const target = startId && $(`.reel[data-id="${CSS.escape(startId)}"]`, feed);
    feed.scrollTop = target ? target.offsetTop : 0;
    // ensure first activation even if observer is slow
    requestAnimationFrame(() => activate(target || $(".reel", feed)));
  }

  function renderChips() {
    const chips = [["all", "For You"], ["shuffle", "🔀 Shuffle"], ["unseen", "New"], ["following", "Following"], ...TOPICS.map((t) => [t.id, `${t.emoji} ${t.name}`])];
    $("#chips").innerHTML = chips.map(([id, label]) => `<button class="chip ${filter === id ? "active" : ""}" data-f="${id}">${esc(label)}</button>`).join("");
  }
  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    filter = b.dataset.f;
    renderChips();
    renderFeed();
    b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  });

  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting && en.intersectionRatio > 0.6) activate(en.target);
  }, { root: feed, threshold: [0.6] });

  // ---------- player ----------
  function stopPlayer() {
    cancelAnimationFrame(player.raf);
    if (player.el) player.el.classList.remove("playing", "paused", "ended");
    player.el = null;
  }

  function activate(el) {
    if (!el || el === player.el) return;
    stopPlayer();
    player.el = el;
    player.reel = reelById[el.dataset.id];
    history.replaceState(null, "", "#" + player.reel.id);
    SOUND.setTopic(player.reel.topic, player.reel.id);
    SOUND.sfx("swipe");
    showFrame(0);
  }

  function showFrame(k) {
    const el = player.el, r = player.reel;
    if (!el) return;
    k = Math.max(0, Math.min(r.frames.length - 1, k));
    player.idx = k;
    $$(".frame", el).forEach((f, i) => f.classList.toggle("active", i === k));
    $$(".seg", el).forEach((s, i) => { s.classList.toggle("done", i < k); $("i", s).style.width = i < k ? "100%" : "0"; });
    const fr = $$(".frame", el)[k];
    fr.scrollTop = 0;
    // restart entrance animations
    fr.querySelectorAll("*").forEach((n) => { n.style.animation = "none"; void n.offsetWidth; n.style.animation = ""; });
    $$("pre.f-code", fr).forEach(fitCode);
    const f = r.frames[k], normal = frameDuration(f);
    player.dur = normal;
    if (view === "feed" && SOUND.voiceOn) {
      // narrated: advance when the voice finishes (but give code/pictures time to be read)
      if (normal !== Infinity) player.dur = normal * 2.5;
      const minRead = f.type === "code" || f.type === "pic" ? normal * 0.6 : 0;
      SOUND.speakFrame(f, (ok) => {
        if (player.el !== el || player.idx !== k || player.dur === Infinity) return;
        player.dur = ok ? Math.max(player.elapsed + 900, minRead) : normal;
      });
    } else SOUND.stopSpeech();
    player.elapsed = 0;
    player.start = performance.now();
    player.paused = false;
    el.classList.add("playing");
    el.classList.remove("paused", "ended");
    if (k === r.frames.length - 1) markSeen(r.id);
    tick();
  }

  // shrink wide code/ASCII tables so they fit a phone-width stage
  function fitCode(pre) {
    pre.style.fontSize = "";
    const base = parseFloat(getComputedStyle(pre).fontSize);
    const inner = pre.clientWidth - 24;
    const need = pre.scrollWidth - 24;
    if (need > inner && inner > 0) pre.style.fontSize = Math.max(7.5, (base * inner) / need - 0.1) + "px";
  }

  function tick() {
    cancelAnimationFrame(player.raf);
    const el = player.el;
    if (!el) return;
    const loop = (now) => {
      if (player.el !== el) return;
      if (!player.paused && !player.holding && document.visibilityState === "visible" && !sheetOpen()) {
        player.elapsed += now - player.start;
      }
      player.start = now;
      const seg = $$(".seg i", el)[player.idx];
      const pct = player.dur === Infinity ? (frameAnswered() ? 100 : 0) : Math.min(100, (player.elapsed / player.dur) * 100);
      if (seg) seg.style.width = pct + "%";
      if (player.elapsed >= player.dur) return next(true);
      player.raf = requestAnimationFrame(loop);
    };
    player.raf = requestAnimationFrame(loop);
  }

  const frameAnswered = () => { const fr = $$(".frame", player.el)[player.idx]; return fr && !!$(".answered", fr) || (fr && fr.classList.contains("answered")); };

  function next(auto) {
    const r = player.reel;
    if (player.idx < r.frames.length - 1) return showFrame(player.idx + 1);
    // end of reel
    markSeen(r.id);
    const seg = $$(".seg", player.el).at(-1);
    if (seg) { seg.classList.add("done"); $("i", seg).style.width = "100%"; }
    if (auto && S.autoNext) return goReel(1);
    player.el.classList.add("ended");
    player.el.classList.remove("playing");
    SOUND.stopSpeech();
    cancelAnimationFrame(player.raf);
  }
  function prev() {
    if (player.idx > 0) showFrame(player.idx - 1);
    else showFrame(0);
  }
  function goReel(dir) {
    const reels = $$(".reel", feed);
    const i = reels.indexOf(player.el);
    const t = reels[i + dir];
    if (t) feed.scrollTo({ top: t.offsetTop, behavior: "smooth" });
    else if (dir > 0) toast("You reached the end 🎓");
  }
  function togglePause(force) {
    if (!player.el) return;
    if (player.el.classList.contains("ended")) return showFrame(0);
    player.paused = force ?? !player.paused;
    player.el.classList.toggle("paused", player.paused);
    player.el.classList.toggle("playing", !player.paused);
    SOUND.setPlaying(!player.paused);
  }
  function markSeen(id) {
    if (!sets.seen.has(id)) { sets.seen.add(id); persist(); }
  }

  // ---------- reel interactions ----------
  function wireReel(el) {
    const id = el.dataset.id;
    const r = reelById[id];

    $(".like", el).addEventListener("click", (e) => { e.stopPropagation(); toggleLike(el); });
    $(".save", el).addEventListener("click", (e) => { e.stopPropagation(); toggleSave(el); });
    $(".dive", el).addEventListener("click", (e) => { e.stopPropagation(); openDive(id); });
    $(".share", el).addEventListener("click", (e) => { e.stopPropagation(); share(id); });
    $(".follow", el).addEventListener("click", (e) => { e.stopPropagation(); toggleFollow(r.topic); });
    $(".caption", el).addEventListener("click", (e) => { e.stopPropagation(); e.currentTarget.classList.toggle("open"); });
    $(".audio", el).addEventListener("click", (e) => { e.stopPropagation(); toggleMusic(); });

    // quizzes inside the reel
    $$(".frame.quiz", el).forEach((fr) => {
      const k = +fr.dataset.k, f = r.frames[k], key = f.key || `${id}#${k}`;
      fr.addEventListener("click", (e) => {
        const b = e.target.closest(".opt");
        if (!b) return;
        e.stopPropagation();
        answerQuiz(fr, f, +b.dataset.k, key, () => next(false));
        fr.scrollTop = fr.scrollHeight;
      });
    });

    // tap / double tap / hold
    let downAt = 0, downX = 0, downY = 0, holdTimer = 0, lastTap = 0, tapTimer = 0, moved = false;
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, .rail, .info, .opt, .cont, pre, .f-list")) {
        // allow scrolling inside code/list without triggering holds; taps still work below
        if (!e.target.closest("pre, .f-list")) return;
      }
      downAt = performance.now(); downX = e.clientX; downY = e.clientY; moved = false;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => { if (player.el === el && !moved) { player.holding = true; el.classList.add("paused"); SOUND.setPlaying(false); } }, 260);
    });
    el.addEventListener("pointermove", (e) => {
      if (Math.abs(e.clientX - downX) > 10 || Math.abs(e.clientY - downY) > 10) { moved = true; clearTimeout(holdTimer); }
    });
    const end = (e) => {
      clearTimeout(holdTimer);
      if (!downAt) return;
      const wasHold = player.holding;
      if (player.holding) { player.holding = false; if (!player.paused) { el.classList.remove("paused"); SOUND.setPlaying(true); } }
      const dt = performance.now() - downAt;
      downAt = 0;
      if (e.type === "pointercancel" || moved || wasHold || dt > 260) return;
      if (e.target.closest("button, .rail, .info, .opt, .cont")) return;
      if (player.el !== el) activate(el);
      const now = performance.now();
      const rect = el.getBoundingClientRect();
      const x = e.clientX, y = e.clientY;
      if (now - lastTap < 290) {
        clearTimeout(tapTimer); lastTap = 0;
        heartBurst(el, x - rect.left, y - rect.top);
        if (!sets.liked.has(id)) toggleLike(el);
        return;
      }
      lastTap = now;
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => {
        if (el.classList.contains("ended") && x - rect.left > rect.width * 0.3) return showFrame(0);
        if (x - rect.left < rect.width * 0.3) prev(); else next(false);
      }, 290);
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  function heartBurst(el, x, y) {
    const h = document.createElement("div");
    h.className = "heart-burst";
    h.textContent = "♥";
    h.style.left = x + "px"; h.style.top = y + "px";
    el.appendChild(h);
    setTimeout(() => h.remove(), 850);
  }

  function refreshRail(id) {
    const el = $(`.reel[data-id="${CSS.escape(id)}"]`, feed);
    if (!el) return;
    const liked = sets.liked.has(id), saved = sets.saved.has(id);
    const lb = $(".like", el), sb = $(".save", el);
    lb.classList.toggle("liked", liked); $(".ic", lb).textContent = liked ? "♥" : "♡";
    $(".n", lb).textContent = fmtCount(120 + (hash(id) % 9800) + (liked ? 1 : 0));
    sb.classList.toggle("saved", saved); $(".ic", sb).textContent = saved ? "★" : "☆";
    $(".dive .n", el).textContent = (S.notes[id] || []).length + (reelById[id].tip ? 1 : 0);
  }
  function toggleLike(el) {
    const id = el.dataset.id;
    sets.liked.has(id) ? sets.liked.delete(id) : sets.liked.add(id);
    persist(); refreshRail(id);
    if (sets.liked.has(id)) SOUND.sfx("like");
  }
  function toggleSave(el) {
    const id = el.dataset.id;
    const on = !sets.saved.has(id);
    on ? sets.saved.add(id) : sets.saved.delete(id);
    persist(); refreshRail(id);
    if (on) SOUND.sfx("save");
    toast(on ? "Saved to your profile ★" : "Removed from saved");
  }
  function toggleFollow(topic) {
    const on = !sets.follows.has(topic);
    on ? sets.follows.add(topic) : sets.follows.delete(topic);
    persist();
    $$(`.follow[data-topic="${topic}"]`).forEach((b) => { b.classList.toggle("on", on); b.textContent = on ? "Following" : "Follow"; });
    toast(on ? `Following @${topicById[topic].handle}` : "Unfollowed");
  }
  function share(id) {
    const url = location.href.split("#")[0] + "#" + id;
    const done = () => toast("Link copied 🔗");
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => toast(url));
    else toast(url);
  }

  // ---------- deep dive sheet ----------
  const sheet = $("#sheet"), backdrop = $("#sheetBackdrop");
  const sheetOpen = () => sheet.classList.contains("open");
  function openSheet(html) {
    $("#sheetBody").innerHTML = html;
    $("#sheetBody").scrollTop = 0;
    sheet.classList.add("open"); backdrop.classList.add("open");
  }
  function closeSheet() { sheet.classList.remove("open"); backdrop.classList.remove("open"); }
  backdrop.addEventListener("click", closeSheet);

  function openDive(id) {
    const r = reelById[id], t = topicById[r.topic];
    const notes = S.notes[id] || [];
    const transcript = r.frames.map((f) => {
      if (f.type === "quiz") return `<h4>❓ ${md(f.q)}</h4><div class="f-body">Answer: <b>${String.fromCharCode(65 + f.answer)}. ${md(f.options[f.answer])}</b> — ${md(f.why || "")}</div>`;
      if (f.type === "text") return `<h4>${md(f.head)}</h4><div class="f-body">${md(f.body)}</div>`;
      if (f.type === "list") return `<h4>${md(f.head)}</h4><ul class="f-list">${f.items.map((i) => `<li>${md(i)}</li>`).join("")}</ul>`;
      if (f.type === "pic") return `<h4>${md(f.head)}</h4><div class="pic-wrap">${(window.PICS || {})[f.pic] || ""}</div>${f.caption ? `<div class="f-cap">${md(f.caption)}</div>` : ""}`;
      return `<h4>${md(f.head)}</h4><pre class="f-code">${codeHtml(f.code)}</pre>${f.caption ? `<div class="f-cap">${md(f.caption)}</div>` : ""}`;
    }).join("");
    openSheet(`<h3>Deep dive · ${md(r.title)}</h3>${r.lec ? `<div class="lec-src">📚 From your slides: ${esc(lecLabel(r))}</div>` : ""}
      ${r.tip ? `<div class="cmt" style="${topicVars(t)}"><span class="avatar">${t.emoji}</span><div><div class="meta">${esc(t.handle)} · <span class="pin">📌 Pinned · exam tip</span></div>${md(r.tip)}</div></div>` : ""}
      <div id="notes">${notes.map((n, i) => `<div class="cmt"><span class="avatar" style="--c1:#444;--c2:#888">🧑‍🎓</span><div><div class="meta">you · note<button class="del" data-i="${i}">delete</button></div>${esc(n)}</div></div>`).join("")}</div>
      <div class="transcript"><div class="meta" style="color:#999;font-size:12px">FULL TRANSCRIPT</div>${transcript}</div>
      <form class="note-form"><input maxlength="400" placeholder="Add a study note to this reel…" /><button>Post</button></form>`);
    const body = $("#sheetBody");
    $(".note-form", body).addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $("input", e.currentTarget), v = inp.value.trim();
      if (!v) return;
      (S.notes[id] = S.notes[id] || []).push(v);
      persist(); refreshRail(id); openDive(id);
    });
    $$(".del", body).forEach((b) => b.addEventListener("click", () => {
      S.notes[id].splice(+b.dataset.i, 1);
      persist(); refreshRail(id); openDive(id);
    }));
  }

  // ---------- views ----------
  let view = "feed";
  function setView(v) {
    view = v;
    $$(".view").forEach((x) => x.classList.toggle("active", x.id === "view-" + v));
    $$("#bottomnav button").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
    document.body.classList.toggle("feed-mode", v === "feed");
    closeSheet();
    if (v !== "feed") { if (player.el) togglePause(true); SOUND.stopSpeech(); SOUND.setPlaying(!!SOUND.musicOn); }
    else if (player.el && player.paused) togglePause(false);
    if (v === "explore") renderExplore();
    if (v === "quiz") renderQuiz();
    if (v === "saved") renderProfile();
  }
  $("#bottomnav").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.view === "feed" && view === "feed") { feed.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setView(b.dataset.view);
  });
  $("#brand").addEventListener("click", () => { setView("feed"); feed.scrollTo({ top: 0, behavior: "smooth" }); });

  function openInFeed(id, topic) {
    filter = topic || "all";
    renderChips();
    setView("feed");
    renderFeed(id);
  }

  function tile(r) {
    const t = topicById[r.topic];
    return `<button class="tile" data-id="${r.id}" style="${topicVars(t)}">${(window.COVERS || {})[r.topic] || ""}${r.frames.some((f) => f.type === "pic") ? `<span class="has-pic">🖼</span>` : ""}<span class="em">${t.emoji}</span>${sets.seen.has(r.id) ? `<span class="seen">✓ seen</span>` : ""}<span class="tt">${esc(r.title)}</span>${r.lec ? `<span class="lec-t">L${esc(r.lec)}</span>` : ""}</button>`;
  }
  function wireTiles(root, topicFilter) {
    $$(".tile", root).forEach((b) => b.addEventListener("click", () => openInFeed(b.dataset.id, topicFilter ? reelById[b.dataset.id].topic : "all")));
  }

  // Explore
  const search = $("#search");
  search.addEventListener("input", renderExplore);
  function renderExplore() {
    const q = search.value.trim().toLowerCase();
    const body = $("#exploreBody");
    if (q) {
      const words = q.split(/\s+/);
      const hits = REELS.filter((r) => { const t = reelText(r); return words.every((w) => t.includes(w)); });
      body.innerHTML = hits.length ? `<div class="sec-h">Results <small>${hits.length} reels</small></div><div class="grid">${hits.map(tile).join("")}</div>` : `<div class="empty">No reels mention “${esc(q)}”.</div>`;
      wireTiles(body, false);
      return;
    }
    body.innerHTML = TOPICS.map((t) => {
      const rs = REELS.filter((r) => r.topic === t.id);
      if (!rs.length) return "";
      const seen = rs.filter((r) => sets.seen.has(r.id)).length;
      return `<div class="sec-h"><span>${t.emoji} ${esc(t.name)}</span><small>${seen}/${rs.length} watched</small></div><div class="grid">${rs.map(tile).join("")}</div>`;
    }).join("");
    wireTiles(body, true);
  }

  // Quiz
  const POOL = [];
  REELS.forEach((r) => r.frames.forEach((f, k) => { if (f.type === "quiz") POOL.push({ key: f.key || `${r.id}#${k}`, reel: r, f }); }));
  const qs = { topic: "all", mode: "all", cur: null, right: 0, total: 0, streak: 0 };
  function pickQuestion() {
    let pool = POOL.filter((p) => qs.topic === "all" || p.reel.topic === qs.topic);
    if (qs.mode === "missed") pool = pool.filter((p) => S.quiz[p.key] === false);
    if (qs.mode === "new") pool = pool.filter((p) => !(p.key in S.quiz));
    if (!pool.length) return null;
    const others = pool.filter((p) => !qs.cur || p.key !== qs.cur.key);
    const from = others.length ? others : pool;
    return from[(Math.random() * from.length) | 0];
  }
  function renderQuiz(fresh = true) {
    if (fresh || !qs.cur) qs.cur = pickQuestion();
    const answered = Object.values(S.quiz);
    const allRight = answered.filter(Boolean).length;
    const body = $("#quizBody");
    const opts = `<option value="all">All topics (${POOL.length} questions)</option>` + TOPICS.map((t) => {
      const n = POOL.filter((p) => p.reel.topic === t.id).length;
      return n ? `<option value="${t.id}" ${qs.topic === t.id ? "selected" : ""}>${t.emoji} ${esc(t.name)} (${n})</option>` : "";
    }).join("");
    const p = qs.cur;
    body.innerHTML = `
      <div class="qv-top">
        <div class="qv-score">🔥 ${qs.streak} streak <small>· session ${qs.right}/${qs.total} · all-time ${allRight}/${answered.length}</small></div>
      </div>
      <select class="topic-select">${opts}</select>
      <div class="seg-ctl" style="margin-bottom:14px">
        <button data-m="all" class="${qs.mode === "all" ? "on" : ""}">Random</button>
        <button data-m="new" class="${qs.mode === "new" ? "on" : ""}">Unanswered</button>
        <button data-m="missed" class="${qs.mode === "missed" ? "on" : ""}">Review missed</button>
      </div>
      ${p ? `<div class="qcard" style="${topicVars(topicById[p.reel.topic])}">
        <div class="qmeta">${topicById[p.reel.topic].emoji} ${esc(topicById[p.reel.topic].name)} · from “${esc(p.reel.title)}”</div>
        <div class="qbox"><div class="quiz-q">${md(p.f.q)}</div>
          <div class="opts">${p.f.options.map((o, k) => `<button class="opt" data-k="${k}">${String.fromCharCode(65 + k)}. ${md(o)}</button>`).join("")}</div>
          <div class="quiz-fb"></div></div>
        <div class="qactions"><button class="btn nextq">Next question →</button><button class="btn ghost watch">▶ Watch the reel</button></div>
      </div>` : `<div class="empty">${qs.mode === "missed" ? "No missed questions here. Nice! 💪" : "Nothing left in this set."}</div>`}`;
    $(".topic-select", body).addEventListener("change", (e) => { qs.topic = e.target.value; renderQuiz(); });
    $$(".seg-ctl button", body).forEach((b) => b.addEventListener("click", () => { qs.mode = b.dataset.m; renderQuiz(); }));
    if (!p) return;
    const box = $(".qbox", body);
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".opt");
      if (!b || box.classList.contains("answered")) return;
      const ok = +b.dataset.k === p.f.answer;
      qs.total++; if (ok) { qs.right++; qs.streak++; } else qs.streak = 0;
      answerQuiz(box, p.f, +b.dataset.k, p.key);
      $(".qv-score", body).innerHTML = `🔥 ${qs.streak} streak <small>· session ${qs.right}/${qs.total}</small>`;
    });
    $(".nextq", body).addEventListener("click", () => renderQuiz());
    $(".watch", body).addEventListener("click", () => openInFeed(p.reel.id, "all"));
  }

  // Profile
  let profTab = "saved";
  function renderProfile() {
    const answered = Object.values(S.quiz);
    const acc = answered.length ? Math.round((answered.filter(Boolean).length / answered.length) * 100) + "%" : "–";
    const bars = TOPICS.map((t) => {
      const rs = REELS.filter((r) => r.topic === t.id);
      const seen = rs.filter((r) => sets.seen.has(r.id)).length;
      return `<div class="bar-row" style="${topicVars(t)}"><span>${t.emoji} ${esc(t.name)}</span><div class="bar"><i style="width:${(seen / rs.length) * 100}%"></i></div><span>${seen}/${rs.length}</span></div>`;
    }).join("");
    const items = (profTab === "saved" ? REELS.filter((r) => sets.saved.has(r.id)) : REELS.filter((r) => sets.liked.has(r.id)));
    const body = $("#savedBody");
    body.innerHTML = `
      <div class="prof"><span class="avatar">🧑‍💻</span>
        <div class="pstats"><div><b>${sets.seen.size}/${REELS.length}</b><span>watched</span></div><div><b>${answered.length}</b><span>answered</span></div><div><b>${acc}</b><span>accuracy</span></div></div></div>
      <div class="bio"><b>future OS final survivor</b><br/>Progress through every exam topic. Watch reels to fill the bars.</div>
      <div class="bars">${bars}</div>
      <div class="tabs"><button data-t="saved" class="${profTab === "saved" ? "on" : ""}">★ Saved (${sets.saved.size})</button><button data-t="liked" class="${profTab === "liked" ? "on" : ""}">♥ Liked (${sets.liked.size})</button></div>
      ${items.length ? `<div class="grid">${items.map(tile).join("")}</div>` : `<div class="empty">${profTab === "saved" ? "Tap ☆ on a reel to save it for review." : "Double-tap a reel to like it."}</div>`}
      <button class="reset">Reset all progress</button>`;
    $$(".tabs button", body).forEach((b) => b.addEventListener("click", () => { profTab = b.dataset.t; renderProfile(); }));
    wireTiles(body, false);
    $(".reset", body).addEventListener("click", () => {
      const btn = $(".reset", body);
      if (!btn.dataset.armed) { btn.dataset.armed = "1"; btn.textContent = "Tap again to erase watched, likes, saves, notes & quiz history"; return; }
      Object.assign(S, blank());
      for (const k in sets) sets[k].clear();
      persist(); renderProfile();
      toast("Progress reset");
    });
  }

  // ---------- autoplay toggle ----------
  const autoBtn = $("#autoBtn");
  const syncAuto = () => autoBtn.classList.toggle("on", !!S.autoNext);
  autoBtn.addEventListener("click", () => { S.autoNext = !S.autoNext; persist(); syncAuto(); toast(S.autoNext ? "Auto-advance to next reel: ON" : "Auto-advance: OFF"); });
  syncAuto();

  // ---------- sound ----------
  const musicBtn = $("#musicBtn"), voiceBtn = $("#voiceBtn");
  function syncSound() {
    musicBtn.textContent = SOUND.musicOn ? "🔊" : "🔇";
    musicBtn.classList.toggle("on", SOUND.musicOn);
    voiceBtn.classList.toggle("on", SOUND.voiceOn);
    $$(".audio .snd").forEach((x) => (x.textContent = SOUND.musicOn ? "🔊" : "🔇"));
    document.body.classList.toggle("music-on", SOUND.musicOn);
  }
  function toggleMusic() {
    const on = !SOUND.musicOn;
    if (!SOUND.setMusic(on)) return toast("Audio isn't available in this browser");
    if (on && player.el) { SOUND.setTopic(player.reel.topic, player.reel.id); SOUND.setPlaying(!player.paused); }
    S.music = on; persist(); syncSound();
    toast(on ? "🎵 Lofi kernel beats on" : "Music off");
  }
  function toggleVoice() {
    if (!SOUND.hasVoice) return toast("Narration isn't supported in this browser");
    const on = SOUND.setVoice(!SOUND.voiceOn);
    S.voice = on; persist(); syncSound();
    toast(on ? "🗣 Narration on — slides wait for the voice" : "Narration off");
    if (player.el && view === "feed") showFrame(player.idx);
  }
  musicBtn.addEventListener("click", toggleMusic);
  voiceBtn.addEventListener("click", toggleVoice);
  // restore saved preferences; browsers need a tap before audio can start
  if (S.music || S.voice) {
    const unlock = () => {
      if (S.music) SOUND.setMusic(true);
      if (S.voice) SOUND.setVoice(true);
      if (player.el) { SOUND.setTopic(player.reel.topic, player.reel.id); if (S.voice) showFrame(player.idx); }
      syncSound();
    };
    document.addEventListener("pointerdown", unlock, { once: true, capture: true });
    document.addEventListener("keydown", unlock, { once: true, capture: true });
  }
  syncSound();

  // ---------- keyboard ----------
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea, select")) { if (e.key === "Escape") e.target.blur(); return; }
    if (e.key === "Escape") return closeSheet();
    if (view !== "feed" || !player.el) return;
    const k = e.key.toLowerCase();
    if (k === "arrowdown" || k === "j") { e.preventDefault(); goReel(1); }
    else if (k === "arrowup" || k === "k") { e.preventDefault(); goReel(-1); }
    else if (k === "arrowright") { e.preventDefault(); if (player.el.classList.contains("ended")) showFrame(0); else next(false); }
    else if (k === "arrowleft") { e.preventDefault(); prev(); }
    else if (k === " ") { e.preventDefault(); togglePause(); }
    else if (k === "m") toggleMusic();
    else if (k === "n") toggleVoice();
    else if (k === "l") toggleLike(player.el);
    else if (k === "s") toggleSave(player.el);
    else if (k === "c") sheetOpen() ? closeSheet() : openDive(player.reel.id);
    else if (/^[1-4]$/.test(k)) {
      const fr = $$(".frame", player.el)[player.idx];
      const b = fr && fr.classList.contains("quiz") && $$(".opt", fr)[+k - 1];
      if (b) b.click();
    }
  });

  // ---------- boot ----------
  const startId = (location.hash.match(/^#(?:r=)?([\w-]+)$/) || [])[1];
  document.body.classList.add("feed-mode");
  renderChips();
  renderFeed(reelById[startId] ? startId : null);
})();
