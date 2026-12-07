"use strict";

import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getFirestore, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyB7i67_T7fs87BHIY2Pxs6KRAknhXrowIA",
    authDomain: "dramakan007.firebaseapp.com",
    projectId: "dramakan007"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const SANDBOX_TOKENS = "allow-scripts allow-forms allow-presentation allow-same-origin";

let sandboxObserver = null;
let unsubUserDoc = null;
let resolvedOnce = false;
let resolveReady = null;
const ready = new Promise((r) => { resolveReady = r; });

const isTestAdsMode = () => new URLSearchParams(location.search).get("testads") === "1";

function computeState(rawTier) {
    const forceFree = isTestAdsMode();
    const tier = forceFree ? "Basic" : (rawTier || "Basic");
    const isCrownOrPremium = /Crown|Premium/i.test(tier);
    const isElite = /Elite/i.test(tier);
    const isPlus = /Plus/i.test(tier);
    const isVip = /Plus|Elite|Premium|Crown|VIP/i.test(tier);

    return {
        tier,
        forceFree,
        isVip,
        skipPlayerAds: isVip,
        hideSiteAds: isCrownOrPremium || isElite,
        enforceSandbox: isCrownOrPremium,
        isPlus,
        isElite,
        isCrownOrPremium
    };
}

let currentState = computeState(
    localStorage.getItem("dramakan_vip_tier") ||
    localStorage.getItem("dramakan_user_plan") ||
    "Basic"
);

function isVideoPlayerIframe(iframe) {
    if (!iframe || iframe.tagName !== "IFRAME") return false;
    if (iframe.id === "video-player-iframe" || iframe.hasAttribute("data-vybe-player")) return true;
    if (iframe.closest(".v-ad-band, .v-ad-slot, .w-ad-stage, .ad-inline, .w-trailer-box")) return false;
    const src = iframe.getAttribute("src") || "";
    if (!src || src.includes("google") || src.includes("firebase") || src.includes("ad-160x300")) return false;
    return Boolean(iframe.closest(".w-player, .player-box"));
}

function applySandboxToIframe(iframe, enforceSandbox) {
    if (!isVideoPlayerIframe(iframe)) return;
    const hasSandbox = iframe.hasAttribute("sandbox");
    let changed = false;

    if (enforceSandbox && !hasSandbox) {
        iframe.setAttribute("sandbox", SANDBOX_TOKENS);
        changed = true;
    } else if (!enforceSandbox && hasSandbox) {
        iframe.removeAttribute("sandbox");
        changed = true;
    }

    const currentSrc = iframe.getAttribute("src") || "";
    if (changed && currentSrc && currentSrc !== "about:blank") {
        iframe.src = "about:blank";
        setTimeout(() => { iframe.src = currentSrc; }, 40);
    }
}

function updateVIPButton(tier) {
    const vipBtns = document.querySelectorAll(".vip-header-btn");
    vipBtns.forEach((btn) => {
        if (/Crown|Premium/i.test(tier)) {
            btn.innerHTML = '<i class="fas fa-crown"></i> Premium VIP';
            btn.className = "vip-header-btn status-crown";
            btn.href = "profile.html";
        } else if (/Elite|Plus/i.test(tier)) {
            btn.innerHTML = '<i class="fas fa-gem"></i> VIP Member';
            btn.className = "vip-header-btn status-elite";
            btn.href = "subscription.html";
        } else {
            btn.innerHTML = '<i class="fas fa-bolt"></i> Upgrade VIP';
            btn.className = "vip-header-btn status-basic";
            btn.href = "subscription.html";
        }
    });
}

