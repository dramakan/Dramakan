"use strict";

const DIRECT_VAST = "https://loyal-product.com/d/mLFSzid.GcNSvsZtGyUa/VePmK9tuqZsU_lMk/PbTSc/2/M/zeQw1tMgTFcitGN/zzY/zcN/DpUUynMSQk";
const HILLTOP_URLS = [
    "//untimely-hello.com/b.XjV/sbdaG_lq0bYIWwcz/ueJmI9YuxZ/U/l/knPaTPcI2vNQDjAg5SMwTIcYtcNvzsYG0kMQD/kZy/M/QQ",
    "//untimely-hello.com/b/X.VMsFd/GWlq0fYzW/c_/weYmJ9du/Z/Uolrk/PvTnc/2cNoD/Av4/O/TLMytCNMzUYG0nMkDpgS5NNiwI"
];
const FALLBACK_SECS = 5;
const SKIP_AFTER = null;
const DEFAULT_AVATAR = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%238b8b96'><path d='M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0 14.2c-2.5 0-4.7-1.3-6-3.2 0-2 4-3.1 6-3.1s6 1.1 6 3.1c-1.3 1.9-3.5 3.2-6 3.2z'/></svg>";

let cleanups = [];

export function unmount() {
    cleanups.forEach((fn) => { try { fn(); } catch {} });
    cleanups = [];
}

