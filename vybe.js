import { initVybeTv } from "./vybe-tv.js";

"use strict";

export const PROXY = "https://dramakan-tmdb-proxy.zabaazcreations.workers.dev";
export const API = `${PROXY}/3`;
export const IMG = `${PROXY}/image/t/p`;
export const KEY = "hidden_by_proxy";

// Future Custom Logo Hook: paste your logo file path here (e.g. "logo.svg" or "logo.png") to swap everywhere at once
export const CUSTOM_LOGO = "";

export const FB_CONFIG = {
    apiKey: "AIzaSyB7i67_T7fs87BHIY2Pxs6KRAknhXrowIA",
    authDomain: "dramakan007.firebaseapp.com",
    projectId: "dramakan007"
};

export const CATS = [
    ["Blockbuster Movies", "m", "/discover/movie?sort_by=popularity.desc", "m"],
    ["Binge-Worthy Series", "t", "/discover/tv?sort_by=popularity.desc", "t"],
    ["Hit Anime", "t", "/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc", "anime"],
    ["Best of Asian Dramas", "t", "/discover/tv?with_original_language=ko|zh|ja|th&sort_by=popularity.desc", "asian"],
    ["K-Drama Sensations", "t", "/discover/tv?with_original_language=ko&sort_by=popularity.desc", "asian"],
    ["K-Drama Romance", "t", "/discover/tv?with_original_language=ko&with_genres=10749,18&sort_by=popularity.desc", "asian com"],
    ["K-Drama Thrillers", "t", "/discover/tv?with_original_language=ko&with_genres=80,9648&sort_by=popularity.desc", "asian thr"],
    ["C-Drama Fantasy & Wuxia", "t", "/discover/tv?with_original_language=zh&with_genres=10765,18&sort_by=popularity.desc", "asian"],
    ["C-Drama Modern Romance", "t", "/discover/tv?with_original_language=zh&with_genres=10749&sort_by=popularity.desc", "asian com"],
    ["J-Drama Essentials", "t", "/discover/tv?with_original_language=ja&without_genres=16&sort_by=popularity.desc", "asian"],
    ["Thai Dramas", "t", "/discover/tv?with_original_language=th&sort_by=popularity.desc", "asian"],
    ["Bollywood Hits", "m", "/discover/movie?with_original_language=hi&sort_by=popularity.desc&vote_count.gte=5", "in m"],
    ["Indian Web Series", "t", "/discover/tv?with_origin_country=IN&sort_by=popularity.desc", "in t"],
    ["South Indian Mass Action", "m", "/discover/movie?with_original_language=te|ta|kn|ml&with_genres=28&sort_by=popularity.desc", "in act m"],
    ["Tamil Cinema", "m", "/discover/movie?with_original_language=ta&sort_by=popularity.desc&vote_count.gte=5", "in m"],
    ["Telugu Superhits", "m", "/discover/movie?with_original_language=te&sort_by=popularity.desc&vote_count.gte=5", "in m"],
    ["Malayalam Masterpieces", "m", "/discover/movie?with_original_language=ml&sort_by=vote_average.desc&vote_count.gte=25", "in m"],
    ["Punjabi Hits", "m", "/discover/movie?with_original_language=pa&sort_by=popularity.desc", "in com m"],
    ["Indian Crime & Thrillers", "m", "/discover/movie?with_origin_country=IN&with_genres=53,80&sort_by=popularity.desc", "in thr m"],
    ["Korean Movies", "m", "/discover/movie?with_original_language=ko&sort_by=popularity.desc&vote_count.gte=30", "asian m"],
    ["Action Movies", "m", "/discover/movie?with_genres=28&sort_by=popularity.desc", "act m"],
    ["Action Series", "t", "/discover/tv?with_genres=10759&sort_by=popularity.desc", "act t"],
    ["Sci-Fi Worlds", "m", "/discover/movie?with_genres=878&sort_by=popularity.desc", "act m"],
    ["Sci-Fi & Fantasy Series", "t", "/discover/tv?with_genres=10765&sort_by=popularity.desc", "act t"],
    ["Romance Series", "t", "/discover/tv?with_genres=10749,18&sort_by=popularity.desc", "com t"],
    ["Romantic Movies", "m", "/discover/movie?with_genres=10749&sort_by=popularity.desc", "com m"],
    ["Comedy Series", "t", "/discover/tv?with_genres=35&sort_by=popularity.desc", "com t"],
    ["Comedy Movies", "m", "/discover/movie?with_genres=35&sort_by=popularity.desc", "com m"],
    ["Crime & Mystery Series", "t", "/discover/tv?with_genres=80,9648&sort_by=popularity.desc", "thr t"],
    ["Crime & Gangster Movies", "m", "/discover/movie?with_genres=80&sort_by=popularity.desc", "thr m"],
    ["Horror Movies", "m", "/discover/movie?with_genres=27&sort_by=popularity.desc", "thr m"],
    ["Psychological Thrillers", "m", "/discover/movie?with_genres=53&sort_by=popularity.desc", "thr m"],
    ["Top Rated TV", "t", "/tv/top_rated?language=en-US", "t"],
    ["Top Rated Movies", "m", "/movie/top_rated?language=en-US", "m"],
    ["Shonen Battle Anime", "t", "/discover/tv?with_genres=16,10759&with_original_language=ja&sort_by=popularity.desc", "anime act"],
    ["Dark Fantasy Anime", "t", "/discover/tv?with_genres=16,10765&with_original_language=ja&sort_by=popularity.desc", "anime"],
    ["Slice-of-Life Anime", "t", "/discover/tv?with_genres=16,35&with_original_language=ja&sort_by=popularity.desc", "anime com"],
    ["Anime Feature Films", "m", "/discover/movie?with_genres=16&with_original_language=ja&sort_by=popularity.desc", "anime m"],
    ["Highest Rated Anime", "t", "/discover/tv?with_genres=16&with_original_language=ja&sort_by=vote_average.desc&vote_count.gte=250", "anime"],
    ["Chinese Donghua", "t", "/discover/tv?with_genres=16&with_original_language=zh&sort_by=popularity.desc", "anime asian"],
    ["British TV", "t", "/discover/tv?with_origin_country=GB&sort_by=popularity.desc", "wld t"],
    ["Spanish Thrillers & TV", "t", "/discover/tv?with_original_language=es&sort_by=popularity.desc", "wld t thr"],
    ["Turkish Dramas", "t", "/discover/tv?with_original_language=tr&sort_by=popularity.desc", "wld t"],
    ["Nordic Noir", "t", "/discover/tv?with_original_language=sv|no|da&sort_by=popularity.desc", "wld t thr"],
    ["Fresh in 2026", "m", "/discover/movie?primary_release_year=2026&sort_by=popularity.desc", "era m"],
    ["Biggest Hits of 2025", "m", "/discover/movie?primary_release_year=2025&sort_by=popularity.desc", "era m"],
    ["New TV (2025–2026)", "t", "/discover/tv?first_air_date.gte=2025-01-01&sort_by=popularity.desc", "era t"],
    ["2010s Favorites", "m", "/discover/movie?primary_release_date.gte=2010-01-01&primary_release_date.lte=2019-12-31&sort_by=vote_count.desc", "era m"],
    ["2000s Nostalgia", "m", "/discover/movie?primary_release_date.gte=2000-01-01&primary_release_date.lte=2009-12-31&sort_by=vote_count.desc", "era m"],
    ["1990s Classics", "m", "/discover/movie?primary_release_date.gte=1990-01-01&primary_release_date.lte=1999-12-31&sort_by=vote_count.desc", "era m"]
];

