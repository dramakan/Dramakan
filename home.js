"use strict";

let ac = null;
let heroTimer = null;
let dataObs = null;
let sentObs = null;

export function unmount() {
    ac?.abort();
    ac = null;
    clearInterval(heroTimer);
    heroTimer = null;
    dataObs?.disconnect();
    dataObs = null;
    sentObs?.disconnect();
    sentObs = null;
}

export async function mount(root, Vybe) {
    unmount();
    ac = new AbortController();
    const { signal } = ac;
    const $ = (id) => root.querySelector(`#${id}`);

    // Bind Mobile Search
    Vybe.bindSearch($("mobileSearchInput"), $("mobileSearchResults"), signal);

    function fillSkels(rail, n = 7) {
        if (!rail) return;
        const f = document.createDocumentFragment();
        for (let i = 0; i < n; i++) {
            const d = document.createElement("div");
            d.className = "v-skel";
            f.appendChild(d);
        }
        rail.innerHTML = "";
        rail.appendChild(f);
    }

    function renderRail(railEl, items, { ranked = false, inlineAd = false } = {}) {
        if (!railEl) return;
        const listSet = Vybe.savedIds();
        const frag = document.createDocumentFragment();
        const adPos = Math.floor(Math.random() * 4) + 3;

        items.forEach((it, idx) => {
            const id = String(it.id);
            const title = it.title || it.name || "Untitled";
            const poster = it.poster_path ? `${Vybe.IMG}/w342${it.poster_path}` : (it.img || "default-poster.jpg");
            const yr = (it.release_date || it.first_air_date || "").slice(0, 4);
            const score = it.vote_average > 0 ? `★ ${it.vote_average.toFixed(1)}` : "";
            const inList = listSet.has(id);

            const card = document.createElement("div");
            card.className = ranked && idx < 10 ? "v-card ranked" : "v-card";
            card.dataset.id = id;
            card.dataset.title = title;
            card.dataset.img = poster;

            if (ranked && idx < 10) {
                const r = document.createElement("div");
                r.className = "v-rank";
                r.textContent = String(idx + 1);
                card.appendChild(r);
            }

            const a = document.createElement("a");
            a.href = `watch.html?id=${encodeURIComponent(id)}`;
            a.innerHTML = `<div class="v-poster"><img src="${poster}" alt="" loading="lazy" decoding="async"></div><div class="v-title"></div><div class="v-sub"></div>`;
            const img = a.querySelector("img");
            img.alt = title;
            img.addEventListener("error", () => { img.src = "default-poster.jpg"; }, { once: true });
            a.querySelector(".v-title").textContent = title;
            a.querySelector(".v-sub").textContent = [yr, score].filter(Boolean).join(" · ") || "HD";

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = inList ? "v-add active" : "v-add";
            btn.dataset.toggleList = "1";
            btn.setAttribute("aria-label", inList ? "Remove from My List" : "Add to My List");
            btn.innerHTML = inList ? '<i class="fas fa-check"></i>' : '<i class="fas fa-plus"></i>';

            card.append(a, btn);
            frag.appendChild(card);

            if (inlineAd && !Vybe.isVip() && idx === adPos) {
                const adCard = document.createElement("div");
                adCard.className = "v-card ad-inline";
                adCard.innerHTML = `<iframe src="ad-160x300.html?r=${Math.random().toString(36).slice(2, 7)}" width="160" height="300" frameborder="0" scrolling="no" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" title="Sponsored"></iframe>`;
                frag.appendChild(adCard);
            }
        });

        railEl.innerHTML = "";
        railEl.appendChild(frag);
    }

    // Continue Watching (Up Next)
    function renderCW() {
        const sec = $("cwSection");
        const rail = $("cwRail");
        if (!sec || !rail) return;

        let items = [];
        try {
            items = Object.values(JSON.parse(localStorage.getItem("dramakan_history")) || {})
                .filter((x) => x?.link && x?.title && !x.link.toLowerCase().includes("index.html"))
                .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
                .slice(0, 12);
        } catch {}

        sec.hidden = !items.length;
        if (!items.length) return;

        const frag = document.createDocumentFragment();
        items.forEach((it) => {
            const card = document.createElement("div");
            card.className = "v-cw";
            card.dataset.href = it.link;
            const thumb = it.backdrop_path ? `${Vybe.IMG}/w500${it.backdrop_path}` : (it.backdrop || it.img || "default-poster.jpg");
            const pct = Math.min(Math.max(it.progress || 40, 8), 96);
            card.innerHTML = `
                <div class="v-cw-thumb">
                    <img src="${thumb}" alt="" loading="lazy">
                    <button type="button" class="v-del" data-del-id="${it.id || ""}" aria-label="Remove"><i class="fas fa-xmark"></i></button>
                    <div class="v-cw-bar"><div class="v-cw-fill" style="width:${pct}%"></div></div>
                </div>
                <div class="v-title"></div>
                <div class="v-sub"></div>`;
            card.querySelector("img").addEventListener("error", (e) => { e.target.src = it.img || "default-poster.jpg"; }, { once: true });
            card.querySelector(".v-title").textContent = it.title;
            card.querySelector(".v-sub").textContent = it.computedIsMovie ? "Continue Movie" : `S${it.season || 1} · E${it.episode || 1}`;
            frag.appendChild(card);
        });
        rail.innerHTML = "";
        rail.appendChild(frag);
    }

    renderCW();
    window.addEventListener("vybe:history", renderCW, { signal });

    $("cwRail")?.addEventListener("click", async (e) => {
        const del = e.target.closest("[data-del-id]");
        if (del) {
            e.stopPropagation();
            const id = del.dataset.delId;
            const hist = JSON.parse(localStorage.getItem("dramakan_history") || "{}");
            delete hist[id];
            localStorage.setItem("dramakan_history", JSON.stringify(hist));
            try {
                const fb = await Vybe.getFb();
                if (fb.auth.currentUser) await fb.fs.deleteDoc(fb.fs.doc(fb.db, "users", fb.auth.currentUser.uid, "history", String(id)));
            } catch {}
            renderCW();
            Vybe.toast("Removed from Up Next");
            return;
        }
        const c = e.target.closest(".v-cw");
        if (c?.dataset.href) Vybe.navigate(c.dataset.href);
    }, { signal });

    // Endless Category Wave Engine
    const infRoot = $("infiniteRoot");
    const shelfMap = new Map();
    let cluster = "all", catIdx = 0, wave = 1, mounted = 2, spawning = false;
    const filteredCats = () => cluster === "all" ? Vybe.CATS : Vybe.CATS.filter((c) => c[3].split(" ").includes(cluster));

    dataObs = new IntersectionObserver((entries, obs) => {
        entries.forEach(async (e) => {
            if (!e.isIntersecting) return;
            const cfg = shelfMap.get(e.target.id);
            if (!cfg) return;
            obs.unobserve(e.target);
            try {
                const r = await fetch(cfg.url, { signal });
                if (!r.ok) throw 0;
                const d = await r.json();
                const res = (d.results || []).filter((x) => x.poster_path).slice(0, 16);
                if (!res.length) return e.target.closest(".shelf")?.remove();
                renderRail(e.target, res, { inlineAd: cfg.inlineAd });
            } catch {
                if (!signal.aborted) e.target.closest(".shelf")?.remove();
            }
        });
    }, { rootMargin: "700px 0px" });

    function spawnBatch(n = 4) {
        if (spawning || !infRoot) return;
        spawning = true;
        const list = filteredCats();
        const frag = document.createDocumentFragment();
        const grids = [];

        for (let i = 0; i < n && list.length; i++) {
            if (catIdx >= list.length) { wave++; catIdx = 0; }
            const [title, , path] = list[catIdx++];
            mounted++;
            const gid = `cat-w${wave}-${mounted}`;
            const page = ((wave - 1) % 10) + 1;
            const sep = path.includes("?") ? "&" : "?";
            const catHref = `category.html?c=${encodeURIComponent(Vybe.slug(title))}`;

            const sec = document.createElement("section");
            sec.className = "shelf";
            sec.innerHTML = `
                <div class="shelf-head">
                    <a href="${catHref}" class="shelf-link"><span></span><i class="fas fa-chevron-right"></i></a>
                    <div class="shelf-ctrl">
                        <button type="button" class="shelf-arrow" data-scroll="${gid}" data-d="-1" aria-label="Scroll left"><i class="fas fa-chevron-left"></i></button>
                        <button type="button" class="shelf-arrow" data-scroll="${gid}" data-d="1" aria-label="Scroll right"><i class="fas fa-chevron-right"></i></button>
                        <a href="${catHref}" class="shelf-all">View All <i class="fas fa-chevron-right"></i></a>
                    </div>
                </div>
                <div id="${gid}" class="rail"></div>`;
            sec.querySelector(".shelf-link span").textContent = wave > 1 ? `${title} · Vol. ${wave}` : title;

            const rail = sec.querySelector(".rail");
            fillSkels(rail, 7);
            shelfMap.set(gid, { url: `${Vybe.API}${path}${sep}api_key=${Vybe.KEY}&page=${page}`, inlineAd: mounted <= 18 && mounted % 3 === 0 });
            frag.appendChild(sec);
            grids.push(rail);

            if (mounted % 3 === 0) {
                const ad = Vybe.makeBannerAd();
                if (ad) frag.appendChild(ad);
            }
        }

        infRoot.appendChild(frag);
        grids.forEach((g) => dataObs.observe(g));
        const st = $("sentinelText");
        if (st) st.textContent = `${mounted} shelves loaded · Keep scrolling`;
        setTimeout(() => { spawning = false; }, 100);
    }

    sentObs = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) spawnBatch(4);
    }, { rootMargin: "900px 0px" });
    sentObs.observe($("sentinel"));

    // Cluster Chips
    $("chipRail")?.addEventListener("click", (e) => {
        const btn = e.target.closest(".v-chip");
        if (!btn || btn.dataset.c === cluster) return;
        root.querySelectorAll("#chipRail .v-chip").forEach((c) => c.classList.toggle("active", c === btn));
        cluster = btn.dataset.c;
        catIdx = 0; wave = 1; mounted = cluster === "all" ? 2 : 0;
        shelfMap.clear();
        infRoot.innerHTML = "";
        root.querySelectorAll("#gallery > section[data-c]").forEach((s) => {
            s.style.display = cluster === "all" || s.dataset.c.split(" ").includes(cluster) ? "" : "none";
        });
        spawnBatch(5);
    }, { signal });

    // Delegated Gallery Controls (Scroll Arrows + My List Toggle)
    $("gallery")?.addEventListener("click", (e) => {
        const arr = e.target.closest(".shelf-arrow");
        if (arr) {
            const rail = $(arr.dataset.scroll);
            rail?.scrollBy({ left: (+arr.dataset.d) * Math.max(rail.clientWidth * 0.8, 360), behavior: "smooth" });
            return;
        }
        const bm = e.target.closest("[data-toggle-list]");
        if (bm) {
            e.preventDefault();
            e.stopPropagation();
            const c = bm.closest(".v-card");
            Vybe.toggleMyList(bm, c.dataset.title, c.dataset.img, `watch.html?id=${c.dataset.id}`, c.dataset.id);
        }
    }, { signal });

    // Hero Carousel Controls
    let heroIdx = 0, heroTotal = 0;
    const setSlide = (n) => {
        if (!heroTotal) return;
        heroIdx = (n + heroTotal) % heroTotal;
        const tr = $("heroTrack");
        if (tr) tr.style.transform = `translate3d(-${heroIdx * 100}%,0,0)`;
        root.querySelectorAll(".hero-dot").forEach((d, i) => d.classList.toggle("active", i === heroIdx));
    };
    const resetAuto = () => {
        clearInterval(heroTimer);
        heroTimer = setInterval(() => { if (!document.hidden) setSlide(heroIdx + 1); }, 6500);
    };

    const heroEl = $("heroSection");
    $("heroPrev")?.addEventListener("click", () => { setSlide(heroIdx - 1); resetAuto(); }, { signal });
    $("heroNext")?.addEventListener("click", () => { setSlide(heroIdx + 1); resetAuto(); }, { signal });
    $("heroDots")?.addEventListener("click", (e) => {
        const d = e.target.closest("[data-dot]");
        if (d) { setSlide(+d.dataset.dot); resetAuto(); }
    }, { signal });

    let sx = 0;
    heroEl?.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; clearInterval(heroTimer); }, { passive: true, signal });
    heroEl?.addEventListener("touchend", (e) => {
        const dx = sx - e.changedTouches[0].clientX;
        if (dx > 45) setSlide(heroIdx + 1);
        else if (dx < -45) setSlide(heroIdx - 1);
        resetAuto();
    }, { passive: true, signal });

    heroEl?.addEventListener("click", (e) => {
        const b = e.target.closest("[data-hero-add]");
        if (b) Vybe.toggleMyList(b, decodeURIComponent(b.dataset.t), b.dataset.i, `watch.html?id=${b.dataset.heroAdd}`, b.dataset.heroAdd);
    }, { signal });

    heroEl?.addEventListener("pointerenter", (e) => {
        if (window.innerWidth <= 960) return;
        const s = e.target.closest(".hero-slide");
        const k = s?.dataset.trailer;
        if (!k) return;
        const box = s.querySelector(".hero-trailer");
        if (box && !box.innerHTML) {
            box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(k)}?autoplay=1&mute=1&controls=0&loop=1&playlist=${encodeURIComponent(k)}&playsinline=1" allow="autoplay;encrypted-media"></iframe>`;
        }
        box?.classList.add("on");
    }, { capture: true, signal });

    heroEl?.addEventListener("pointerleave", (e) => {
        e.target.closest(".hero-slide")?.querySelector(".hero-trailer")?.classList.remove("on");
    }, { capture: true, signal });

    // Initial Data Boot
    const firstBanner = Vybe.makeBannerAd();
    if (firstBanner) $("primaryBannerMount")?.appendChild(firstBanner);

    fillSkels($("trending-grid"), 8);
    fillSkels($("trending-india-grid"), 8);
    spawnBatch(5);

    const today = new Date().toISOString().split("T")[0];
    try {
        const [tAll, tTv, inMov, inTv] = await Promise.all([
            fetch(`${Vybe.API}/trending/all/week?api_key=${Vybe.KEY}`, { signal }).then((r) => r.json()),
            fetch(`${Vybe.API}/trending/tv/week?api_key=${Vybe.KEY}`, { signal }).then((r) => r.json()),
            fetch(`${Vybe.API}/discover/movie?api_key=${Vybe.KEY}&region=IN&with_origin_country=IN&primary_release_date.lte=${today}&sort_by=popularity.desc&vote_count.gte=3`, { signal }).then((r) => r.json()),
            fetch(`${Vybe.API}/discover/tv?api_key=${Vybe.KEY}&with_origin_country=IN&first_air_date.lte=${today}&sort_by=popularity.desc&vote_count.gte=3`, { signal }).then((r) => r.json())
        ]);
        if (signal.aborted) return;

        renderRail($("trending-grid"), (tTv.results || []).slice(0, 15), { ranked: true, inlineAd: true });
        renderRail($("trending-india-grid"), [...(inMov.results || []).slice(0, 11), ...(inTv.results || []).slice(0, 4)], { ranked: true, inlineAd: true });

        const picks = (tAll.results || []).filter((x) => x.backdrop_path).slice(0, 5);
        const detailed = await Promise.all(picks.map(async (item) => {
            const mt = item.media_type === "movie" ? "movie" : "tv";
            try {
                const d = await fetch(`${Vybe.API}/${mt}/${item.id}?api_key=${Vybe.KEY}&append_to_response=images,videos`, { signal }).then((r) => r.json());
                item.logo = d.images?.logos?.find((l) => l.iso_639_1 === "en") || d.images?.logos?.[0];
                const vids = d.videos?.results || [];
                item.trailer = (vids.find((v) => v.type === "Trailer" && v.site === "YouTube") || vids.find((v) => v.site === "YouTube"))?.key || "";
            } catch {}
            return item;
        }));
        if (signal.aborted) return;

        const track = $("heroTrack");
        const dots = $("heroDots");
        const mySet = Vybe.savedIds();
        const sFrag = document.createDocumentFragment();
        const dFrag = document.createDocumentFragment();

        detailed.forEach((d, idx) => {
            const title = d.title || d.name || "Featured";
            const yr = (d.release_date || d.first_air_date || "2026").slice(0, 4);
            const inL = mySet.has(String(d.id));

            const slide = document.createElement("div");
            slide.className = "hero-slide";
            slide.dataset.trailer = d.trailer || "";
            slide.innerHTML = `
                <img class="hero-bg" src="${Vybe.IMG}/w1280${d.backdrop_path}" alt="" ${idx ? 'loading="lazy"' : ""}>
                <div class="hero-trailer"></div>
                <div class="hero-scrim"></div>
                <div class="hero-body">
                    <span class="hero-eyebrow">${d.media_type === "movie" ? "Featured Film" : "Featured Series"}</span>
                    ${d.logo?.file_path ? `<img class="hero-logo" src="${Vybe.IMG}/w500${d.logo.file_path}" alt="">` : `<h1 class="hero-title"></h1>`}
                    <div class="hero-meta">
                        <span class="star">★ ${d.vote_average ? d.vote_average.toFixed(1) : "NR"}</span>
                        <span>·</span><span>${yr}</span>
                        <span class="hd">HD</span>
                    </div>
                    <p class="hero-desc"></p>
                    <div class="hero-btns">
                        <a href="watch.html?id=${encodeURIComponent(d.id)}" class="v-btn v-btn-primary"><i class="fas fa-play"></i> Watch Now</a>
                        <button type="button" class="v-btn v-btn-glass ${inL ? "active" : ""}" data-hero-add="${d.id}" data-t="${encodeURIComponent(title)}" data-i="${Vybe.IMG}/w500${d.poster_path || d.backdrop_path}">
                            <i class="fas ${inL ? "fa-check" : "fa-plus"}"></i> ${inL ? "In My List" : "My List"}
                        </button>
                    </div>
                </div>`;
            const h1 = slide.querySelector(".hero-title");
            if (h1) h1.textContent = title;
            slide.querySelector(".hero-bg").alt = title;
            const logo = slide.querySelector(".hero-logo");
            if (logo) logo.alt = title;
            slide.querySelector(".hero-desc").textContent = d.overview || "";
            sFrag.appendChild(slide);

            const dot = document.createElement("button");
            dot.type = "button";
            dot.className = idx === 0 ? "hero-dot active" : "hero-dot";
            dot.dataset.dot = String(idx);
            dot.setAttribute("aria-label", `Slide ${idx + 1}`);
            dFrag.appendChild(dot);
        });

        track.innerHTML = "";
        track.appendChild(sFrag);
        dots.innerHTML = "";
        dots.appendChild(dFrag);
        heroTotal = detailed.length;
        resetAuto();
    } catch {}
}