function applyPremiumFeatures(rawTier) {
    currentState = computeState(rawTier);

    // 1. Sync Site Ad Visibility Classes (Always clear when Basic / Test Mode)
    const hideAds = currentState.hideSiteAds;
    document.documentElement.classList.toggle("premium-ad-free-mode", hideAds);
    document.body?.classList.toggle("premium-ad-free-mode", hideAds);
    document.body?.classList.toggle("premium-active", hideAds);

    const existingStyle = document.getElementById("premium-ad-blocker");
    if (hideAds) {
        if (!existingStyle) {
            const style = document.createElement("style");
            style.id = "premium-ad-blocker";
            style.textContent = `
                ins.adsbygoogle, .ad-container, .ad-banner, .popup-ad, [id^="div-gpt-ad"],
                .v-ad-band, .ad-inline, .w-upgrade-strip {
                    display: none !important; opacity: 0 !important; pointer-events: none !important;
                }
            `;
            document.head.appendChild(style);
        }
    } else if (existingStyle) {
        existingStyle.remove();
    }

    // 2. Video Player Sandbox Enforcement (Premium / Crown ONLY; never touches banner ad iframes)
    document.querySelectorAll("iframe").forEach((iframe) => {
        applySandboxToIframe(iframe, currentState.enforceSandbox);
    });

    if (sandboxObserver) {
        sandboxObserver.disconnect();
        sandboxObserver = null;
    }

    if (document.body) {
        sandboxObserver = new MutationObserver(() => {
            document.querySelectorAll("iframe").forEach((iframe) => {
                applySandboxToIframe(iframe, currentState.enforceSandbox);
            });
        });
        sandboxObserver.observe(document.body, { childList: true, subtree: true });
    }

    // 3. Update Header VIP CTA
    updateVIPButton(currentState.tier);

    // 4. Broadcast live tier state to SPA pages (vybewatch.html, etc.)
    window.dispatchEvent(new CustomEvent("vybe:tier", { detail: currentState }));
    return currentState;
}

function extractTierFromUserDoc(data) {
    if (!data) return "Basic";
    const now = Date.now();

    if (data.isPremium === true) {
        const exp = typeof data.premiumExpiry === "number"
            ? data.premiumExpiry
            : (data.premiumExpiry?.toMillis ? data.premiumExpiry.toMillis() : 0);
        if (!exp || exp > now) {
            return data.premiumPlan || data.plan || "Premium VIP";
        }
    }

    if (data.subscription && (data.subscription.active || data.subscription.status === "active")) {
        const exp = typeof data.subscription.expiry === "number"
            ? data.subscription.expiry
            : (data.subscription.expiry?.toMillis ? data.subscription.expiry.toMillis() : 0);
        if (!exp || exp > now) {
            return data.subscription.plan || "Premium VIP";
        }
    }

    return "Basic";
}

function syncCache(tier) {
    if (isTestAdsMode()) return;
    if (tier === "Basic") {
        localStorage.setItem("dramakan_vip_tier", "Basic");
        localStorage.removeItem("dramakan_user_plan");
    } else {
        localStorage.setItem("dramakan_vip_tier", tier);
        localStorage.setItem("dramakan_user_plan", tier);
    }
}

// Initial apply once DOM body is ready
if (document.body) {
    applyPremiumFeatures(currentState.tier);
} else {
    document.addEventListener("DOMContentLoaded", () => applyPremiumFeatures(currentState.tier), { once: true });
}

// Live Firebase Verification (Clears Stale Cache Automatically)
onAuthStateChanged(auth, async (user) => {
    unsubUserDoc?.();
    unsubUserDoc = null;

    if (!user) {
        syncCache("Basic");
        applyPremiumFeatures("Basic");
        if (!resolvedOnce) { resolvedOnce = true; resolveReady(currentState); }
        return;
    }

    // Check subscription.js helper in parallel if present
    let subPlanFallback = null;
    try {
        const sub = await import("./subscription.js");
        const st = await sub.getSubscriptionStatus(db, user.uid);
        if (st?.isPremium || st?.active || /Plus|Elite|Premium|Crown|VIP/i.test(st?.plan || "")) {
            subPlanFallback = st.plan || "Premium VIP";
        }
    } catch {}

    unsubUserDoc = onSnapshot(doc(db, "users", user.uid), (snap) => {
        const docTier = snap.exists() ? extractTierFromUserDoc(snap.data()) : "Basic";
        const finalTier = docTier !== "Basic" ? docTier : (subPlanFallback || "Basic");
        syncCache(finalTier);
        applyPremiumFeatures(finalTier);
        if (!resolvedOnce) { resolvedOnce = true; resolveReady(currentState); }
    }, () => {
        const fallback = subPlanFallback || "Basic";
        syncCache(fallback);
        applyPremiumFeatures(fallback);
        if (!resolvedOnce) { resolvedOnce = true; resolveReady(currentState); }
    });
});

// Safety resolve timeout so watch page never hangs on slow networks
setTimeout(() => {
    if (!resolvedOnce) {
        resolvedOnce = true;
        resolveReady(currentState);
    }
}, 3200);

export const VybePremium = {
    getState: () => computeState(currentState.tier),
    applyToPlayer: (iframe) => applySandboxToIframe(iframe, currentState.enforceSandbox),
    reapply: () => applyPremiumFeatures(currentState.tier),
    ready
};

window.VybePremium = VybePremium;