function renderBrandMark(uid) {
    if (CUSTOM_LOGO) return `<img class="v-custom-logo" src="${CUSTOM_LOGO}" alt="VYBE">`;
    return `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
            <linearGradient id="vybeGold-${uid}" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#FCE4A0"/>
                <stop offset="55%" stop-color="#EFAF37"/>
                <stop offset="100%" stop-color="#D47A14"/>
            </linearGradient>
        </defs>
        <path d="M5.5 6.5L14.2 26.5H17.8L26.5 6.5H22.1L16 21.1L9.9 6.5H5.5Z" fill="url(#vybeGold-${uid})"/>
        <path d="M13.5 6.5L16 12.6L18.5 6.5H13.5Z" fill="#FAF6EB" fill-opacity="0.92"/>
    </svg>`;
}

const PAGES = new Map();
const HTML_CACHE = new Map();

let fb = null, unsubHist = null, toastT = null, activePage = null, adSeq = 0;
let navSeq = 0, ghostCleanupT = null;

export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const isVip = () =>
    document.documentElement.classList.contains("premium-ad-free-mode") ||
    /Premium|Crown/.test(localStorage.getItem("dramakan_user_plan") || "");

export function savedIds() {
    try { return new Set((JSON.parse(localStorage.getItem("dramakan_mylist")) || []).map((x) => String(x.id))); }
    catch { return new Set(); }
}

export function toast(msg) {
    const el = document.getElementById("vybe-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("show"), 2100);
}

export async function getFb() {
    if (fb) return fb;
    const [a, au, fs] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js")
    ]);
    const app = a.getApps().length ? a.getApp() : a.initializeApp(FB_CONFIG);
    return (fb = { auth: au.getAuth(app), db: fs.getFirestore(app), au, fs });
}

// Sandboxed Banner-Only Ad Builder (Zero Popunders)
const buildSrcdoc = (opts, src) =>
    "<!DOCTYPE html><ht" + "ml><bo" + 'dy style="margin:0;overflow:hidden;background:transparent;display:flex;justify-content:center;align-items:center;">' +
    "<scr" + "ipt>atOptions=" + JSON.stringify(opts) + ";</scr" + "ipt>" +
    "<scr" + 'ipt src="' + src + '"></scr' + "ipt></bo" + "dy></ht" + "ml>";

export function makeBannerAd() {
    if (isVip()) return null;
    adSeq++;
    const isLeaderboard = adSeq % 2 === 1;
    const band = document.createElement("div");
    band.className = "v-ad-band";
    band.innerHTML = '<span class="v-ad-lbl">Sponsored</span><div class="v-ad-slot"></div>';
    const slot = band.querySelector(".v-ad-slot");

    const f = document.createElement("iframe");
    f.loading = "lazy";
    f.scrolling = "no";
    f.title = "Sponsored";
    f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");

    if (isLeaderboard) {
        const wrap = document.createElement("div");
        wrap.className = "v-ad-728";
        f.width = "728"; f.height = "90";
        f.srcdoc = buildSrcdoc(
            { key: "4fdd6864aba39e4c8a5b742055171953", format: "iframe", height: 90, width: 728, params: {} },
            "https://www.highrevenueformat.com/4fdd6864aba39e4c8a5b742055171953/invoke.js"
        );
        wrap.appendChild(f);
        slot.appendChild(wrap);
    } else {
        f.width = "300"; f.height = "250";
        f.srcdoc = buildSrcdoc(
            { key: "addf362578ed40f89958d30d95c6f346", format: "iframe", height: 250, width: 300, params: {} },
            "https://mammothsubway.com/addf362578ed40f89958d30d95c6f346/invoke.js"
        );
        slot.appendChild(f);
    }
    return band;
}

