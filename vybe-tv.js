"use strict";

const FOCUSABLE_SELECTOR = [
    ".v-rail-item",
    ".v-cmd-trigger",
    ".v-icon-btn",
    ".v-auth-btn",
    ".stage-acts a[href]",
    ".stage-acts button:not([disabled])",
    ".hot-item",
    ".mood-pill",
    ".shelf-link",
    ".shelf-all",
    ".v-cw",
    ".v-card > a[href]",
    ".wide-card",
    ".u-tab",
    ".u-item-btn",
    ".u-refresh",
    ".u-cta:not([hidden])",
    ".v-sf-btn",
    ".v-search-row",
    ".v-quick-pill",
    ".v-search-esc",
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled]):not([type='hidden'])",
    "select:not([disabled])",
    "textarea:not([disabled])"
].join(",");

const SKIP_SELECTOR = ".v-card .v-add, .v-cw .v-del, .shelf-arrow, .stage-dot, .v-dock-item";

let tvModeActive = false;
let lastFocusedEl = null;

function isTvEnvironment() {
    try {
        if (window.VybeAndroid && typeof window.VybeAndroid.isTv === "function" && window.VybeAndroid.isTv()) {
            return true;
        }
    } catch {
        // Ignore bridge errors outside Android
    }
    const ua = navigator.userAgent || "";
    return /\b(Android TV|GoogleTV|AFT|BRAVIA|SmartTV|Tizen|Web0S|CrKey|MIBOX|SHIELD)\b/i.test(ua);
}

function enableTvMode() {
    if (tvModeActive) return;
    tvModeActive = true;
    document.documentElement.classList.add("vybe-tv-mode");
}

function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.matches(SKIP_SELECTOR)) return false;
    if (el.closest("[hidden], .is-hidden, .v-ghost")) return false;

    const sheet = el.closest("#vybe-search-sheet");
    if (sheet && !sheet.classList.contains("open")) return false;

    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0) {
        return false;
    }

    const rect = el.getBoundingClientRect();
    return rect.width >= 6 && rect.height >= 6;
}

function getFocusableElements() {
    const searchSheet = document.getElementById("vybe-search-sheet");
    const scope = searchSheet && searchSheet.classList.contains("open") ? searchSheet : document;
    const raw = scope.querySelectorAll(FOCUSABLE_SELECTOR);
    const list = [];

    for (const el of raw) {
        if (!isElementVisible(el)) continue;
        if (el.classList.contains("v-cw") && !el.hasAttribute("tabindex")) {
            el.setAttribute("tabindex", "0");
        }
        list.push(el);
    }
    return list;
}

function setFocus(el) {
    if (!el || !el.isConnected) return false;
    if (lastFocusedEl && lastFocusedEl !== el) {
        lastFocusedEl.classList.remove("tv-focused");
    }
    lastFocusedEl = el;
    el.classList.add("tv-focused");

    try {
        el.focus({ preventScroll: true });
    } catch {
        // Fallback if element cannot accept native focus
    }

    const isFixedChrome = Boolean(el.closest(".v-rail, .v-topbar"));
    if (!isFixedChrome) {
        try {
            el.scrollIntoView({
                behavior: "smooth",
                block: "center",
                inline: "center"
            });
        } catch {
            el.scrollIntoView();
        }
    }
    return true;
}

function focusFirstAvailable() {
    const preferred = [
        "#vybe-search-sheet.open #vybe-spotlight-input",
        "#stagePlay",
        ".v-card > a[href]",
        ".u-item-btn",
        ".v-rail-item.active",
        ".v-rail-item"
    ];

    for (const sel of preferred) {
        const el = document.querySelector(sel);
        if (el && isElementVisible(el)) {
            return setFocus(el);
        }
    }

    const all = getFocusableElements();
    return all.length > 0 ? setFocus(all[0]) : false;
}

function findNextFocusable(current, direction, candidates) {
    const curRect = current.getBoundingClientRect();
    const cx = curRect.left + curRect.width / 2;
    const cy = curRect.top + curRect.height / 2;
    const curContainer = current.closest(".rail, .mood-rail, .stage-acts, .hot-list, .v-rail-nav, .u-tabs");

    let bestEl = null;
    let bestScore = Infinity;

    for (const el of candidates) {
        if (el === current) continue;
        const r = el.getBoundingClientRect();
        const tx = r.left + r.width / 2;
        const ty = r.top + r.height / 2;

        let primary = 0;
        let secondary = 0;

        if (direction === "RIGHT") {
            if (tx <= cx + 4) continue;
            primary = Math.max(0, r.left - curRect.right) + (tx - cx) * 0.25;
            secondary = Math.abs(ty - cy);
        } else if (direction === "LEFT") {
            if (tx >= cx - 4) continue;
            primary = Math.max(0, curRect.left - r.right) + (cx - tx) * 0.25;
            secondary = Math.abs(ty - cy);
        } else if (direction === "DOWN") {
            if (ty <= cy + 4) continue;
            primary = Math.max(0, r.top - curRect.bottom) + (ty - cy) * 0.25;
            secondary = Math.abs(tx - cx);
        } else if (direction === "UP") {
            if (ty >= cy - 4) continue;
            primary = Math.max(0, curRect.top - r.bottom) + (cy - ty) * 0.25;
            secondary = Math.abs(tx - cx);
        } else {
            continue;
        }

        // Strongly keep Left/Right inside the same movie rail or tab strip
        const sameContainer = Boolean(curContainer && el.closest(".rail, .mood-rail, .stage-acts, .hot-list, .v-rail-nav, .u-tabs") === curContainer);
        let weight = 2.6;

        if ((direction === "LEFT" || direction === "RIGHT") && sameContainer) {
            weight = 0.5;
        } else if ((direction === "UP" || direction === "DOWN") && curContainer && sameContainer && !curContainer.classList.contains("v-rail-nav") && !curContainer.classList.contains("hot-list")) {
            // Avoid bouncing within a horizontal shelf when pressing Up/Down
            continue;
        }

        let score = primary + secondary * weight;
        if ((direction === "LEFT" || direction === "RIGHT") && sameContainer) {
            score *= 0.45;
        }

        if (score < bestScore) {
            bestScore = score;
            bestEl = el;
        }
    }

    return bestEl;
}