export async function mount(root, Vybe) {
    unmount();

    const dramaId = new URLSearchParams(location.search).get("id");
    if (!dramaId) return Vybe.navigate("index.html");

    const ac = new AbortController();
    const { signal } = ac;
    const $ = (id) => root.querySelector(`#${id}`);
    const WORKER_REEL = `${Vybe.PROXY}/dk-reel`;

    let currentUser = null, isVipUser = Vybe.isVip(), activeData = null, activeImdbId = null, activeTmdbId = null;
    let seasonsArr = [1], episodeRuntimes = {}, profileMyList = [], activeProfileIdx = 0;
    let currentSeason = 1, currentEpisode = 1;
    let cachedStream = { key: null, target: null, sourceId: null };
    let reelPreloadPromise = null, preloadedReel = null, reelPlaying = false, reelLock = false, reelMode = "preroll";
    let midRollId = null, midRollSecs = 0, midRollMarks = [], firedMarks = new Set();
    let fallbackTimer = null, breakTimer = null, pillTimer = null, pendingDownload = false;
    let loadEpisodeFn = null;

    let authDone = false, authResolve;
    const authReady = new Promise((r) => { authResolve = () => { if (!authDone) { authDone = true; r(); } }; });

    cleanups.push(() => {
        ac.abort();
        clearInterval(midRollId);
        clearInterval(fallbackTimer);
        clearInterval(breakTimer);
        clearTimeout(pillTimer);
        const v = $("dk-reel-video");
        if (v) { v.pause(); v.removeAttribute("src"); v.load(); }
        const f = $("video-player-iframe");
        if (f) f.src = "about:blank";
    });

    const unlockKey = (s, e) => `dk_ep_unlocked_${dramaId}_s${s}_e${e}`;
    const isUnlocked = (s = currentSeason, e = currentEpisode) => isVipUser || sessionStorage.getItem(unlockKey(s, e)) === "true";

    // Dynamic HilltopAds Injection (works on both Direct & SPA navigations)
    if (!Vybe.isVip()) {
        root.querySelectorAll(".v-ad-band[data-hilltop-slot]").forEach((band, idx) => {
            const st = band.querySelector(".w-ad-stage");
            const src = HILLTOP_URLS[idx];
            if (!st || !src) return;
            const s = document.createElement("script");
            s.src = src;
            s.async = true;
            s.referrerPolicy = "no-referrer-when-downgrade";
            st.appendChild(s);

            const hasAd = () => [...st.querySelectorAll("iframe,ins,img,a,div")].some((n) => {
                const r = n.getBoundingClientRect();
                return r.width >= 50 && r.height >= 40;
            });
            const mo = new MutationObserver(() => { if (hasAd()) band.style.display = "flex"; });
            mo.observe(st, { childList: true, subtree: true });
            const t = setTimeout(() => { if (!hasAd()) band.style.display = "none"; }, 7500);
            cleanups.push(() => { mo.disconnect(); clearTimeout(t); });
        });
    }

    // Post-Ad Autoplay Helper
    function mountAndAutoPlay(iframe, url, msg) {
        if (!iframe || !url) return;
        let finalUrl = url;
        try {
            const u = new URL(url, location.origin);
            u.searchParams.set("autoplay", "1");
            u.searchParams.set("autoPlay", "true");
            u.searchParams.set("play", "1");
            finalUrl = u.toString();
        } catch {}
        const sendPlay = () => {
            try { iframe.focus(); } catch {}
            ["play", { action: "play" }, { type: "play" }, { command: "play" }, { event: "command", func: "playVideo", args: "" }].forEach((m) => {
                try { iframe.contentWindow?.postMessage(m, "*"); } catch {}
            });
        };
        iframe.addEventListener("load", () => { sendPlay(); setTimeout(sendPlay, 350); }, { once: true, signal });
        iframe.src = finalUrl;
        try { iframe.focus(); } catch {}
        if (msg) {
            $("dk-autoplay-pill-text").textContent = msg;
            $("dk-autoplay-pill").classList.add("visible");
            clearTimeout(pillTimer);
            pillTimer = setTimeout(() => $("dk-autoplay-pill")?.classList.remove("visible"), 2200);
        }
    }

    // VAST Reel Engine
    const detectAdBlock = () => {
        const b = document.createElement("div");
        b.className = "adsbox ad-banner pub_300x250";
        b.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;";
        document.body.appendChild(b);
        const blocked = b.offsetHeight === 0 || getComputedStyle(b).display === "none";
        b.remove();
        return blocked;
    };
    const fireBeacons = (urls = []) => urls.forEach((u) => {
        if (u) fetch(u.trim(), { mode: "no-cors", keepalive: true }).catch(() => { new Image().src = u.trim(); });
    });

    function parseVast(xmlText, col) {
        const xml = new DOMParser().parseFromString(xmlText.replace(/^\uFEFF/, "").trim(), "text/xml");
        const tags = (n) => [...xml.getElementsByTagName("*")].filter((x) => x.localName.toLowerCase() === n.toLowerCase());
        tags("Impression").forEach((n) => n.textContent.trim() && col.impressions.push(n.textContent.trim()));
        tags("Tracking").forEach((n) => {
            const ev = (n.getAttribute("event") || "").trim(), v = n.textContent.trim();
            if (ev && v) (col.tracking[ev] ||= []).push(v);
        });
        tags("ClickTracking").forEach((n) => n.textContent.trim() && col.clickTrackings.push(n.textContent.trim()));
        const ct = tags("ClickThrough")[0]?.textContent.trim();
        if (ct && !col.clickThrough) col.clickThrough = ct;
        const wrap = tags("VASTAdTagURI")[0]?.textContent.trim();
        if (wrap) return { wrap };
        const files = tags("MediaFile")
            .map((n) => ({ t: (n.getAttribute("type") || "").toLowerCase(), url: n.textContent.trim() }))
            .filter((m) => m.url.startsWith("http"));
        return { mediaUrl: (files.find((m) => m.t.includes("mp4")) || files.find((m) => m.t.includes("webm")) || files[0])?.url || null };
    }

    async function resolveDirectVast(url, depth = 0, col = { impressions: [], tracking: {}, clickTrackings: [], clickThrough: "" }) {
        if (!url || depth > 4) return { status: "no_fill" };
        let r;
        try { r = await fetch(url, { mode: "cors", credentials: "omit", signal }); }
        catch { return { status: detectAdBlock() ? "blocked" : "no_fill" }; }
        if (!r.ok) return { status: "no_fill" };
        const txt = await r.text();
        if (!txt.includes("<")) return { status: "no_fill" };
        const p = parseVast(txt, col);
        if (p.wrap) return resolveDirectVast(p.wrap, depth + 1, col);
        return p.mediaUrl ? { status: "ready", data: { mediaUrl: p.mediaUrl, ...col } } : { status: "no_fill" };
    }

    async function fetchReelAd() {
        try {
            const c = new AbortController();
            const t = setTimeout(() => c.abort(), 4500);
            const r = await fetch(`${WORKER_REEL}?cb=${Date.now()}`, { signal: c.signal });
            clearTimeout(t);
            if (r.ok) {
                const j = await r.json();
                if (j?.ok && j.mediaUrl) return { status: "ready", data: j };
                if (j?.reason === "no_fill") return { status: "no_fill" };
            }
        } catch {}
        return resolveDirectVast(DIRECT_VAST);
    }

    function preloadReel(force = false) {
        if (force) { reelPreloadPromise = null; preloadedReel = null; }
        if (reelPreloadPromise) return reelPreloadPromise;
        return (reelPreloadPromise = fetchReelAd().then((res) => {
            if (signal.aborted) return res;
            preloadedReel = res;
            if (res.status === "ready" && res.data?.mediaUrl) {
                const v = $("dk-reel-video");
                if (v) { v.src = res.data.mediaUrl; v.load(); }
            }
            return res;
        }));
    }

    const authTimeout = setTimeout(() => {
        if (!authDone && !signal.aborted) {
            $("video-loading-spinner").style.display = "none";
            if (!isUnlocked()) { $("dk-stream-gate").style.display = "flex"; preloadReel(); }
            authResolve();
        }
    }, 3200);
    cleanups.push(() => clearTimeout(authTimeout));

    // Shared Firebase Instance
    const { auth, db, au, fs } = await Vybe.getFb();
    if (signal.aborted) return;

    function updateMyListBtn() {
        const btn = $("add-to-list-btn");
        if (!btn) return;
        const inL = profileMyList.some((x) => String(x.id) === String(dramaId));
        btn.classList.toggle("in-list", inL);
        btn.innerHTML = inL ? '<i class="fas fa-check"></i>' : '<i class="fas fa-plus"></i>';
    }

    let unsubUser = null, unsubHist = null;
    const unsubAuth = au.onAuthStateChanged(auth, async (user) => {
        if (signal.aborted) return;
        currentUser = user;
        unsubUser?.(); unsubHist?.();
        const cAv = $("current-user-avatar");

        if (user) {
            try {
                const sub = await import("./subscription.js");
                const st = await sub.getSubscriptionStatus(db, user.uid);
                sub.applySubscriptionPrivileges(st);
                const p = (st?.plan || "") + " " + (localStorage.getItem("dramakan_user_plan") || "");
                isVipUser = /Plus|Premium|Elite|Crown|VIP/.test(p);
            } catch {
                isVipUser = /Plus|Premium|Elite|Crown|VIP/.test(localStorage.getItem("dramakan_user_plan") || "");
            }

            $("video-loading-spinner").style.display = "none";
            if (isUnlocked()) $("dk-stream-gate").style.display = "none";
            else { $("dk-stream-gate").style.display = "flex"; preloadReel(); }
            authResolve();

            unsubUser = fs.onSnapshot(fs.doc(db, "users", user.uid), (snap) => {
                if (!snap.exists()) return;
                const d = snap.data();
                let prof = { avatar: d.avatarUrl || user.photoURL || DEFAULT_AVATAR };
                if (d.profiles?.length) {
                    activeProfileIdx = Math.max(0, d.profiles.findIndex((p) => p.id === localStorage.getItem("dramakan_active_profile_id")));
                    prof = d.profiles[activeProfileIdx];
                    profileMyList = prof.myList || [];
                } else profileMyList = d.myList || [];
                profileMyList.forEach((i) => { i.id = String(i.id || i.tmdbId); });
                updateMyListBtn();
                const av = prof.avatar || DEFAULT_AVATAR;
                if (cAv && (av.includes("http") || av.includes("data:image"))) cAv.src = av;
            });

            unsubHist = fs.onSnapshot(fs.doc(db, "users", user.uid, "history", String(dramaId)), (h) => {
                if (!h.exists()) return;
                const s = +h.data().season, e = +h.data().episode;
                if (s && e && (s !== currentSeason || e !== currentEpisode)) loadEpisodeFn?.(s, e, true, false);
            }, () => {});
        } else {
            isVipUser = false;
            if (cAv) cAv.src = DEFAULT_AVATAR;
            $("video-loading-spinner").style.display = "none";
            if (isUnlocked()) $("dk-stream-gate").style.display = "none";
            else { $("dk-stream-gate").style.display = "flex"; preloadReel(); }
            authResolve();
        }
    });
    cleanups.push(() => { unsubAuth?.(); unsubUser?.(); unsubHist?.(); });

    // TMDB Fallback Builder
    async function fetchFromTmdb(id) {
        let mt = "tv", r = await fetch(`${Vybe.API}/tv/${id}?append_to_response=external_ids,credits`, { signal });
        if (!r.ok) { mt = "movie"; r = await fetch(`${Vybe.API}/movie/${id}?append_to_response=external_ids,credits`, { signal }); }
        if (!r.ok) throw new Error(`Title unavailable (HTTP ${r.status})`);
        const d = await r.json();
        const seasons = mt === "tv" && d.seasons ? d.seasons.filter((s) => s.season_number > 0).map((s) => s.episode_count || 1) : [1];
        return {
            id: String(id),
            title: d.name || d.title || "Untitled",
            synopsis: d.overview || "No overview available.",
            img: d.poster_path ? `${Vybe.IMG}/w500${d.poster_path}` : "default-poster.jpg",
            backdrop_path: d.backdrop_path || "",
            imdbId: d.external_ids?.imdb_id || "",
            tmdbId: String(id),
            year: (d.first_air_date || d.release_date || "").slice(0, 4),
            seasons: seasons.length ? seasons : [1],
            totalEps: seasons.reduce((a, b) => a + b, 0) || 1,
            type: mt === "movie" ? "Movie" : "Show",
            runtime: mt === "movie" ? (d.runtime || 115) : (d.episode_run_time?.[0] || 45),
            vote_average: d.vote_average,
            actors: (d.credits?.cast || []).slice(0, 6).map((c) => c.name)
        };
    }

    // Boot Show Data & Player
    try {
        const snap = await fs.getDoc(fs.doc(db, "dramas", dramaId));
        if (signal.aborted) return;
        activeData = snap.exists() ? { ...snap.data(), id: dramaId } : await fetchFromTmdb(dramaId);
        if (signal.aborted) return;

        activeTmdbId = activeData.tmdbId || dramaId;
        const candImdb = activeData.imdbId || activeData.imdb_id || (String(activeData.imdb || "").startsWith("tt") ? activeData.imdb : "");
        activeImdbId = candImdb && String(candImdb).startsWith("tt") ? String(candImdb).trim() : null;
        const isMovie = Boolean(activeData.type?.toLowerCase().includes("movie"));
        const mt = isMovie ? "movie" : "tv";

        const tasks = [];
        if (activeTmdbId && !String(activeTmdbId).startsWith("tt")) {
            if (!activeImdbId) tasks.push(fetch(`${Vybe.API}/${mt}/${activeTmdbId}/external_ids`, { signal }).then((r) => r.ok ? r.json() : null).then((d) => { if (d?.imdb_id) activeImdbId = activeData.imdbId = d.imdb_id; }).catch(() => {}));
            if (isMovie && !activeData.runtime) tasks.push(fetch(`${Vybe.API}/movie/${activeTmdbId}`, { signal }).then((r) => r.ok ? r.json() : null).then((d) => { if (d?.runtime) activeData.runtime = d.runtime; }).catch(() => {}));
            tasks.push(fetch(`${Vybe.API}/${mt}/${activeTmdbId}/similar?page=1`, { signal }).then((r) => r.ok ? r.json() : null).then((d) => { activeData.similar = d?.results || []; }).catch(() => {}));
        }
        await Promise.all(tasks);
        if (signal.aborted) return;

        root.querySelectorAll(".w-skel").forEach((el) => el.classList.remove("w-skel"));
        $("ui-title").textContent = activeData.title;
        $("ui-synopsis").textContent = activeData.synopsis || "No overview available.";
        $("ui-year").textContent = activeData.year || "New";
        const totalEps = activeData.totalEps || (activeData.seasons || [1]).reduce((a, b) => a + b, 0);
        $("ui-eps").textContent = isMovie ? "Movie" : `${totalEps} Episodes`;
        const ratingVal = parseFloat(activeData.vote_average || (!String(activeData.imdb || "").startsWith("tt") ? activeData.imdb : ""));
        $("ui-tmdb-score").textContent = Number.isFinite(ratingVal) ? `${Math.round(ratingVal * 10)}% Match` : "New";

        if (activeData.actors?.length) $("ui-cast-inline-names").textContent = activeData.actors.join(", ");
        else $("hero-cast-inline").hidden = true;

        const bgSrc = activeData.backdrop_path ? `${Vybe.IMG}/w300${activeData.backdrop_path}` : activeData.img;
        const gateSrc = activeData.backdrop_path ? `${Vybe.IMG}/w780${activeData.backdrop_path}` : activeData.img;
        if (bgSrc) { const ab = $("ambilight-bg"); ab.onload = () => ab.classList.add("loaded"); ab.src = bgSrc; }
        if (gateSrc) $("dk-stream-gate").style.backgroundImage = `url('${gateSrc}')`;

        // More Like This Rail (Uses global .v-card styling)
        const recsEl = $("ui-recs");
        const mySet = Vybe.savedIds();
        const sims = (activeData.similar || []).filter((r) => r.poster_path).slice(0, 12);
        recsEl.innerHTML = "";
        if (sims.length) {
            const frag = document.createDocumentFragment();
            sims.forEach((r) => {
                const id = String(r.id);
                const title = r.name || r.title || "Untitled";
                const poster = `${Vybe.IMG}/w342${r.poster_path}`;
                const inL = mySet.has(id);
                const card = document.createElement("div");
                card.className = "v-card";
                card.dataset.id = id; card.dataset.title = title; card.dataset.img = poster;
                card.innerHTML = `<a href="watch.html?id=${encodeURIComponent(id)}"><div class="v-poster"><img src="${poster}" alt="" loading="lazy"></div><div class="v-title"></div><div class="v-sub"></div></a><button type="button" class="v-add ${inL ? "active" : ""}" data-rec-add="1" aria-label="My List"><i class="fas ${inL ? "fa-check" : "fa-plus"}"></i></button>`;
                card.querySelector("img").alt = title;
                card.querySelector(".v-title").textContent = title;
                card.querySelector(".v-sub").textContent = r.vote_average ? `★ ${r.vote_average.toFixed(1)}` : "HD";
                frag.appendChild(card);
            });
            recsEl.appendChild(frag);
        } else {
            recsEl.innerHTML = '<p style="color:var(--muted);font-size:0.86rem;">No similar titles found.</p>';
        }

        recsEl.addEventListener("click", (e) => {
            const b = e.target.closest("[data-rec-add]");
            if (!b) return;
            e.preventDefault(); e.stopPropagation();
            const c = b.closest(".v-card");
            Vybe.toggleMyList(b, c.dataset.title, c.dataset.img, `watch.html?id=${c.dataset.id}`, c.dataset.id);
        }, { signal });

        // Main My List Toggle
        $("add-to-list-btn").addEventListener("click", async () => {
            if (!currentUser) return Vybe.toast("Sign in to save to My List");
            const idx = profileMyList.findIndex((i) => String(i.id) === String(dramaId));
            if (idx > -1) { profileMyList.splice(idx, 1); Vybe.toast("Removed from My List"); }
            else { profileMyList.push({ id: String(dramaId), title: activeData.title, img: activeData.img, link: `watch.html?id=${dramaId}`, timestamp: Date.now() }); Vybe.toast("Added to My List"); }
            updateMyListBtn();
            try {
                const ref = fs.doc(db, "users", currentUser.uid);
                const s = await fs.getDoc(ref);
                if (s.exists()) {
                    const d = s.data();
                    if (d.profiles?.length) { d.profiles[activeProfileIdx].myList = profileMyList; await fs.updateDoc(ref, { profiles: d.profiles }); }
                    else await fs.updateDoc(ref, { myList: profileMyList });
                }
            } catch {}
        }, { signal });

        // Seasons & Episodes
        seasonsArr = activeData.seasons || [activeData.totalEps || 1];
        let initS = 1, initE = 1;
        try {
            const h = (JSON.parse(localStorage.getItem("dramakan_history")) || {})[dramaId];
            if (h?.season && h?.episode) { initS = +h.season; initE = +h.episode; }
            else {
                const raw = localStorage.getItem(`dramakan_ep_${dramaId}`);
                if (raw && raw !== "0") [initS, initE] = raw.includes("-") ? raw.split("-").map(Number) : [1, +raw];
            }
        } catch {}
        currentSeason = initS; currentEpisode = initE;

        const dd = $("custom-season-dropdown"), ddMenu = $("season-tray-menu"), ddLabel = $("season-tray-label");
        const syncSeasonUI = (s) => {
            ddLabel.textContent = `Season ${s}`;
            ddMenu.querySelectorAll(".season-opt").forEach((o) => o.classList.toggle("active", +o.dataset.v === +s));
        };

        const epListEl = $("episodes-list-container");

        async function renderEpisodeGrid(sNum) {
            currentSeason = +sNum;
            syncSeasonUI(currentSeason);
            epListEl.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted);font-size:0.84rem;"><i class="fas fa-circle-notch fa-spin"></i> Loading...</div>';
            let count = seasonsArr[currentSeason - 1] || 1, epsData = null;
            if (!isMovie && activeTmdbId) {
                try {
                    const r = await fetch(`${Vybe.API}/tv/${activeTmdbId}/season/${currentSeason}`, { signal });
                    if (r.ok) { const j = await r.json(); if (j.episodes?.length) { epsData = j.episodes; count = seasonsArr[currentSeason - 1] = epsData.length; } }
                } catch {}
            }
            if (signal.aborted) return;
            const frag = document.createDocumentFragment();
            for (let i = 1; i <= count; i++) {
                const info = epsData?.[i - 1];
                let title = isMovie ? "Full Movie" : `Episode ${i}`;
                if (info?.name && !new RegExp(`^Episode\\s*${i}$`, "i").test(info.name.trim())) title = isMovie ? info.name.trim() : `${i}. ${info.name.trim()}`;
                const mins = info?.runtime ? +info.runtime : (+activeData.runtime || (isMovie ? 115 : 45));
                episodeRuntimes[`${currentSeason}-${i}`] = mins;

                const btn = document.createElement("button");
                btn.type = "button"; btn.className = "ep-row";
                btn.dataset.s = currentSeason; btn.dataset.e = i;
                btn.innerHTML = `<div class="ep-badge">${isMovie ? '<i class="fas fa-play"></i>' : i}</div><div class="ep-meta"><h4></h4><span>${mins} min</span></div>`;
                btn.querySelector("h4").textContent = title;
                frag.appendChild(btn);
            }
            epListEl.innerHTML = ""; epListEl.appendChild(frag);
            updateEpStates();
        }

        function updateEpStates() {
            epListEl.querySelectorAll(".ep-row").forEach((r) => {
                const act = +r.dataset.s === currentSeason && +r.dataset.e === currentEpisode;
                r.classList.toggle("active", act);
                const m = episodeRuntimes[`${r.dataset.s}-${r.dataset.e}`] || 45;
                r.querySelector(".ep-meta span").textContent = act ? `Now Playing · ${m} min` : `${m} min`;
            });
            const maxE = seasonsArr[currentSeason - 1] || 1;
            $("btn-prev-ep").classList.toggle("disabled", currentEpisode <= 1 && currentSeason <= 1);
            $("btn-next-ep").classList.toggle("disabled", currentEpisode >= maxE && currentSeason >= seasonsArr.length);
        }

        if (seasonsArr.length > 1) {
            dd.hidden = false;
            ddMenu.innerHTML = seasonsArr.map((cnt, i) => `<div class="season-opt ${i + 1 === initS ? "active" : ""}" data-v="${i + 1}"><span>Season ${i + 1}</span><span>${cnt} Eps</span></div>`).join("");
            $("season-tray-trigger").addEventListener("click", (e) => { e.stopPropagation(); dd.classList.toggle("open"); }, { signal });
            ddMenu.addEventListener("click", (e) => {
                const opt = e.target.closest(".season-opt");
                if (!opt) return;
                dd.classList.remove("open");
                renderEpisodeGrid(+opt.dataset.v);
            }, { signal });
            document.addEventListener("click", (e) => { if (!dd.contains(e.target)) dd.classList.remove("open"); }, { signal });
        }

        epListEl.addEventListener("click", (e) => {
            const row = e.target.closest(".ep-row");
            if (!row) return;
            $("video-wrapper").scrollIntoView({ behavior: "smooth", block: "nearest" });
            loadEpisodeFn?.(+row.dataset.s, +row.dataset.e, false, true);
        }, { signal });

        // Gate, Reel & Mid-Roll Flow
        const gate = $("dk-stream-gate"), gateStart = $("dk-gate-start"), gateActs = $("dk-gate-actions");
        const waitBox = $("dk-wait-box"), shieldBox = $("dk-shield-box"), reelStage = $("dk-reel-stage"), reelVid = $("dk-reel-video"), vipDrawer = $("dk-vip-drawer");

        const stopMidRoll = () => { clearInterval(midRollId); clearInterval(breakTimer); $("dk-break-notice").style.display = "none"; midRollSecs = 0; midRollMarks = []; firedMarks.clear(); };
        const startMidRoll = (mins) => {
            stopMidRoll();
            if (isVipUser || !mins || mins <= 60) return;
            midRollMarks = mins <= 95 ? [1500, 3000] : [1500, 3300, 5100];
            midRollId = setInterval(() => {
                if (isVipUser || document.hidden || reelPlaying || reelLock || gate.style.display === "flex") return;
                midRollSecs++;
                for (const m of midRollMarks) {
                    if (!firedMarks.has(m) && midRollSecs === m - 15) preloadReel(true);
                    if (!firedMarks.has(m) && midRollSecs >= m) {
                        firedMarks.add(m);
                        let w = 5;
                        $("dk-break-notice").style.display = "inline-flex";
                        $("dk-break-notice-text").textContent = `Ad break in ${w}s`;
                        clearInterval(breakTimer);
                        breakTimer = setInterval(() => {
                            if (--w <= 0) { clearInterval(breakTimer); $("dk-break-notice").style.display = "none"; gate.style.display = "flex"; gateStart.style.display = "none"; launchReel("midroll"); }
                            else $("dk-break-notice-text").textContent = `Ad break in ${w}s`;
                        }, 1000);
                        break;
                    }
                }
            }, 1000);
        };

        const runDownload = () => {
            const url = isMovie ? (activeImdbId ? `https://nxsha.space/dl/movie/${activeImdbId}` : "") : `https://nxsha.space/dl/tv/${activeTmdbId}/${currentSeason}/${currentEpisode}`;
            if (!url) return Vybe.toast("Download unavailable for this title yet");
            window.open(url, "_blank", "noopener,noreferrer");
        };

        const idCandidates = () => {
            const custom = localStorage.getItem(`dramakan_custom_id_${dramaId}`)?.trim();
            return [...new Set([custom, activeImdbId, activeTmdbId && String(activeTmdbId)].filter(Boolean))];
        };

        async function resolveStream(sParam, eParam) {
            const cands = idCandidates(), key = `${cands.join(",")}_${sParam}_${eParam}`;
            if (cachedStream.key === key && cachedStream.target) return cachedStream;
            for (const cid of cands) {
                try {
                    const r = await fetch(`${Vybe.PROXY}/stream-gateway/nxsha/${cid}/${sParam}/${eParam}`, { signal });
                    if (r.ok) { const j = await r.json(); if (j?.target) return (cachedStream = { key, target: j.target, sourceId: cid }); }
                } catch {}
            }
            return null;
        }

        function resetGate(s, e) {
            clearInterval(fallbackTimer); clearInterval(breakTimer);
            reelPlaying = reelLock = false; reelMode = "preroll";
            reelVid.pause(); reelVid.removeAttribute("src"); reelVid.load();
            $("dk-reel-fill").style.width = "0%"; $("dk-reel-skip-btn").hidden = true;
            reelStage.style.display = vipDrawer.style.display = waitBox.style.display = shieldBox.style.display = "none";
            gateStart.style.display = gateActs.style.display = "flex";
            $("dk-gate-ep-label").textContent = isMovie ? "HD MOVIE" : `S${s} · EP ${e}`;
            gate.style.display = "flex";
        }

        async function finishReel() {
            reelPlaying = reelLock = false; clearInterval(fallbackTimer);
            reelVid.pause(); reelVid.removeAttribute("src"); reelVid.load();
            reelStage.style.display = vipDrawer.style.display = gate.style.display = "none";
            const iframe = $("video-player-iframe");

            if (reelMode === "preroll") {
                sessionStorage.setItem(unlockKey(currentSeason, currentEpisode), "true");
                const res = await resolveStream(isMovie ? "movie" : currentSeason, isMovie ? "1" : currentEpisode);
                if (res?.target) {
                    mountAndAutoPlay(iframe, res.target, "Ad complete · Starting video...");
                    startMidRoll(episodeRuntimes[`${currentSeason}-${currentEpisode}`] || +activeData.runtime || 45);
                } else loadEpisodeFn?.(currentSeason, currentEpisode, false, false);
                if (pendingDownload) { pendingDownload = false; Vybe.toast("Starting download..."); setTimeout(runDownload, 800); }
            } else {
                try { iframe.focus(); iframe.contentWindow?.postMessage("play", "*"); } catch {}
            }
        }

        function runFallbackCountdown(mode) {
            if (mode === "midroll") return finishReel();
            gateStart.style.display = "flex"; reelStage.style.display = gateActs.style.display = shieldBox.style.display = "none"; waitBox.style.display = "flex";
            let left = FALLBACK_SECS; $("dk-wait-timer").textContent = left; $("dk-wait-label").textContent = "STARTING HD STREAM...";
            clearInterval(fallbackTimer);
            fallbackTimer = setInterval(() => {
                $("dk-wait-timer").textContent = Math.max(--left, 0);
                if (left <= 0) { clearInterval(fallbackTimer); finishReel(); }
            }, 1000);
        }

        async function launchReel(mode = "preroll") {
            if (reelLock || reelPlaying) return;
            reelLock = true; reelMode = mode;
            let res = preloadedReel;
            if (!res) {
                if (mode === "preroll") { gateActs.style.display = shieldBox.style.display = "none"; waitBox.style.display = "flex"; $("dk-wait-timer").innerHTML = '<i class="fas fa-spinner fa-spin" style="font-size:1.1rem;"></i>'; $("dk-wait-label").textContent = "LOADING SPONSOR..."; }
                res = await preloadReel();
            }
            if (signal.aborted) return;
            if (res?.status !== "ready" || !res.data?.mediaUrl) {
                reelLock = false;
                if (res?.status === "blocked") { gateStart.style.display = "flex"; reelStage.style.display = waitBox.style.display = gateActs.style.display = "none"; shieldBox.style.display = "flex"; }
                else runFallbackCountdown(mode);
                return;
            }
            const ad = res.data; preloadedReel = reelPreloadPromise = null;
            gateStart.style.display = "none"; reelStage.style.display = "flex";
            $("dk-reel-tag").textContent = mode === "midroll" ? "MID-ROLL" : "AD";
            if (reelVid.getAttribute("src") !== ad.mediaUrl) reelVid.src = ad.mediaUrl;
            reelVid.muted = false; $("dk-reel-mute-btn").innerHTML = '<i class="fas fa-volume-high"></i>'; reelPlaying = true;

            const visitBtn = $("dk-reel-visit-btn");
            if (ad.clickThrough) {
                visitBtn.href = ad.clickThrough; visitBtn.hidden = false;
                const onClk = () => fireBeacons(ad.clickTrackings);
                visitBtn.onclick = onClk; reelVid.onclick = () => { onClk(); window.open(ad.clickThrough, "_blank", "noopener,noreferrer"); };
            } else { visitBtn.hidden = true; reelVid.onclick = null; }

            const f = { s: 0, q1: 0, q2: 0, q3: 0 };
            reelVid.ontimeupdate = () => {
                if (!reelVid.duration) return;
                const c = reelVid.currentTime, d = reelVid.duration, pct = (c / d) * 100;
                $("dk-reel-timer").textContent = `${mode === "midroll" ? "Resumes" : "Starts"} in ${Math.max(Math.ceil(d - c), 0)}s`;
                $("dk-reel-fill").style.width = `${Math.min(pct, 100)}%`;
                if (!f.s && c > 0.15) { f.s = 1; fireBeacons(ad.impressions); fireBeacons(ad.tracking?.start); }
                if (!f.q1 && pct >= 25) { f.q1 = 1; fireBeacons(ad.tracking?.firstQuartile); }
                if (!f.q2 && pct >= 50) { f.q2 = 1; fireBeacons(ad.tracking?.midpoint); }
                if (!f.q3 && pct >= 75) { f.q3 = 1; fireBeacons(ad.tracking?.thirdQuartile); }
                if (SKIP_AFTER !== null && c >= SKIP_AFTER) $("dk-reel-skip-btn").hidden = false;
            };
            reelVid.onended = () => { fireBeacons(ad.tracking?.complete); finishReel(); };
            reelVid.onerror = () => { reelPlaying = reelLock = false; runFallbackCountdown(mode); };
            try { await reelVid.play(); } catch {
                reelVid.muted = true; $("dk-reel-mute-btn").innerHTML = '<i class="fas fa-volume-xmark"></i>';
                reelVid.play().catch(() => { reelPlaying = reelLock = false; runFallbackCountdown(mode); });
            }
        }

        $("dk-play-orb-btn").addEventListener("click", () => launchReel("preroll"), { signal });
        $("dk-play-pill-btn").addEventListener("click", () => launchReel("preroll"), { signal });
        $("dk-reel-skip-btn").addEventListener("click", (e) => { e.stopPropagation(); finishReel(); }, { signal });
        $("dk-reel-mute-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            reelVid.muted = !reelVid.muted;
            e.currentTarget.innerHTML = reelVid.muted ? '<i class="fas fa-volume-xmark"></i>' : '<i class="fas fa-volume-high"></i>';
        }, { signal });

        const openVip = (e) => { e?.stopPropagation(); if (reelPlaying && !reelVid.paused) reelVid.pause(); vipDrawer.style.display = "flex"; };
        [$("dk-open-plans-gate"), $("dk-open-plans-reel"), $("dk-shield-vip-btn")].forEach((b) => b?.addEventListener("click", openVip, { signal }));
        $("dk-close-plans-btn").addEventListener("click", () => { vipDrawer.style.display = "none"; if (reelPlaying && reelVid.paused) reelVid.play().catch(() => {}); }, { signal });
        $("dk-shield-retry-btn").addEventListener("click", () => { shieldBox.style.display = "none"; preloadedReel = reelPreloadPromise = null; launchReel(reelMode); }, { signal });

        loadEpisodeFn = async (season, ep, fromCloud = false, userClick = false) => {
            const s = +season, e = +ep;
            if (seasonsArr.length > 1 && currentSeason !== s) await renderEpisodeGrid(s);
            currentSeason = s; currentEpisode = e;
            await authReady;
            if (signal.aborted) return;

            const iframe = $("video-player-iframe"), sP = isMovie ? "movie" : s, eP = isMovie ? "1" : e;
            if (!isUnlocked(s, e)) {
                stopMidRoll(); iframe.src = ""; resetGate(s, e);
                preloadReel(true); resolveStream(sP, eP);
                if (userClick) launchReel("preroll");
            } else {
                gate.style.display = "none";
                const res = await resolveStream(sP, eP);
                if (res?.target) {
                    mountAndAutoPlay(iframe, res.target, userClick ? `Starting ${isMovie ? "Movie" : `Episode ${e}`}...` : "");
                    startMidRoll(episodeRuntimes[`${s}-${e}`] || +activeData.runtime || 45);
                } else Vybe.toast("Stream unavailable — try Wrong Show? to switch ID");
            }

            updateEpStates();
            localStorage.setItem(`dramakan_ep_${dramaId}`, `${s}-${e}`);
            try {
                const h = JSON.parse(localStorage.getItem("dramakan_history")) || {};
                h[dramaId] = { id: dramaId, title: activeData.title, img: activeData.img, link: `watch.html?id=${dramaId}`, timestamp: Date.now(), season: s, episode: e, backdrop_path: activeData.backdrop_path };
                localStorage.setItem("dramakan_history", JSON.stringify(h));
            } catch {}
            if (currentUser && !fromCloud) {
                fs.setDoc(fs.doc(db, "users", currentUser.uid, "history", String(dramaId)), { id: dramaId, dramaId, title: activeData.title, img: activeData.img, link: `watch.html?id=${dramaId}`, season: s, episode: e, timestamp: Date.now() }, { merge: true }).catch(() => {});
            }
            document.title = isMovie ? `Watch ${activeData.title} — VYBE` : `${activeData.title} · Ep ${e} — VYBE`;
        };

        await renderEpisodeGrid(initS);
        loadEpisodeFn(initS, initE, false, false);

        $("btn-prev-ep").addEventListener("click", () => {
            if (currentEpisode > 1) loadEpisodeFn(currentSeason, currentEpisode - 1, false, true);
            else if (currentSeason > 1) loadEpisodeFn(currentSeason - 1, seasonsArr[currentSeason - 2], false, true);
        }, { signal });
        $("btn-next-ep").addEventListener("click", () => {
            if (currentEpisode < (seasonsArr[currentSeason - 1] || 1)) loadEpisodeFn(currentSeason, currentEpisode + 1, false, true);
            else if (currentSeason < seasonsArr.length) loadEpisodeFn(currentSeason + 1, 1, false, true);
        }, { signal });

        // Download & Share
        $("btn-download-popup").addEventListener("click", () => isUnlocked() ? runDownload() : $("downloadModal").classList.add("open"), { signal });
        $("btn-dl-premium").addEventListener("click", () => Vybe.navigate("subscription.html"), { signal });
        $("btn-dl-ad").addEventListener("click", () => {
            $("downloadModal").classList.remove("open");
            pendingDownload = true;
            $("video-wrapper").scrollIntoView({ behavior: "smooth", block: "center" });
            launchReel("preroll");
        }, { signal });

        $("btn-share").addEventListener("click", async () => {
            if (navigator.share) { try { await navigator.share({ title: `${activeData.title} — VYBE`, url: location.href }); return; } catch {} }
            $("share-card-poster").src = activeData.img || "default-poster.jpg";
            $("share-card-title").textContent = activeData.title;
            $("share-card-ep").textContent = isMovie ? "Full Movie" : `Season ${currentSeason} · Episode ${currentEpisode}`;
            $("share-card-year").textContent = activeData.year || "HD";
            $("share-card-url").value = location.href;
            $("shareCardOverlay").classList.add("open");
        }, { signal });
        $("share-copy-link").addEventListener("click", () => navigator.clipboard.writeText(location.href).then(() => Vybe.toast("Link copied")), { signal });

        // Comments
        $("comment-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!currentUser) return Vybe.toast("Sign in to post a review");
            const txt = $("comment-text-input").value.trim();
            if (!txt) return;
            $("submit-comment-btn").disabled = true;
            try {
                await fs.addDoc(fs.collection(db, "dramas", dramaId, "comments"), {
                    text: txt, userId: currentUser.uid, username: currentUser.displayName || "VYBE Viewer",
                    userAvatar: currentUser.photoURL || DEFAULT_AVATAR, timestamp: fs.serverTimestamp()
                });
                $("comment-text-input").value = "";
            } catch { Vybe.toast("Failed to post review"); }
            $("submit-comment-btn").disabled = false;
        }, { signal });

        const unsubComments = fs.onSnapshot(fs.query(fs.collection(db, "dramas", dramaId, "comments"), fs.orderBy("timestamp", "desc")), (s) => {
            const list = $("comments-list");
            if (!list) return;
            list.innerHTML = "";
            if (s.empty) { list.innerHTML = '<p style="color:var(--muted);font-size:0.86rem;">No reviews yet. Be the first to comment.</p>'; return; }
            const frag = document.createDocumentFragment();
            s.forEach((docItem) => {
                const c = docItem.data();
                const row = document.createElement("div"); row.className = "c-item";
                row.innerHTML = `<img class="c-avatar" src="${c.userAvatar || DEFAULT_AVATAR}" alt="" loading="lazy"><div class="c-bubble"><div class="c-top"><strong></strong><span></span></div><p class="c-body"></p></div>`;
                row.querySelector("img").addEventListener("error", (ev) => { ev.target.src = DEFAULT_AVATAR; }, { once: true });
                row.querySelector("strong").textContent = c.username || "VYBE Viewer";
                row.querySelector(".c-top span").textContent = c.timestamp ? c.timestamp.toDate().toLocaleDateString() : "Just now";
                row.querySelector(".c-body").textContent = c.text || "";
                frag.appendChild(row);
            });
            list.appendChild(frag);
        });
        cleanups.push(() => unsubComments?.());

        // Stream Assistant & Report Modal
        const switchTab = (mode) => {
            const m = mode === "mismatch";
            $("tab-btn-mismatch").classList.toggle("active", m);
            $("tab-btn-report").classList.toggle("active", !m);
            $("panel-mismatch").hidden = !m;
            $("reportForm").hidden = m;
        };
        const openAssistant = (tab) => {
            const ov = localStorage.getItem(`dramakan_custom_id_${dramaId}`) || "";
            $("modal-active-stream-id").textContent = ov || activeImdbId || activeTmdbId || dramaId;
            $("modal-ep-badge").textContent = isMovie ? "Movie" : `S${currentSeason} · E${currentEpisode}`;
            $("customStreamIdInput").value = ov;
            $("btn-reset-custom-id").hidden = !ov;
            switchTab(tab);
            $("reportModal").classList.add("open");
        };
        $("btn-mismatch").addEventListener("click", () => openAssistant("mismatch"), { signal });
        $("btn-report").addEventListener("click", () => openAssistant("report"), { signal });
        $("tab-btn-mismatch").addEventListener("click", () => switchTab("mismatch"), { signal });
        $("tab-btn-report").addEventListener("click", () => switchTab("report"), { signal });

        $("issue-chips-container").addEventListener("click", (e) => {
            const chip = e.target.closest(".issue-chip");
            if (!chip) return;
            root.querySelectorAll(".issue-chip").forEach((c) => c.classList.toggle("selected", c === chip));
            $("reportIssue").value = chip.dataset.issue;
        }, { signal });

        $("btn-apply-custom-id").addEventListener("click", () => {
            const v = $("customStreamIdInput").value.trim();
            if (!v) return Vybe.toast("Enter an IMDb or TMDB ID");
            localStorage.setItem(`dramakan_custom_id_${dramaId}`, v);
            cachedStream = { key: null, target: null, sourceId: null };
            $("reportModal").classList.remove("open");
            Vybe.toast(`Switched to ID: ${v}`);
            loadEpisodeFn?.(currentSeason, currentEpisode, false, true);
        }, { signal });

        $("btn-reset-custom-id").addEventListener("click", () => {
            localStorage.removeItem(`dramakan_custom_id_${dramaId}`);
            cachedStream = { key: null, target: null, sourceId: null };
            $("reportModal").classList.remove("open");
            Vybe.toast("Restored default ID");
            loadEpisodeFn?.(currentSeason, currentEpisode, false, true);
        }, { signal });

        $("btn-report-mismatch-cloud").addEventListener("click", () => {
            $("reportCorrectId").value = $("customStreamIdInput").value.trim();
            switchTab("report");
        }, { signal });

        $("reportForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!currentUser) return Vybe.toast("Sign in to submit a report");
            const btn = $("reportSubmitBtn"); btn.disabled = true; btn.textContent = "Sending...";
            try {
                await fs.addDoc(fs.collection(db, "reports"), {
                    userId: currentUser.uid, dramaId, dramaName: activeData?.title || "Unknown",
                    activeImdbId: activeImdbId || "", activeTmdbId: activeTmdbId || "",
                    suggestedId: $("reportCorrectId").value.trim(),
                    season: currentSeason, episode: currentEpisode,
                    issue: $("reportIssue").value, details: $("reportDetails").value.trim(),
                    server: "nxsha", timestamp: fs.serverTimestamp(), status: "Pending"
                });
                Vybe.toast("Report sent! Thank you.");
                $("reportModal").classList.remove("open");
                $("reportForm").reset();
            } catch { Vybe.toast("Failed to send report"); }
            btn.disabled = false; btn.textContent = "Submit Report";
        }, { signal });

        // Modal Close + Escape Key
        root.addEventListener("click", (e) => {
            const x = e.target.closest("[data-close-modal]");
            if (x) $(x.dataset.closeModal)?.classList.remove("open");
            if (e.target.classList.contains("w-modal-bg")) e.target.classList.remove("open");
        }, { signal });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") root.querySelectorAll(".w-modal-bg.open").forEach((m) => m.classList.remove("open"));
        }, { signal });
    } catch (err) {
        if (signal.aborted) return;
        $("main-content").innerHTML = `<div class="w-err-box"><div class="ep-panel w-err-card"><h2 class="m-title">Unable to Load Title</h2><p class="m-sub">${err.message || "Check your connection and try again."}</p><div class="w-err-acts"><button type="button" class="v-btn v-btn-primary sm-btn" id="wRetryBtn">Retry</button><a href="index.html" class="v-btn v-btn-glass sm-btn">Home</a></div></div></div>`;
        $("wRetryBtn")?.addEventListener("click", () => Vybe.navigate(location.href, false), { signal });
    }
}