// My List Toggle (Local + Firebase Sync)
export async function toggleMyList(btn, title, img, link, id) {
    if (!id) return;
    let list = [], map = {};
    try {
        list = JSON.parse(localStorage.getItem("dramakan_mylist")) || [];
        map = JSON.parse(localStorage.getItem("dramakan_watchlist")) || {};
    } catch {}

    const idx = list.findIndex((x) => String(x.id) === String(id));
    const isHero = btn?.classList.contains("v-btn-glass");

    if (idx > -1) {
        list.splice(idx, 1);
        delete map[id];
        if (btn) {
            btn.classList.remove("active");
            btn.innerHTML = isHero ? '<i class="fas fa-plus"></i> Save' : '<i class="fas fa-plus"></i>';
        }
        toast("Removed from My List");
    } else {
        const entry = { id: String(id), title, img, link, timestamp: Date.now() };
        list.push(entry);
        map[id] = entry;
        if (btn) {
            btn.classList.add("active");
            btn.innerHTML = isHero ? '<i class="fas fa-check"></i> Saved' : '<i class="fas fa-check"></i>';
        }
        toast("Saved to My List");
    }

    localStorage.setItem("dramakan_mylist", JSON.stringify(list));
    localStorage.setItem("dramakan_watchlist", JSON.stringify(map));

    if (fb?.auth.currentUser) {
        try {
            const { doc, getDoc, updateDoc } = fb.fs;
            const ref = doc(fb.db, "users", fb.auth.currentUser.uid);
            const snap = await getDoc(ref);
            if (snap.exists()) {
                const d = snap.data();
                if (d.profiles?.length) {
                    const pi = Math.max(0, d.profiles.findIndex((p) => p.id === localStorage.getItem("dramakan_active_profile_id")));
                    d.profiles[pi].myList = list;
                    await updateDoc(ref, { profiles: d.profiles });
                } else await updateDoc(ref, { myList: list });
            }
        } catch {}
    }
}

// Command Palette Spotlight Search
let searchFilter = "all", searchRaw = [], searchFocusIdx = -1;

function getRecents() {
    try { return JSON.parse(localStorage.getItem("vybe_recent_searches")) || []; }
    catch { return []; }
}

function saveRecent(term) {
    const clean = term.trim();
    if (clean.length < 2) return;
    const next = [clean, ...getRecents().filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    localStorage.setItem("vybe_recent_searches", JSON.stringify(next));
}

function toggleSearch(open) {
    const sheet = document.getElementById("vybe-search-sheet");
    const inp = document.getElementById("vybe-spotlight-input");
    if (!sheet) return;
    sheet.classList.toggle("open", open);
    if (open) {
        searchFocusIdx = -1;
        setTimeout(() => inp?.focus(), 60);
    }
}

function renderDefaultSearch(box) {
    const recents = getRecents();
    box.innerHTML = "";

    if (recents.length) {
        const lbl = document.createElement("div");
        lbl.className = "v-search-sec";
        lbl.textContent = "Recent";
        const wrap = document.createElement("div");
        wrap.className = "v-search-quick";
        recents.forEach((term) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "v-quick-pill";
            b.dataset.recentTerm = term;
            b.innerHTML = '<i class="fas fa-clock-rotate-left"></i><span></span>';
            b.querySelector("span").textContent = term;
            wrap.appendChild(b);
        });
        box.append(lbl, wrap);
    }

    const qLbl = document.createElement("div");
    qLbl.className = "v-search-sec";
    qLbl.textContent = "Jump to World";
    const quick = document.createElement("div");
    quick.className = "v-search-quick";
    quick.innerHTML = `
        <a href="category.html?c=k-drama-sensations" class="v-quick-pill"><i class="fas fa-heart"></i> K-Dramas</a>
        <a href="category.html?c=hit-anime" class="v-quick-pill"><i class="fas fa-bolt"></i> Hit Anime</a>
        <a href="category.html?c=bollywood-hits" class="v-quick-pill"><i class="fas fa-star"></i> Bollywood</a>
        <a href="category.html?c=blockbuster-movies" class="v-quick-pill"><i class="fas fa-film"></i> Movies</a>
        <a href="category.html?c=binge-worthy-series" class="v-quick-pill"><i class="fas fa-tv"></i> Series</a>`;
    box.append(qLbl, quick);
}

function renderSearchResults(box) {
    const rows = searchRaw
        .filter((x) => (searchFilter === "all" ? (x.media_type === "tv" || x.media_type === "movie") : x.media_type === searchFilter))
        .slice(0, 8);

    searchFocusIdx = -1;
    box.innerHTML = "";
    if (!rows.length) {
        box.innerHTML = '<div class="v-search-empty">No matching titles found</div>';
        return;
    }

    const frag = document.createDocumentFragment();
    rows.forEach((x) => {
        const title = x.title || x.name || "Untitled";
        const yr = (x.release_date || x.first_air_date || "").slice(0, 4);
        const rating = x.vote_average > 0 ? x.vote_average.toFixed(1) : "";
        const mType = x.media_type === "movie" ? "movie" : "tv";

        const a = document.createElement("a");
        a.href = `vybewatch.html?id=${encodeURIComponent(x.id)}&type=${mType}`;
        a.className = "v-search-row";
        a.innerHTML = `
            <img src="${x.poster_path ? IMG + "/w92" + x.poster_path : "default-poster.jpg"}" alt="" loading="lazy">
            <div class="v-search-meta">
                <div class="v-search-t"></div>
                <div class="v-search-s">
                    <span class="v-search-tag">${mType === "movie" ? "FILM" : "SERIES"}</span>
                    ${yr ? `<span>${yr}</span>` : ""}
                    ${rating ? `<span class="v-search-star">★ ${rating}</span>` : ""}
                </div>
            </div>
            <span class="v-search-go" aria-hidden="true"><i class="fas fa-arrow-right"></i></span>`;
        a.querySelector("img").alt = title;
        a.querySelector(".v-search-t").textContent = title;
        frag.appendChild(a);
    });
    box.appendChild(frag);
}

