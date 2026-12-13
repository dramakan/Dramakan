// popup.js
"use strict";

(function initVybePopups() {
    if (window.__VYBE_POPUPS_INIT__) return;
    window.__VYBE_POPUPS_INIT__ = true;

    const NEW_ORIGIN = "https://itsvybe.site";
    const LEGACY_HOST = "dramakan.site";
    const FEEDBACK_COOLDOWN_DAYS = 7;
    const FEEDBACK_SUBMIT_COOLDOWN_DAYS = 30;
    const FEEDBACK_DELAY_MS = 45000;

    const VYBE_MARK_SVG = (uid) => `
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="vybePopGold-${uid}" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#FCE4A0"/>
                    <stop offset="55%" stop-color="#EFAF37"/>
                    <stop offset="100%" stop-color="#D47A14"/>
                </linearGradient>
            </defs>
            <path d="M5.5 6.5L14.2 26.5H17.8L26.5 6.5H22.1L16 21.1L9.9 6.5H5.5Z" fill="url(#vybePopGold-${uid})"/>
            <path d="M13.5 6.5L16 12.6L18.5 6.5H13.5Z" fill="#FAF6EB" fill-opacity="0.92"/>
        </svg>`;

    const STAR_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.86 5.79 6.39.93-4.62 4.5 1.09 6.36L12 16.98l-5.72 3 1.09-6.36-4.62-4.5 6.39-.93L12 2.4z"/></svg>`;
    const ARROW_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10h11m0 0-4.2-4.2M15.5 10l-4.2 4.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const COPY_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v6A1.5 1.5 0 0 0 5.5 13H7" stroke="currentColor" stroke-width="1.7"/></svg>`;
    const CLOSE_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.5 5.5l9 9m0-9l-9 9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;

    const STYLES = `
        /* --- SHARED VYBE POPUP TOKENS --- */
        .vp-mig-backdrop,
        .vp-fb-toast {
            --vp-bg: rgba(15, 15, 19, 0.9);
            --vp-surface: rgba(255, 255, 255, 0.045);
            --vp-border: rgba(255, 255, 255, 0.09);
            --vp-border-hi: rgba(242, 185, 75, 0.34);
            --vp-gold: #F2B94B;
            --vp-grad: linear-gradient(135deg, #FCE4A0 0%, #F2B94B 48%, #E87D2F 100%);
            --vp-text: #F4F2EE;
            --vp-muted: #9E9A93;
            --vp-ink: #08080A;
            --vp-ease: cubic-bezier(0.22, 1, 0.36, 1);
            --vp-spring: cubic-bezier(0.34, 1.4, 0.64, 1);
            box-sizing: border-box;
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
            color: var(--vp-text);
            -webkit-font-smoothing: antialiased;
        }
        .vp-mig-backdrop *,
        .vp-fb-toast * {
            box-sizing: border-box;
        }

        /* =========================================================
           1. DRAMAKAN.SITE -> ITSVYBE.SITE MIGRATION MODAL
           ========================================================= */
        .vp-mig-backdrop {
            position: fixed;
            inset: 0;
            z-index: 2147483000;
            background: rgba(5, 5, 8, 0.78);
            backdrop-filter: blur(20px) saturate(140%);
            -webkit-backdrop-filter: blur(20px) saturate(140%);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.32s var(--vp-ease);
        }
        .vp-mig-backdrop.open {
            opacity: 1;
            pointer-events: auto;
        }

        .vp-mig-card {
            position: relative;
            width: min(440px, 100%);
            border-radius: 28px;
            padding: 28px 24px 22px;
            background:
                radial-gradient(120% 80% at 50% -10%, rgba(242, 185, 75, 0.16) 0%, rgba(232, 125, 47, 0.04) 45%, transparent 72%),
                linear-gradient(165deg, rgba(22, 22, 28, 0.96) 0%, rgba(11, 11, 15, 0.98) 100%);
            border: 1px solid var(--vp-border-hi);
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.12),
                0 32px 80px rgba(0, 0, 0, 0.85),
                0 0 60px -24px rgba(242, 185, 75, 0.25);
            text-align: center;
            transform: translate3d(0, 18px, 0) scale(0.96);
            transition: transform 0.42s var(--vp-spring);
            overflow: hidden;
        }
        .vp-mig-backdrop.open .vp-mig-card {
            transform: translate3d(0, 0, 0) scale(1);
        }

        .vp-mig-close {
            position: absolute;
            top: 14px;
            right: 14px;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            border: 1px solid var(--vp-border);
            background: rgba(255, 255, 255, 0.06);
            color: var(--vp-muted);
            display: grid;
            place-items: center;
            cursor: pointer;
            padding: 0;
            transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
        }
        .vp-mig-close svg { width: 15px; height: 15px; }
        .vp-mig-close:hover { background: rgba(255, 255, 255, 0.13); color: var(--vp-text); }
        .vp-mig-close:active { transform: scale(0.9); }

        .vp-mig-emblem {
            width: 58px;
            height: 58px;
            margin: 0 auto 14px;
            border-radius: 18px;
            background: rgba(242, 185, 75, 0.1);
            border: 1px solid rgba(242, 185, 75, 0.3);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 12px 30px -10px rgba(242, 185, 75, 0.4);
            display: grid;
            place-items: center;
        }
        .vp-mig-emblem svg { width: 32px; height: 32px; }

        .vp-mig-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 11px;
            border-radius: 999px;
            background: rgba(242, 185, 75, 0.12);
            border: 1px solid rgba(242, 185, 75, 0.28);
            color: var(--vp-gold);
            font-size: 0.68rem;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            margin-bottom: 10px;
        }
        .vp-mig-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #34D399;
            box-shadow: 0 0 8px rgba(52, 211, 153, 0.8);
        }

        .vp-mig-title {
            margin: 0 0 8px;
            font-family: 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif;
            font-size: clamp(1.38rem, 4vw, 1.65rem);
            font-weight: 800;
            letter-spacing: -0.03em;
            line-height: 1.15;
            color: var(--vp-text);
        }
        .vp-mig-title span {
            background: var(--vp-grad);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
        }

        .vp-mig-desc {
            margin: 0 0 18px;
            font-size: 0.87rem;
            line-height: 1.56;
            color: rgba(244, 242, 238, 0.78);
        }

        .vp-mig-route {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 9px 10px 9px 14px;
            border-radius: 16px;
            background: rgba(8, 8, 10, 0.65);
            border: 1px solid var(--vp-border);
            margin-bottom: 18px;
        }
        .vp-mig-domains {
            display: flex;
            align-items: center;
            gap: 8px;
            min-width: 0;
            font-size: 0.8rem;
            font-weight: 700;
            overflow: hidden;
        }
        .vp-mig-old {
            color: var(--vp-muted);
            text-decoration: line-through;
            opacity: 0.72;
            white-space: nowrap;
        }
        .vp-mig-arrow {
            width: 15px;
            height: 15px;
            color: var(--vp-gold);
            flex-shrink: 0;
        }
        .vp-mig-new {
            color: var(--vp-gold);
            font-weight: 800;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .vp-mig-copy {
            flex-shrink: 0;
            height: 30px;
            padding: 0 10px;
            border-radius: 10px;
            border: 1px solid var(--vp-border);
            background: rgba(255, 255, 255, 0.06);
            color: var(--vp-text);
            font-family: inherit;
            font-size: 0.72rem;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            cursor: pointer;
            transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
        }
        .vp-mig-copy svg { width: 13px; height: 13px; }
        .vp-mig-copy:hover { border-color: var(--vp-border-hi); color: var(--vp-gold); background: rgba(242, 185, 75, 0.1); }
        .vp-mig-copy.copied { border-color: rgba(52, 211, 153, 0.45); color: #34D399; background: rgba(52, 211, 153, 0.12); }

        .vp-mig-cta {
            width: 100%;
            height: 46px;
            border-radius: 999px;
            border: none;
            background: var(--vp-grad);
            color: var(--vp-ink);
            font-family: inherit;
            font-size: 0.92rem;
            font-weight: 800;
            letter-spacing: -0.01em;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            cursor: pointer;
            box-shadow: 0 14px 32px -10px rgba(242, 185, 75, 0.55);
            transition: transform 0.22s var(--vp-spring), box-shadow 0.22s ease;
        }
        .vp-mig-cta svg { width: 16px; height: 16px; }
        .vp-mig-cta:hover { transform: translateY(-1.5px); box-shadow: 0 18px 36px -8px rgba(242, 185, 75, 0.68); color: var(--vp-ink); }
        .vp-mig-cta:active { transform: scale(0.97); }

        .vp-mig-dismiss {
            margin-top: 12px;
            background: none;
            border: none;
            color: var(--vp-muted);
            font-family: inherit;
            font-size: 0.77rem;
            font-weight: 600;
            padding: 6px 10px;
            cursor: pointer;
            transition: color 0.18s ease;
        }
        .vp-mig-dismiss:hover { color: var(--vp-text); }

        /* =========================================================
           2. REDESIGNED "RATE VYBE" LIQUID-GLASS FEEDBACK TOAST
           ========================================================= */
        .vp-fb-toast {
            position: fixed;
            right: 22px;
            bottom: 24px;
            z-index: 99970;
            width: 344px;
            border-radius: 24px;
            padding: 18px 18px 16px;
            background:
                radial-gradient(120% 90% at 10% 0%, rgba(242, 185, 75, 0.14) 0%, transparent 62%),
                linear-gradient(160deg, rgba(20, 20, 26, 0.92) 0%, rgba(11, 11, 15, 0.94) 100%);
            backdrop-filter: blur(26px) saturate(160%);
            -webkit-backdrop-filter: blur(26px) saturate(160%);
            border: 1px solid var(--vp-border-hi);
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.12),
                0 24px 60px -12px rgba(0, 0, 0, 0.85),
                0 0 40px -20px rgba(242, 185, 75, 0.25);
            display: flex;
            flex-direction: column;
            gap: 12px;
            opacity: 0;
            pointer-events: none;
            transform: translate3d(0, 28px, 0) scale(0.96);
            transition:
                transform 0.48s var(--vp-spring),
                opacity 0.32s var(--vp-ease),
                bottom 0.3s var(--vp-ease);
        }
        .vp-fb-toast.show {
            opacity: 1;
            pointer-events: auto;
            transform: translate3d(0, 0, 0) scale(1);
        }
        body.vybe-mini-active .vp-fb-toast {
            bottom: 304px;
        }
        body.w-land-fs .vp-fb-toast {
            display: none !important;
        }

        .vp-fb-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }
        .vp-fb-brand {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
        }
        .vp-fb-logo {
            width: 34px;
            height: 34px;
            border-radius: 11px;
            background: rgba(242, 185, 75, 0.12);
            border: 1px solid rgba(242, 185, 75, 0.28);
            display: grid;
            place-items: center;
            flex-shrink: 0;
        }
        .vp-fb-logo svg { width: 19px; height: 19px; }

        .vp-fb-titles { min-width: 0; }
        .vp-fb-titles h4 {
            margin: 0;
            font-family: 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif;
            font-size: 1rem;
            font-weight: 800;
            letter-spacing: -0.02em;
            color: var(--vp-text);
            line-height: 1.15;
        }
        .vp-fb-titles span {
            display: block;
            font-size: 0.72rem;
            font-weight: 600;
            color: var(--vp-gold);
            margin-top: 1px;
        }

        .vp-fb-close {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            border: 1px solid var(--vp-border);
            background: rgba(255, 255, 255, 0.05);
            color: var(--vp-muted);
            display: grid;
            place-items: center;
            cursor: pointer;
            padding: 0;
            flex-shrink: 0;
            transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
        }
        .vp-fb-close svg { width: 13px; height: 13px; }
        .vp-fb-close:hover { background: rgba(255, 255, 255, 0.12); color: var(--vp-text); }
        .vp-fb-close:active { transform: scale(0.9); }

        .vp-fb-copy {
            margin: 0;
            font-size: 0.82rem;
            line-height: 1.5;
            color: rgba(244, 242, 238, 0.78);
        }

        /* Interactive 5-Star Pill Bar */
        .vp-fb-stars {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 6px;
            padding: 6px;
            border-radius: 15px;
            background: rgba(8, 8, 10, 0.58);
            border: 1px solid var(--vp-border);
        }
        .vp-fb-star {
            height: 36px;
            border-radius: 10px;
            border: none;
            background: transparent;
            color: rgba(244, 242, 238, 0.24);
            display: grid;
            place-items: center;
            cursor: pointer;
            padding: 0;
            transition: transform 0.2s var(--vp-spring), color 0.16s ease, background 0.16s ease;
        }
        .vp-fb-star svg {
            width: 20px;
            height: 20px;
            fill: currentColor;
        }
        .vp-fb-star.lit {
            color: var(--vp-gold);
            background: rgba(242, 185, 75, 0.1);
        }
        .vp-fb-star:hover,
        .vp-fb-star.picked {
            transform: scale(1.1);
        }
        .vp-fb-star:active {
            transform: scale(0.92);
        }

        .vp-fb-actions {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .vp-fb-cta {
            flex: 1;
            height: 40px;
            border-radius: 999px;
            border: none;
            background: var(--vp-grad);
            color: var(--vp-ink);
            font-family: inherit;
            font-size: 0.84rem;
            font-weight: 800;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            cursor: pointer;
            box-shadow: 0 10px 24px -8px rgba(242, 185, 75, 0.48);
            transition: transform 0.2s var(--vp-spring), box-shadow 0.2s ease;
        }
        .vp-fb-cta svg { width: 15px; height: 15px; }
        .vp-fb-cta:hover { transform: translateY(-1px); box-shadow: 0 14px 28px -8px rgba(242, 185, 75, 0.62); color: var(--vp-ink); }
        .vp-fb-cta:active { transform: scale(0.97); }

        .vp-fb-later {
            height: 40px;
            padding: 0 14px;
            border-radius: 999px;
            border: 1px solid var(--vp-border);
            background: var(--vp-surface);
            color: var(--vp-muted);
            font-family: inherit;
            font-size: 0.78rem;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.18s ease, color 0.18s ease;
        }
        .vp-fb-later:hover { background: rgba(255, 255, 255, 0.09); color: var(--vp-text); }

        /* --- MOBILE RESPONSIVE SHEET & TOAST --- */
        @media (max-width: 960px) {
            .vp-mig-backdrop {
                align-items: flex-end;
                padding: 0;
            }
            .vp-mig-card {
                width: 100%;
                border-radius: 28px 28px 0 0;
                border-inline: none;
                border-bottom: none;
                padding: 26px 20px calc(22px + env(safe-area-inset-bottom, 0px));
                transform: translate3d(0, 100%, 0);
            }
            .vp-mig-backdrop.open .vp-mig-card {
                transform: translate3d(0, 0, 0);
            }

            .vp-fb-toast {
                left: 14px;
                right: 14px;
                width: auto;
                bottom: calc(var(--dock-h, 72px) + env(safe-area-inset-bottom, 0px) + 14px);
                border-radius: 22px;
                padding: 16px;
            }
            body.vybe-mini-active .vp-fb-toast {
                bottom: calc(var(--dock-h, 72px) + env(safe-area-inset-bottom, 0px) + 94px);
            }
        }
    `;

    function injectStyles() {
        if (document.getElementById("vybe-popup-styles")) return;
        const style = document.createElement("style");
        style.id = "vybe-popup-styles";
        style.textContent = STYLES;
        document.head.appendChild(style);
    }

    function isLegacyDramakanDomain() {
        const host = window.location.hostname.toLowerCase();
        const preview = new URLSearchParams(window.location.search).get("preview_shift") === "1";
        return preview || host === LEGACY_HOST || host.endsWith(`.${LEGACY_HOST}`);
    }

    function isOnFeedbackPage() {
        const path = window.location.pathname.toLowerCase();
        return path.endsWith("feedback.html") || path.endsWith("/feedback");
    }

    function getTargetVybeUrl() {
        const path = window.location.pathname || "/";
        const cleanParams = new URLSearchParams(window.location.search);
        cleanParams.delete("preview_shift");
        const q = cleanParams.toString();
        return `${NEW_ORIGIN}${path}${q ? `?${q}` : ""}${window.location.hash || ""}`;
    }

    // -------------------------------------------------------------------------
    // 1. DRAMAKAN.SITE -> ITSVYBE.SITE MIGRATION POPUP (LEGACY DOMAIN ONLY)
    // -------------------------------------------------------------------------
    function mountMigrationPopup() {
        if (document.getElementById("vybe-shift-modal")) return;

        const targetUrl = getTargetVybeUrl();
        const backdrop = document.createElement("div");
        backdrop.id = "vybe-shift-modal";
        backdrop.className = "vp-mig-backdrop";
        backdrop.setAttribute("role", "dialog");
        backdrop.setAttribute("aria-modal", "true");
        backdrop.setAttribute("aria-labelledby", "vp-mig-heading");

        backdrop.innerHTML = `
            <div class="vp-mig-card">
                <button type="button" class="vp-mig-close" id="vpMigClose" aria-label="Close announcement">
                    ${CLOSE_SVG}
                </button>
                <div class="vp-mig-emblem">${VYBE_MARK_SVG("mig")}</div>
                <div class="vp-mig-badge"><span class="vp-mig-dot"></span>Official New Home</div>
                <h2 class="vp-mig-title" id="vp-mig-heading">DramaKan is now <span>VYBE</span></h2>
                <p class="vp-mig-desc">
                    We've officially shifted to <strong>itsvybe.site</strong> for faster HD streaming, a cleaner liquid-glass interface, and seamless playback. Update your bookmark and continue right where you left off.
                </p>
                <div class="vp-mig-route">
                    <div class="vp-mig-domains">
                        <span class="vp-mig-old">dramakan.site</span>
                        <span class="vp-mig-arrow">${ARROW_SVG}</span>
                        <span class="vp-mig-new">itsvybe.site</span>
                    </div>
                    <button type="button" class="vp-mig-copy" id="vpMigCopy">
                        ${COPY_SVG}<span>Copy</span>
                    </button>
                </div>
                <a class="vp-mig-cta" id="vpMigGo" href="${targetUrl}" data-no-spa="true">
                    <span>Switch to itsvybe.site</span>
                    ${ARROW_SVG}
                </a>
                <button type="button" class="vp-mig-dismiss" id="vpMigStay">Stay on old domain for now</button>
            </div>
        `;

        document.body.appendChild(backdrop);

        const closeModal = () => {
            backdrop.classList.remove("open");
            document.removeEventListener("keydown", onKey);
            setTimeout(() => backdrop.remove(), 340);
        };

        const onKey = (e) => {
            if (e.key === "Escape") closeModal();
        };
        document.addEventListener("keydown", onKey);

        backdrop.querySelector("#vpMigClose").addEventListener("click", closeModal);
        backdrop.querySelector("#vpMigStay").addEventListener("click", closeModal);
        backdrop.addEventListener("click", (e) => {
            if (e.target === backdrop) closeModal();
        });

        const copyBtn = backdrop.querySelector("#vpMigCopy");
        copyBtn.addEventListener("click", async () => {
            const label = copyBtn.querySelector("span");
            try {
                await navigator.clipboard.writeText(NEW_ORIGIN);
                copyBtn.classList.add("copied");
                label.textContent = "Copied!";
                setTimeout(() => {
                    copyBtn.classList.remove("copied");
                    label.textContent = "Copy";
                }, 1800);
            } catch {
                label.textContent = "itsvybe.site";
            }
        });

        requestAnimationFrame(() => {
            setTimeout(() => backdrop.classList.add("open"), 220);
        });
    }

    // -------------------------------------------------------------------------
    // 2. REDESIGNED "RATE VYBE" FEEDBACK POPUP
    // -------------------------------------------------------------------------
    function shouldShowFeedback() {
        if (isOnFeedbackPage()) return false;
        const dismissed = localStorage.getItem("vybe_feedback_dismissed");
        const timeStr = localStorage.getItem("vybe_feedback_time");
        const cooldown = Number(localStorage.getItem("vybe_feedback_cooldown_days")) || FEEDBACK_COOLDOWN_DAYS;

        if (dismissed === "true" && timeStr) {
            const elapsedDays = (Date.now() - Number(timeStr)) / (1000 * 60 * 60 * 24);
            if (Number.isFinite(elapsedDays) && elapsedDays < cooldown) return false;
        }
        return true;
    }

    function recordFeedbackDismissal(days = FEEDBACK_COOLDOWN_DAYS) {
        try {
            localStorage.setItem("vybe_feedback_dismissed", "true");
            localStorage.setItem("vybe_feedback_time", String(Date.now()));
            localStorage.setItem("vybe_feedback_cooldown_days", String(days));
        } catch {}
    }

    function mountFeedbackToast() {
        if (!shouldShowFeedback() || document.getElementById("vybe-feedback-toast")) return;

        const RATING_COPY = {
            0: "Tap a star to rate your streaming experience.",
            1: "Rough experience? Tell us what went wrong.",
            2: "Not quite right? Let us know what to fix.",
            3: "Good so far — how can we make VYBE better?",
            4: "Glad you're enjoying VYBE! Share a quick note.",
            5: "Love to hear it! Drop a quick review for VYBE."
        };

        let selectedRating = 0;

        const toast = document.createElement("aside");
        toast.id = "vybe-feedback-toast";
        toast.className = "vp-fb-toast";
        toast.setAttribute("role", "dialog");
        toast.setAttribute("aria-label", "Rate VYBE");
        toast.innerHTML = `
            <div class="vp-fb-head">
                <div class="vp-fb-brand">
                    <div class="vp-fb-logo">${VYBE_MARK_SVG("fb")}</div>
                    <div class="vp-fb-titles">
                        <h4>Rate VYBE</h4>
                        <span id="vpFbStatus">Quick 10-second feedback</span>
                    </div>
                </div>
                <button type="button" class="vp-fb-close" id="vpFbClose" aria-label="Dismiss feedback popup">
                    ${CLOSE_SVG}
                </button>
            </div>
            <p class="vp-fb-copy" id="vpFbCopy">${RATING_COPY[0]}</p>
            <div class="vp-fb-stars" id="vpFbStars" role="radiogroup" aria-label="Star rating">
                ${[1, 2, 3, 4, 5].map((n) => `
                    <button type="button" class="vp-fb-star" data-star="${n}" role="radio" aria-checked="false" aria-label="Rate ${n} out of 5">
                        ${STAR_SVG}
                    </button>
                `).join("")}
            </div>
            <div class="vp-fb-actions">
                <a href="feedback.html" class="vp-fb-cta" id="vpFbCta">
                    <span id="vpFbCtaText">Share Feedback</span>
                    ${ARROW_SVG}
                </a>
                <button type="button" class="vp-fb-later" id="vpFbLater">Later</button>
            </div>
        `;
        document.body.appendChild(toast);

        const starsBox = toast.querySelector("#vpFbStars");
        const starBtns = [...starsBox.querySelectorAll(".vp-fb-star")];
        const copyEl = toast.querySelector("#vpFbCopy");
        const statusEl = toast.querySelector("#vpFbStatus");
        const ctaEl = toast.querySelector("#vpFbCta");
        const ctaText = toast.querySelector("#vpFbCtaText");

        const paintStars = (count) => {
            starBtns.forEach((btn) => {
                const val = Number(btn.dataset.star);
                btn.classList.toggle("lit", val <= count);
                btn.classList.toggle("picked", val === selectedRating);
                btn.setAttribute("aria-checked", String(val === selectedRating));
            });
        };

        starsBox.addEventListener("pointerover", (e) => {
            const btn = e.target.closest(".vp-fb-star");
            if (btn) paintStars(Number(btn.dataset.star));
        });

        starsBox.addEventListener("pointerleave", () => {
            paintStars(selectedRating);
        });

        starsBox.addEventListener("click", (e) => {
            const btn = e.target.closest(".vp-fb-star");
            if (!btn) return;
            selectedRating = Number(btn.dataset.star);
            paintStars(selectedRating);
            copyEl.textContent = RATING_COPY[selectedRating];
            statusEl.textContent = `Rated ${selectedRating} / 5`;
            ctaText.textContent = `Send ${selectedRating}★ Feedback`;
            ctaEl.href = `feedback.html?rating=${selectedRating}`;
        });

        const dismissToast = (days = FEEDBACK_COOLDOWN_DAYS) => {
            toast.classList.remove("show");
            recordFeedbackDismissal(days);
            setTimeout(() => toast.remove(), 420);
        };

        toast.querySelector("#vpFbClose").addEventListener("click", () => dismissToast(FEEDBACK_COOLDOWN_DAYS));
        toast.querySelector("#vpFbLater").addEventListener("click", () => dismissToast(FEEDBACK_COOLDOWN_DAYS));

        ctaEl.addEventListener("click", (e) => {
            const dest = selectedRating ? `feedback.html?rating=${selectedRating}` : "feedback.html";
            recordFeedbackDismissal(FEEDBACK_SUBMIT_COOLDOWN_DAYS);
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 300);

            if (window.Vybe?.navigate) {
                e.preventDefault();
                window.Vybe.navigate(dest, true);
            }
        });

        const tryReveal = () => {
            if (!toast.isConnected) return;
            if (isOnFeedbackPage()) {
                toast.remove();
                return;
            }
            if (document.body.classList.contains("w-land-fs") || document.getElementById("vybe-shift-modal")?.classList.contains("open")) {
                setTimeout(tryReveal, 15000);
                return;
            }
            toast.classList.add("show");
        };

        setTimeout(tryReveal, FEEDBACK_DELAY_MS);
    }

    function bootPopups() {
        injectStyles();

        if (isLegacyDramakanDomain()) {
            mountMigrationPopup();
            return;
        }

        mountFeedbackToast();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootPopups, { once: true });
    } else {
        bootPopups();
    }
})();