function handleMediaKey(action) {
    const video = document.querySelector("video");
    if (!video) return false;
    try {
        if (action === "PLAY_PAUSE") {
            if (video.paused) video.play().catch(() => {});
            else video.pause();
            return true;
        }
        if (action === "REWIND") {
            video.currentTime = Math.max(0, video.currentTime - 10);
            return true;
        }
        if (action === "FAST_FORWARD") {
            video.currentTime = Math.min(video.duration || video.currentTime + 10, video.currentTime + 10);
            return true;
        }
    } catch {
        return false;
    }
    return false;
}

function handleBackKey() {
    // 1. Close Command Search if open
    const searchSheet = document.getElementById("vybe-search-sheet");
    if (searchSheet && searchSheet.classList.contains("open")) {
        document.getElementById("vybeSearchClose")?.click();
        setTimeout(focusFirstAvailable, 80);
        return true;
    }

    // 2. Exit fullscreen video if active
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
        return true;
    }

    // 3. Navigate back if not on Home
    const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    const isHome = file === "" || file === "index.html" || file === "vybe.html";
    if (!isHome && window.history.length > 1) {
        window.history.back();
        return true;
    }

    // Return false on Home so Android TV exits cleanly without trapping the user
    return false;
}

function handleTvKey(action) {
    enableTvMode();

    if (action === "PLAY_PAUSE" || action === "REWIND" || action === "FAST_FORWARD") {
        return handleMediaKey(action);
    }

    if (action === "BACK") {
        return handleBackKey();
    }

    const candidates = getFocusableElements();
    if (!candidates.length) return false;

    const active = (document.activeElement && candidates.includes(document.activeElement))
        ? document.activeElement
        : (lastFocusedEl && candidates.includes(lastFocusedEl) ? lastFocusedEl : null);

    if (action === "OK") {
        if (!active) return focusFirstAvailable();
        if (active.matches("input, textarea")) {
            active.focus();
            return true;
        }
        active.click();
        return true;
    }

    if (action === "UP" || action === "DOWN" || action === "LEFT" || action === "RIGHT") {
        if (!active) return focusFirstAvailable();
        const next = findNextFocusable(active, action, candidates);
        if (next) return setFocus(next);
        return true;
    }

    return false;
}

export function initVybeTv() {
    if (window.__vybeTvInitialized) return;
    window.__vybeTvInitialized = true;

    window.vybeTvKey = handleTvKey;

    if (isTvEnvironment()) {
        enableTvMode();
        setTimeout(focusFirstAvailable, 350);
    }

    // Keyboard & WebView D-pad listener (works on TV remotes AND PC keyboard testing)
    window.addEventListener("keydown", (e) => {
        const isTyping = document.activeElement?.matches("input, textarea") && !["Escape", "ArrowDown", "ArrowUp"].includes(e.key);
        if (isTyping) return;

        let action = null;
        if (e.key === "ArrowUp") action = "UP";
        else if (e.key === "ArrowDown") action = "DOWN";
        else if (e.key === "ArrowLeft") action = "LEFT";
        else if (e.key === "ArrowRight") action = "RIGHT";
        else if (e.key === "Enter" || e.key === "Select") action = "OK";
        else if (e.key === "Escape" || e.key === "GoBack" || e.key === "BrowserBack") action = "BACK";
        else if (e.key === "MediaPlayPause") action = "PLAY_PAUSE";
        else if (e.key === "MediaRewind") action = "REWIND";
        else if (e.key === "MediaFastForward") action = "FAST_FORWARD";

        if (!action) return;

        // Only take over Enter/Escape once TV mode is active (or immediately on any arrow press)
        if (!tvModeActive && (action === "OK" || action === "BACK")) return;

        const handled = handleTvKey(action);
        if (handled) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);

    // Re-focus cleanly when VYBE's SPA router swaps #vybe-view
    const observer = new MutationObserver(() => {
        if (!tvModeActive) return;
        if (!lastFocusedEl || !lastFocusedEl.isConnected) {
            setTimeout(focusFirstAvailable, 180);
        }
    });
    observer.observe(document.body, { childList: true, subtree: false });

    // Remove TV highlight class when a mouse moves on desktop
    window.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse" && lastFocusedEl) {
            lastFocusedEl.classList.remove("tv-focused");
        }
    }, { passive: true });
}