// Persistent Native App Shell
function mountShell() {
    if (document.getElementById("vybe-rail")) return;

    if (!document.getElementById("vybe-watch-slot-styles")) {
        const ws = document.createElement("style");
        ws.id = "vybe-watch-slot-styles";
        ws.textContent = `
            .v-rail-item.has-live-stream,
            .v-dock-item.has-live-stream { position: relative; }
            .v-live-dot {
                position: absolute;
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: #34d399;
                box-shadow: 0 0 8px rgba(52, 211, 153, 0.9);
                pointer-events: none;
                animation: vLivePulse 1.8s ease-in-out infinite;
            }
            .v-rail-item .v-live-dot { top: 8px; right: 8px; }
            .v-dock-item .v-live-dot { top: 6px; right: calc(50% - 14px); }
            @keyframes vLivePulse {
                0%, 100% { transform: scale(1); opacity: 1; }
                50% { transform: scale(1.3); opacity: 0.65; }
            }
        `;
        document.head.appendChild(ws);
    }

    const glow = document.createElement("div");
    glow.className = "v-glow";
    glow.setAttribute("aria-hidden", "true");

    const grain = document.createElement("div");
    grain.className = "v-grain";
    grain.setAttribute("aria-hidden", "true");

    const bar = document.createElement("div");
    bar.id = "vybe-bar";

    const rail = document.createElement("aside");
    rail.id = "vybe-rail";
    rail.className = "v-rail v-glass";
    rail.setAttribute("aria-label", "App Navigation");
    rail.innerHTML = `
        <a href="index.html" class="v-rail-mark" aria-label="VYBE Home">${renderBrandMark("rail")}</a>
        <span class="v-rail-sep" aria-hidden="true"></span>
        <nav class="v-rail-nav" id="vybe-rail-nav">
            <div class="v-rail-hover" id="vybe-rail-hover" aria-hidden="true"></div>
            <div class="v-rail-glider" id="vybe-rail-glider" aria-hidden="true"></div>
            <a href="index.html" class="v-rail-item" data-nav="home" data-tip="Home"><i class="fa-solid fa-house"></i></a>
            <a href="category.html" class="v-rail-item" data-nav="category" data-tip="Explore"><i class="fa-solid fa-compass"></i></a>
            <a href="updates.html" class="v-rail-item" data-nav="updates" data-tip="Updates"><i class="fa-solid fa-bolt"></i></a>
            <a href="mylist.html" class="v-rail-item" data-nav="mylist" data-tip="Saved"><i class="fa-solid fa-bookmark"></i></a>
            <a href="login.html" class="v-rail-item" id="vybeRailAuth" data-nav="profile" data-tip="Profile"><i class="fa-solid fa-user"></i></a>
            <a href="feedback.html" class="v-rail-item" data-nav="feedback" data-tip="Feedback"><i class="fa-solid fa-comment-dots"></i></a>
        </nav>`;

    const topbar = document.createElement("header");
    topbar.id = "vybe-topbar";
    topbar.className = "v-topbar";
    topbar.innerHTML = `
        <a href="index.html" class="v-brand" aria-label="VYBE Home">
            <span class="v-brand-emblem">${renderBrandMark("top")}</span>
            <span class="v-brand-word">VYBE</span>
        </a>
        <button type="button" class="v-cmd-trigger" id="vybeCmdOpen" aria-label="Search VYBE">
            <span class="v-cmd-left"><i class="fas fa-search"></i><span>Search movies, series, anime...</span></span>
            <span class="v-kbd">⌘K</span>
        </button>
        <div class="v-top-actions">
            <button type="button" class="v-icon-btn v-mobile-search-btn" id="vybeMobileSearchBtn" aria-label="Search"><i class="fas fa-search"></i></button>
            <a href="filter.html" class="v-icon-btn" title="Filters" aria-label="Filters"><i class="fas fa-sliders-h"></i></a>
            <a href="login.html" class="v-auth-btn" id="vybeTopAuth"><i class="fa-solid fa-user"></i> Sign In</a>
        </div>`;

    const searchSheet = document.createElement("div");
    searchSheet.id = "vybe-search-sheet";
    searchSheet.className = "v-search-sheet";
    searchSheet.setAttribute("role", "dialog");
    searchSheet.setAttribute("aria-modal", "true");
    searchSheet.setAttribute("aria-label", "Command Search");
    searchSheet.innerHTML = `
        <div class="v-search-box">
            <div class="v-search-head">
                <i class="fas fa-search"></i>
                <input id="vybe-spotlight-input" type="text" inputmode="search" placeholder="Search films, series, anime..." autocomplete="off" spellcheck="false">
                <button type="button" class="v-search-clear" id="vybeSearchClear" hidden>Clear</button>
                <button type="button" class="v-search-esc" id="vybeSearchClose" aria-label="Close">ESC</button>
            </div>
            <div class="v-search-filters" id="vybeSearchFilters" role="tablist" aria-label="Filter results">
                <button type="button" class="v-sf-btn active" data-sf="all">All</button>
                <button type="button" class="v-sf-btn" data-sf="movie">Films</button>
                <button type="button" class="v-sf-btn" data-sf="tv">Series</button>
            </div>
            <div class="v-search-list" id="vybe-spotlight-list"></div>
            <div class="v-search-foot">
                <div class="v-search-hints">
                    <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
                    <span><kbd>↵</kbd> Open</span>
                    <span><kbd>Esc</kbd> Close</span>
                </div>
                <span>VYBE Spotlight</span>
            </div>
        </div>`;

    const toastEl = document.createElement("div");
    toastEl.id = "vybe-toast";
    toastEl.className = "v-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");

    const footer = document.createElement("footer");
    footer.className = "v-footer";
    footer.innerHTML = `
        <span><strong>VYBE</strong> · Stream without clutter</span>
        <div class="v-footer-links">
            <a href="community.html">Community</a>
            <a href="feedback.html">Feedback</a>
            <a href="privacy.html">Privacy</a>
            <a href="terms.html">Terms</a>
        </div>`;

    const dock = document.createElement("nav");
    dock.id = "vybe-dock";
    dock.className = "v-dock";
    dock.setAttribute("aria-label", "Mobile Navigation");
    dock.innerHTML = `
        <div class="v-dock-pill" id="vybe-dock-pill" aria-hidden="true"></div>
        <a href="index.html" class="v-dock-item" data-dock="home"><i class="fa-solid fa-house"></i><span>Home</span></a>
        <a href="category.html" class="v-dock-item" data-dock="category"><i class="fa-solid fa-compass"></i><span>Explore</span></a>
        <a href="updates.html" class="v-dock-item" data-dock="updates"><i class="fa-solid fa-bolt"></i><span>Updates</span></a>
        <a href="mylist.html" class="v-dock-item" data-dock="mylist"><i class="fa-solid fa-bookmark"></i><span>Saved</span></a>
        <a href="login.html" class="v-dock-item" id="vybeDockAuth" data-dock="profile"><i class="fa-solid fa-user"></i><span>You</span></a>`;

    const fade = document.createElement("div");
    fade.className = "v-dock-fade";
    fade.setAttribute("aria-hidden", "true");

    document.body.prepend(glow, grain, bar, rail, topbar, searchSheet, toastEl);
    document.body.append(footer, dock, fade);

    // Topbar Scroll Frost
    let sTick = false;
    window.addEventListener("scroll", () => {
        if (sTick) return;
        sTick = true;
        requestAnimationFrame(() => {
            topbar.classList.toggle("scrolled", window.scrollY > 18);
            sTick = false;
        });
    }, { passive: true });

    // Desktop Rail Hover Ghost Tracker
    const railNav = document.getElementById("vybe-rail-nav");
    const railHover = document.getElementById("vybe-rail-hover");
    railNav?.addEventListener("pointermove", (e) => {
        const item = e.target.closest(".v-rail-item");
        if (!item || item.classList.contains("active")) { railHover?.classList.remove("show"); return; }
        railHover.style.transform = `translate3d(0, ${item.offsetTop}px, 0)`;
        railHover.classList.add("show");
    });
    railNav?.addEventListener("pointerleave", () => railHover?.classList.remove("show"));

    // Keep Gliders Snapped Silently on Resize / Orientation Change & Player Mode Changes
    const ro = new ResizeObserver(() => syncGliders(false));
    if (dock) ro.observe(dock);
    if (railNav) ro.observe(railNav);
    window.addEventListener("resize", () => syncGliders(false));
    window.addEventListener("vybe:player-mode", () => syncNav(false));

    // Wire Command Palette Search
    const sInp = document.getElementById("vybe-spotlight-input");
    const sList = document.getElementById("vybe-spotlight-list");
    const sClear = document.getElementById("vybeSearchClear");
    renderDefaultSearch(sList);

    document.getElementById("vybeCmdOpen")?.addEventListener("click", () => toggleSearch(true));
    document.getElementById("vybeMobileSearchBtn")?.addEventListener("click", () => toggleSearch(true));
    document.getElementById("vybeSearchClose")?.addEventListener("click", () => toggleSearch(false));
    searchSheet.addEventListener("click", (e) => { if (e.target === searchSheet) toggleSearch(false); });

    document.getElementById("vybeSearchFilters")?.addEventListener("click", (e) => {
        const b = e.target.closest(".v-sf-btn");
        if (!b || b.dataset.sf === searchFilter) return;
        searchFilter = b.dataset.sf;
        document.querySelectorAll("#vybeSearchFilters .v-sf-btn").forEach((x) => x.classList.toggle("active", x === b));
        if (sInp.value.trim()) renderSearchResults(sList);
    });

    sClear.addEventListener("click", () => {
        sInp.value = "";
        sClear.hidden = true;
        searchRaw = [];
        renderDefaultSearch(sList);
        sInp.focus();
    });

    let sTimer = null, sSeq = 0;
    const runSearch = () => {
        clearTimeout(sTimer);
        const q = sInp.value.trim();
        sClear.hidden = !q;
        if (!q) { searchRaw = []; renderDefaultSearch(sList); return; }

        sList.innerHTML = '<div class="v-search-skel"></div><div class="v-search-skel"></div><div class="v-search-skel"></div>';
        sTimer = setTimeout(async () => {
            const tok = ++sSeq;
            try {
                const d = await fetch(`${API}/search/multi?api_key=${KEY}&query=${encodeURIComponent(q)}`).then((r) => r.json());
                if (tok !== sSeq) return;
                searchRaw = d.results || [];
                renderSearchResults(sList);
            } catch {
                if (tok === sSeq) sList.innerHTML = '<div class="v-search-empty">Unable to search right now</div>';
            }
        }, 210);
    };
    sInp.addEventListener("input", runSearch);

    sList.addEventListener("click", (e) => {
        const rec = e.target.closest("[data-recent-term]");
        if (rec) {
            sInp.value = rec.dataset.recentTerm;
            runSearch();
            sInp.focus();
            return;
        }
        if (e.target.closest(".v-search-row") && sInp.value.trim()) saveRecent(sInp.value);
    });

    document.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            toggleSearch(!searchSheet.classList.contains("open"));
            return;
        }
        if (!searchSheet.classList.contains("open")) return;
        if (e.key === "Escape") { toggleSearch(false); return; }

        const rows = [...sList.querySelectorAll(".v-search-row")];
        if (!rows.length) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            searchFocusIdx = e.key === "ArrowDown"
                ? (searchFocusIdx + 1) % rows.length
                : (searchFocusIdx - 1 + rows.length) % rows.length;
            rows.forEach((r, i) => r.classList.toggle("focused", i === searchFocusIdx));
            rows[searchFocusIdx]?.scrollIntoView({ block: "nearest" });
        } else if (e.key === "Enter" && searchFocusIdx >= 0 && rows[searchFocusIdx]) {
            e.preventDefault();
            if (sInp.value.trim()) saveRecent(sInp.value);
            navigate(rows[searchFocusIdx].href, true);
        }
    });
}

// Route Key + Critically-Damped Silky Glider Sync
function getRouteKey(href = location.href) {
    const u = new URL(href, location.href);
    const file = (u.pathname.split("/").pop() || "index.html").toLowerCase();
    if (file === "" || file === "index.html" || file === "vybe.html") return "home";
    if (file === "category.html") return "category";
    if (file === "updates.html") return "updates";
    if (file === "mylist.html") return "mylist";
    if (["profile.html", "login.html", "register.html"].includes(file)) return "profile";
    if (file === "community.html") return "community";
    if (file === "feedback.html") return "feedback";
    if (file === "vybewatch.html" || file === "watch.html") return "watch";
    return "home";
}

function syncHomeWatchSlot(key) {
    const pState = window.VybePlayer?.getState?.();
    const isWatchPage = key === "watch";
    const hasMiniWatch = Boolean(pState?.activePlayback && pState?.watchUrl && key !== "home" && !isWatchPage);

    const railHome = document.querySelector('.v-rail-item[data-nav="home"]');
    const dockHome = document.querySelector('.v-dock-item[data-dock="home"]');

    if (isWatchPage) {
        if (railHome) {
            railHome.href = "index.html";
            railHome.dataset.tip = "Watching · Home";
            railHome.classList.add("is-watch-slot");
            railHome.classList.remove("has-live-stream");
            railHome.innerHTML = '<i class="fa-solid fa-circle-play"></i>';
        }
        if (dockHome) {
            dockHome.href = "index.html";
            dockHome.classList.add("is-watch-slot");
            dockHome.classList.remove("has-live-stream");
            dockHome.innerHTML = '<i class="fa-solid fa-circle-play"></i><span>Watch</span>';
        }
    } else if (hasMiniWatch) {
        if (railHome) {
            railHome.href = pState.watchUrl;
            railHome.dataset.tip = `Back to ${pState.title || "Watch"}`;
            railHome.classList.add("is-watch-slot", "has-live-stream");
            railHome.innerHTML = '<i class="fa-solid fa-circle-play"></i><span class="v-live-dot" aria-hidden="true"></span>';
        }
        if (dockHome) {
            dockHome.href = pState.watchUrl;
            dockHome.classList.add("is-watch-slot", "has-live-stream");
            dockHome.innerHTML = '<i class="fa-solid fa-circle-play"></i><span>Watch</span><span class="v-live-dot" aria-hidden="true"></span>';
        }
    } else {
        if (railHome) {
            railHome.href = "index.html";
            railHome.dataset.tip = "Home";
            railHome.classList.remove("is-watch-slot", "has-live-stream");
            railHome.innerHTML = '<i class="fa-solid fa-house"></i>';
        }
        if (dockHome) {
            dockHome.href = "index.html";
            dockHome.classList.remove("is-watch-slot", "has-live-stream");
            dockHome.innerHTML = '<i class="fa-solid fa-house"></i><span>Home</span>';
        }
    }
}

function syncGliders(animate = false) {
    const railAct = document.querySelector(".v-rail-item.active");
    const railGlider = document.getElementById("vybe-rail-glider");
    if (railGlider) {
        if (railAct) {
            if (!animate) railGlider.classList.add("no-anim");
            railGlider.style.transform = `translate3d(0, ${railAct.offsetTop}px, 0)`;
            railGlider.classList.add("ready");
            if (!animate) {
                railGlider.getBoundingClientRect();
                railGlider.classList.remove("no-anim");
            }
        } else {
            railGlider.classList.remove("ready");
        }
    }

    const dockAct = document.querySelector(".v-dock-item.active");
    const dockPill = document.getElementById("vybe-dock-pill");
    if (dockPill && dockAct && dockAct.offsetWidth > 0) {
        if (!animate) dockPill.classList.add("no-anim");
        dockPill.style.width = `${dockAct.offsetWidth}px`;
        dockPill.style.transform = `translate3d(${dockAct.offsetLeft}px, 0, 0)`;
        dockPill.classList.add("ready");
        if (!animate) {
            dockPill.getBoundingClientRect();
            dockPill.classList.remove("no-anim");
        }
    }
}

function syncNav(animate = false, overrideKey = null) {
    const key = overrideKey || getRouteKey();
    syncHomeWatchSlot(key);

    // Watch highlights in the Home slot on BOTH Mobile Dock and PC Rail
    const dockKey = ["home", "category", "updates", "mylist", "profile"].includes(key) ? key : "home";
    const railKey = ["home", "category", "updates", "mylist", "profile", "feedback"].includes(key)
        ? key
        : (key === "watch" ? "home" : "");

    document.querySelectorAll(".v-rail-item[data-nav]").forEach((el) => {
        el.classList.toggle("active", el.dataset.nav === railKey);
    });
    document.querySelectorAll(".v-dock-item[data-dock]").forEach((el) => {
        el.classList.toggle("active", el.dataset.dock === dockKey);
    });

    syncGliders(animate);
}

export function setActiveNav(navKey) {
    const key = navKey === "home" && getRouteKey() === "watch" ? "watch" : navKey;
    syncNav(false, key);
}

// Auth, Profile Avatar (Synced across Top Bar + PC Rail + Mobile Dock) & Cloud Watch-History
function setAvatarUI(profiles) {
    if (!profiles?.length) return;
    const prof = profiles.find((p) => p.id === localStorage.getItem("dramakan_active_profile_id")) || profiles[0];
    const av = prof.avatar;
    const isEmoji = av && av.length <= 10 && !av.includes("http") && !av.includes("data:image");

    const topBtn = document.getElementById("vybeTopAuth");
    const railBtn = document.getElementById("vybeRailAuth");
    const dockBtn = document.getElementById("vybeDockAuth");

    if (topBtn) {
        topBtn.href = "profile.html";
        topBtn.classList.add("avatar-only");
        topBtn.innerHTML = isEmoji
            ? `<span class="v-av-emoji">${av}</span>`
            : `<img class="v-av-img" src="${av}" alt="Profile">`;
    }
    if (railBtn) {
        railBtn.href = "profile.html";
        railBtn.dataset.tip = prof.name || "Profile";
        railBtn.innerHTML = isEmoji
            ? `<span class="v-rail-av">${av}</span>`
            : `<img class="v-rail-av" src="${av}" alt="Profile">`;
    }
    if (dockBtn) {
        dockBtn.href = "profile.html";
        dockBtn.innerHTML = isEmoji
            ? `<span class="dock-av">${av}</span><span>You</span>`
            : `<img class="dock-av" src="${av}" alt="Profile"><span>You</span>`;
    }
}

function resetAuthUI() {
    const topBtn = document.getElementById("vybeTopAuth");
    const railBtn = document.getElementById("vybeRailAuth");
    const dockBtn = document.getElementById("vybeDockAuth");

    if (topBtn) {
        topBtn.href = "login.html";
        topBtn.classList.remove("avatar-only");
        topBtn.innerHTML = '<i class="fa-solid fa-user"></i> Sign In';
    }
    if (railBtn) {
        railBtn.href = "login.html";
        railBtn.dataset.tip = "Profile";
        railBtn.innerHTML = '<i class="fa-solid fa-user"></i>';
    }
    if (dockBtn) {
        dockBtn.href = "login.html";
        dockBtn.innerHTML = '<i class="fa-solid fa-user"></i><span>You</span>';
    }
}

function showSwitcher(profiles) {
    if (document.getElementById("vybe-switcher")) return;
    const ov = document.createElement("div");
    ov.id = "vybe-switcher";
    ov.className = "v-switcher";
    ov.innerHTML = '<h2 class="v-switcher-title">Who\'s watching?</h2><div class="v-switcher-grid"></div>';
    const grid = ov.querySelector(".v-switcher-grid");
    profiles.forEach((p) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "v-switcher-card";
        const isEmoji = p.avatar && p.avatar.length <= 10 && !p.avatar.includes("http") && !p.avatar.includes("data:image");
        card.innerHTML = isEmoji
            ? `<div class="v-switcher-avatar">${p.avatar}</div><span></span>`
            : `<img class="v-switcher-avatar" src="${p.avatar}" alt=""><span></span>`;
        card.querySelector("span").textContent = p.name;
        card.addEventListener("click", () => {
            localStorage.setItem("dramakan_profile_prompt_date", new Date().toDateString());
            localStorage.setItem("dramakan_active_profile_id", p.id);
            setAvatarUI(profiles);
            ov.classList.add("hidden");
            setTimeout(() => ov.remove(), 300);
        });
        grid.appendChild(card);
    });
    document.body.appendChild(ov);
}

async function initAuth() {
    try {
        const { auth, db, au, fs } = await getFb();
        au.onAuthStateChanged(auth, async (user) => {
            if (!user) {
                unsubHist?.(); unsubHist = null;
                resetAuthUI();
                window.dispatchEvent(new CustomEvent("vybe:history"));
                return;
            }
            try {
                const sub = await import("./subscription.js");
                sub.applySubscriptionPrivileges(await sub.getSubscriptionStatus(db, user.uid));
            } catch {}

            fs.onSnapshot(fs.doc(db, "users", user.uid), (snap) => {
                const d = snap.exists() ? snap.data() : {};
                const fallback = `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(user.displayName || user.email || "VYBE")}&backgroundColor=19191e`;
                const profs = d.profiles?.length ? d.profiles : [{ id: "default", name: d.username || "User", avatar: d.avatarUrl || fallback }];
                if (localStorage.getItem("dramakan_profile_prompt_date") !== new Date().toDateString() && profs.length > 1) showSwitcher(profs);
                else setAvatarUI(profs);
            });

            unsubHist?.();
            unsubHist = fs.onSnapshot(fs.collection(db, "users", user.uid, "history"), (snap) => {
                const map = {};
                snap.forEach((docSnap) => {
                    const h = docSnap.data();
                    if (h?.dramaId) map[String(h.dramaId)] = { ...h, id: String(h.dramaId) };
                });
                localStorage.setItem("dramakan_history", JSON.stringify(map));
                window.dispatchEvent(new CustomEvent("vybe:history"));
            });
        });
    } catch {
        window.dispatchEvent(new CustomEvent("vybe:history"));
    }
}

// Fast Cached Page Loader + Background Prefetch
async function loadPageHtml(href) {
    const key = new URL(href, location.href).pathname;
    if (HTML_CACHE.has(key)) return HTML_CACHE.get(key);
    const res = await fetch(href, { cache: "default" });
    if (!res.ok) throw new Error("Fetch failed");
    const html = await res.text();
    HTML_CACHE.set(key, html);
    return html;
}

function prefetchUrl(href) {
    try {
        const u = new URL(href, location.href);
        if (u.origin !== location.origin || HTML_CACHE.has(u.pathname)) return;
        loadPageHtml(u.href).catch(() => {});
    } catch {}
}

// Single-File Page Registry & Depth Cross-Dissolve Hybrid SPA Router
function drainQueue() {
    (window.__VYBE_Q__ || []).splice(0).forEach(([name, mod]) => PAGES.set(name, mod));
}

async function mountView() {
    drainQueue();
    const view = document.getElementById("vybe-view");
    if (!view) return;
    const name = view.dataset.page;
    const mod = PAGES.get(name);
    if (!mod || activePage === view) return;
    activePage = view;
    await mod.mount?.(view, Vybe);
    syncNav(false);
    window.VybePlayer?.syncPosition?.();
}

function boot(name) {
    drainQueue();
    const view = document.getElementById("vybe-view");
    if (view && view.dataset.page === name && activePage !== view) mountView();
}

function clearGhosts() {
    clearTimeout(ghostCleanupT);
    document.querySelectorAll(".v-ghost").forEach((el) => el.remove());
    document.querySelectorAll("style[data-ghost-style]").forEach((s) => s.remove());
    window.VybePlayer?.syncPosition?.();
}

export async function navigate(url, push = true) {
    const target = new URL(url, location.href);
    if (target.origin !== location.origin) { location.href = target.href; return; }

    const token = ++navSeq;
    toggleSearch(false);

    const bar = document.getElementById("vybe-bar");
    const isCached = HTML_CACHE.has(target.pathname);
    if (!isCached) {
        bar?.classList.remove("done");
        bar?.classList.add("active");
    }

    if (push) history.pushState({}, "", target.href);
    syncNav(true);

    try {
        const html = await loadPageHtml(target.href);
        if (token !== navSeq) return;

        const doc = new DOMParser().parseFromString(html, "text/html");
        const nextView = doc.getElementById("vybe-view");
        if (!nextView) { location.href = target.href; return; }

        clearGhosts();

        const curView = document.getElementById("vybe-view");
        const prevName = curView?.dataset.page;
        const prevScrollY = window.scrollY;

        // Snapshot outgoing view for seamless overlapping cross-dissolve (zero black flash)
        let ghost = null;
        if (curView) {
            ghost = curView.cloneNode(true);
            ghost.removeAttribute("id");
            ghost.removeAttribute("data-page");
            ghost.className = "v-ghost";
            ghost.style.top = `${-prevScrollY}px`;
            ghost.style.transformOrigin = `50% ${prevScrollY + Math.round(window.innerHeight * 0.42)}px`;
            ghost.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
            ghost.querySelectorAll("iframe, video, script").forEach((n) => n.remove());
        }

        if (prevName) PAGES.get(prevName)?.unmount?.();
        activePage = null;

        // Keep outgoing page's CSS alive briefly so ghost dissolves cleanly with full styling
        document.querySelectorAll("style[data-page-style]").forEach((s) => {
            s.removeAttribute("data-page-style");
            s.setAttribute("data-ghost-style", "");
        });
        const nextStyle = doc.querySelector("style[data-page-style]");
        if (nextStyle) document.head.appendChild(document.importNode(nextStyle, true));

        document.title = doc.title || "VYBE";

        const imported = document.importNode(nextView, true);
        imported.classList.add("v-enter");
        imported.addEventListener("animationend", () => {
            imported.classList.remove("v-enter");
            window.VybePlayer?.syncPosition?.();
        }, { once: true });

        if (ghost) document.body.appendChild(ghost);
        curView?.replaceWith(imported);
        window.scrollTo({ top: 0, behavior: "instant" });

        ghostCleanupT = setTimeout(clearGhosts, 270);

        const pageName = imported.dataset.page;
        if (pageName && !PAGES.has(pageName)) {
            const inlineScript = doc.querySelector("script[data-page-script]");
            if (inlineScript) {
                const s = document.createElement("script");
                s.type = "module";
                s.textContent = inlineScript.textContent;
                document.head.appendChild(s);
                s.remove();
            }
        } else {
            await mountView();
        }
    } catch {
        if (token === navSeq) location.href = target.href;
    } finally {
        if (token === navSeq && !isCached) {
            bar?.classList.remove("active");
            bar?.classList.add("done");
        }
    }
}

function bindRouter() {
    // Prefetch nav tabs on hover / touchstart for zero-latency swaps
    const onPre = (e) => {
        const a = e.target.closest?.("a[href]");
        if (!a || a.target === "_blank" || a.hasAttribute("data-no-spa")) return;
        const href = a.getAttribute("href");
        if (href && !href.startsWith("#") && !href.startsWith("mailto:") && !href.startsWith("javascript:")) {
            prefetchUrl(a.href);
        }
    };
    document.addEventListener("pointerenter", onPre, true);
    document.addEventListener("touchstart", onPre, { passive: true, capture: true });

    document.addEventListener("click", (e) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const a = e.target.closest("a[href]");
        if (!a || a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-no-spa")) return;
        const href = a.getAttribute("href");
        if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("javascript:")) return;
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin) return;
        if (url.href === location.href) {
            e.preventDefault();
            toggleSearch(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        e.preventDefault();
        navigate(url.href, true);
    });
    window.addEventListener("popstate", () => navigate(location.href, false));
}

export const Vybe = { PROXY, API, IMG, KEY, CATS, slug, isVip, savedIds, toast, getFb, makeBannerAd, toggleMyList, navigate, boot, setActiveNav };
window.Vybe = Vybe;

document.addEventListener("DOMContentLoaded", () => {
    // Seed cache with current page HTML for instant return trips
    HTML_CACHE.set(location.pathname, document.documentElement.outerHTML);
    mountShell();
    bindRouter();
    syncNav(false);
    initAuth();
    mountView();
initVybeTv();
});
async function initNativeNotifications() {
    if (window.__vybeNotifWatcherStarted) return;
    window.__vybeNotifWatcherStarted = true;

    const SEEN_KEY = "vybe_seen_notif_ids";
    const getSeen = () => {
        try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "null"); }
        catch { return null; }
    };
    const saveSeen = (ids) => {
        try { localStorage.setItem(SEEN_KEY, JSON.stringify(ids.slice(0, 40))); } catch {}
    };
    const toFullUrl = (rawLink = "") => {
        const s = String(rawLink || "").trim();
        if (!s) return new URL("updates.html", location.origin).href;
        if (/^https?:\/\//i.test(s)) return s;
        return new URL(s.replace(/^watch\.html/i, "vybewatch.html"), location.origin).href;
    };

    try {
        const { auth, db, fs } = await getFb();
        const q = fs.query(
            fs.collection(db, "notifications"),
            fs.orderBy("createdAt", "desc"),
            fs.limit(10)
        );

        fs.onSnapshot(q, (snap) => {
            const user = auth.currentUser;
            const docs = [];
            snap.forEach((docSnap) => {
                const d = docSnap.data() || {};
                const isGlobal = d.target === "all" || d.target === "viewers";
                const isMine = Boolean(user && (d.target === user.uid || d.target === user.email));
                if (isGlobal || isMine) {
                    docs.push({
                        id: docSnap.id,
                        title: d.title || "New on VYBE",
                        body: d.message || d.body || "Tap to open VYBE.",
                        url: toFullUrl(d.link)
                    });
                }
            });

            const seen = getSeen();
            // First launch: remember old posts silently so users don't get spammed
            if (!Array.isArray(seen)) {
                saveSeen(docs.map((d) => d.id));
                return;
            }

            const seenSet = new Set(seen);
            const fresh = docs.filter((d) => !seenSet.has(d.id));
            if (!fresh.length) return;

            saveSeen([...fresh.map((d) => d.id), ...seen]);

            // Clear updates.html 1-hour cache so the new movie loads right away
            localStorage.removeItem("Dramakan_Community_Cache");
            localStorage.removeItem("Dramakan_Community_Time");

            const newest = fresh[0];
            if (window.vybeNative?.notify) {
                window.vybeNative.notify({
                    title: newest.title,
                    body: newest.body,
                    url: newest.url
                });
            } else {
                toast(`${newest.title}: ${newest.body}`);
            }
        });
    } catch {}
}

document.addEventListener("DOMContentLoaded", () => {
    // Seed cache with current page HTML for instant return trips
    HTML_CACHE.set(location.pathname, document.documentElement.outerHTML);
    mountShell();
    bindRouter();
    syncNav(false);
    initAuth();
    initNativeNotifications();
    mountView();
});