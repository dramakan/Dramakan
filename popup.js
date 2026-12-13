// feedback-popup.js
"use strict";

(function initVybePopups() {
    if (window.__VYBE_POPUPS_INIT__) return;
    window.__VYBE_POPUPS_INIT__ = true;

    const NEW_ORIGIN = "https://itsvybe.site";
    const LEGACY_HOST = "dramakan.site";
    const SHUTDOWN_TS = new Date("2026-12-16T00:00:00+05:30").getTime();
    const COOLDOWN_DISMISS_DAYS = 7;
    const COOLDOWN_SUBMIT_DAYS = 30;
    const FEEDBACK_DELAY_MS = 45000;

    const MARK_SVG = (uid) => `
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="vlg-${uid}" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="#FFF0BF"/>
                    <stop offset="52%" stop-color="#F2B94B"/>
                    <stop offset="100%" stop-color="#E07622"/>
                </linearGradient>
            </defs>
            <path d="M5.5 6.5L14.2 26.5H17.8L26.5 6.5H22.1L16 21.1L9.9 6.5H5.5Z" fill="url(#vlg-${uid})"/>
            <path d="M13.5 6.5L16 12.6L18.5 6.5H13.5Z" fill="#FFFDF7" fill-opacity="0.94"/>
        </svg>`;

    const STAR_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.86 5.79 6.39.93-4.62 4.5 1.09 6.36L12 16.98l-5.72 3 1.09-6.36-4.62-4.5 6.39-.93L12 2.4z"/></svg>`;
    const ARROW_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10h11m0 0-4.2-4.2M15.5 10l-4.2 4.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const COPY_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="7" width="9" height="9" rx="2.2" stroke="currentColor" stroke-width="1.7"/><path d="M13 7V5.6A1.6 1.6 0 0 0 11.4 4H5.6A1.6 1.6 0 0 0 4 5.6v5.8A1.6 1.6 0 0 0 5.6 13H7" stroke="currentColor" stroke-width="1.7"/></svg>`;
    const CHECK_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const CLOSE_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M5.5 5.5l9 9m0-9l-9 9" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`;

    const STYLES = `
        .vlg-backdrop,
        .vlg-toast {
            --lg-gold: #F2B94B;
            --lg-amber: #E87D2F;
            --lg-grad: linear-gradient(135deg, #FFF0BE 0%, #F2B94B 48%, #E67B28 100%);
            --lg-text: #F7F5F0;
            --lg-muted: rgba(244, 240, 234, 0.62);
            --lg-ink: #09090B;
            --lg-ease: cubic-bezier(0.22, 1, 0.36, 1);
            --lg-spring: cubic-bezier(0.28, 1.32, 0.56, 1);
            box-sizing: border-box;
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
            color: var(--lg-text);
            -webkit-font-smoothing: antialiased;
        }
        .vlg-backdrop *,
        .vlg-toast * {
            box-sizing: border-box;
        }

        /* =========================================================
           1. DRAMAKAN CLOSING DEC 16 -> ITSVYBE.SITE LIQUID GLASS
           ========================================================= */
        .vlg-backdrop {
            position: fixed;
            inset: 0;
            z-index: 2147483000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: radial-gradient(circle at 50% 42%, rgba(28, 22, 12, 0.52) 0%, rgba(5, 5, 8, 0.84) 72%);
            backdrop-filter: blur(22px) saturate(165%);
            -webkit-backdrop-filter: blur(22px) saturate(165%);
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.34s var(--lg-ease);
        }
        .vlg-backdrop.open {
            opacity: 1;
            pointer-events: auto;
        }

        .vlg-card {
            --mx: 50%;
            --my: 18%;
            position: relative;
            width: min(392px, 100%);
            padding: 26px 22px 20px;
            border-radius: 32px;
            background: linear-gradient(165deg, rgba(28, 26, 32, 0.62) 0%, rgba(12, 12, 16, 0.78) 100%);
            backdrop-filter: blur(44px) saturate(220%) brightness(1.06);
            -webkit-backdrop-filter: blur(44px) saturate(220%) brightness(1.06);
            border: 1px solid rgba(255, 255, 255, 0.14);
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.28),
                inset 0 -1px 0 rgba(242, 185, 75, 0.14),
                0 34px 90px -18px rgba(0, 0, 0, 0.9),
                0 12px 36px -14px rgba(242, 185, 75, 0.22);
            text-align: center;
            overflow: hidden;
            isolation: isolate;
            transform: translate3d(0, 22px, 0) scale(0.95);
            transition: transform 0.48s var(--lg-spring);
        }
        .vlg-backdrop.open .vlg-card {
            transform: translate3d(0, 0, 0) scale(1);
        }

        /* Specular Cursor-Tracking Glass Glint */
        .vlg-card::before {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            background: radial-gradient(280px circle at var(--mx) var(--my), rgba(255, 240, 200, 0.14), transparent 64%);
            pointer-events: none;
            z-index: 0;
        }

        /* Subtle Top Prismatic Glass Rim */
        .vlg-card::after {
            content: "";
            position: absolute;
            top: 0;
            left: 14%;
            right: 14%;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(255, 245, 214, 0.72), transparent);
            pointer-events: none;
            z-index: 2;
        }

        /* Ambient Liquid Refraction Orbs */
        .vlg-orb {
            position: absolute;
            border-radius: 50%;
            filter: blur(46px);
            pointer-events: none;
            z-index: -1;
            opacity: 0.42;
            will-change: transform;
        }
        .vlg-orb-a {
            width: 190px;
            height: 190px;
            top: -86px;
            left: -40px;
            background: radial-gradient(circle, #F5C35C 0%, transparent 70%);
            animation: vlgDriftA 9s ease-in-out infinite alternate;
        }
        .vlg-orb-b {
            width: 170px;
            height: 170px;
            bottom: -78px;
            right: -36px;
            background: radial-gradient(circle, #E87D2F 0%, transparent 72%);
            animation: vlgDriftB 11s ease-in-out infinite alternate;
        }
        @keyframes vlgDriftA {
            from { transform: translate3d(0, 0, 0) scale(1); }
            to { transform: translate3d(28px, 18px, 0) scale(1.12); }
        }
        @keyframes vlgDriftB {
            from { transform: translate3d(0, 0, 0) scale(1); }
            to { transform: translate3d(-24px, -16px, 0) scale(1.1); }
        }

        .vlg-content {
            position: relative;
            z-index: 1;
        }

        .vlg-close {
            position: absolute;
            top: 14px;
            right: 14px;
            z-index: 3;
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 1px solid rgba(255, 255, 255, 0.14);
            background: rgba(255, 255, 255, 0.07);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            color: var(--lg-muted);
            display: grid;
            place-items: center;
            padding: 0;
            cursor: pointer;
            transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
        }
        .vlg-close svg { width: 14px; height: 14px; }
        .vlg-close:hover { background: rgba(255, 255, 255, 0.16); color: #fff; }
        .vlg-close:active { transform: scale(0.9); }

        .vlg-emblem {
            width: 56px;
            height: 56px;
            margin: 2px auto 14px;
            border-radius: 18px;
            background: linear-gradient(150deg, rgba(255, 240, 198, 0.18) 0%, rgba(242, 185, 75, 0.06) 100%);
            border: 1px solid rgba(255, 232, 175, 0.3);
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.35),
                0 12px 28px -10px rgba(242, 185, 75, 0.45);
            display: grid;
            place-items: center;
        }
        .vlg-emblem svg { width: 31px; height: 31px; }

        .vlg-pill {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 5px 12px;
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.065);
            border: 1px solid rgba(242, 185, 75, 0.28);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
            font-size: 0.69rem;
            font-weight: 800;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: #FCE29F;
            margin-bottom: 12px;
        }
        .vlg-pill-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #FB7185;
            box-shadow: 0 0 10px rgba(251, 113, 133, 0.9);
            animation: vlgPulse 1.6s ease-in-out infinite;
        }
        @keyframes vlgPulse {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.38); opacity: 0.6; }
        }

        .vlg-title {
            margin: 0 0 8px;
            font-family: 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif;
            font-size: clamp(1.48rem, 4.4vw, 1.72rem);
            font-weight: 800;
            letter-spacing: -0.035em;
            line-height: 1.08;
        }
        .vlg-title span {
            background: var(--lg-grad);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
        }

        .vlg-sub {
            margin: 0 0 18px;
            font-size: 0.86rem;
            line-height: 1.5;
            color: rgba(247, 245, 240, 0.78);
        }
        .vlg-sub strong {
            color: #FFF4D6;
            font-weight: 700;
        }

        /* Domain Switch Capsule */
        .vlg-domain-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 7px 7px 7px 14px;
            border-radius: 999px;
            background: rgba(8, 8, 12, 0.52);
            border: 1px solid rgba(255, 255, 255, 0.11);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
            margin-bottom: 16px;
        }
        .vlg-domain-flow {
            display: flex;
            align-items: center;
            gap: 7px;
            min-width: 0;
            font-size: 0.79rem;
            font-weight: 700;
        }
        .vlg-old {
            color: var(--lg-muted);
            text-decoration: line-through;
            opacity: 0.68;
            white-space: nowrap;
        }
        .vlg-arr {
            width: 14px;
            height: 14px;
            color: var(--lg-gold);
            flex-shrink: 0;
        }
        .vlg-new {
            color: #FCE29F;
            font-weight: 800;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .vlg-copy {
            height: 30px;
            padding: 0 11px;
            border-radius: 999px;
            border: 1px solid rgba(255, 255, 255, 0.12);
            background: rgba(255, 255, 255, 0.08);
            color: var(--lg-text);
            font-family: inherit;
            font-size: 0.71rem;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            cursor: pointer;
            flex-shrink: 0;
            transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
        }
        .vlg-copy svg { width: 13px; height: 13px; }
        .vlg-copy:hover { background: rgba(242, 185, 75, 0.16); border-color: rgba(242, 185, 75, 0.4); color: #FCE29F; }
        .vlg-copy.ok { background: rgba(52, 211, 153, 0.16); border-color: rgba(52, 211, 153, 0.45); color: #6EE7B7; }

        /* Primary Liquid-Gold CTA with Gloss Sweep */
        .vlg-cta {
            position: relative;
            width: 100%;
            height: 46px;
            border-radius: 999px;
            border: none;
            background: var(--lg-grad);
            color: var(--lg-ink);
            font-family: inherit;
            font-size: 0.92rem;
            font-weight: 800;
            letter-spacing: -0.01em;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            overflow: hidden;
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.55),
                0 14px 32px -10px rgba(242, 185, 75, 0.62);
            transition: transform 0.22s var(--lg-spring), box-shadow 0.22s ease;
        }
        .vlg-cta::after {
            content: "";
            position: absolute;
            top: 0;
            left: -80%;
            width: 55%;
            height: 100%;
            background: linear-gradient(105deg, transparent, rgba(255, 255, 255, 0.45), transparent);
            transform: skewX(-18deg);
            transition: left 0.55s var(--lg-ease);
            pointer-events: none;
        }
        .vlg-cta:hover { transform: translateY(-1.5px); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 18px 36px -8px rgba(242, 185, 75, 0.75); color: var(--lg-ink); }
        .vlg-cta:hover::after { left: 130%; }
        .vlg-cta:active { transform: scale(0.97); }
        .vlg-cta svg { width: 16px; height: 16px; }

        .vlg-stay {
            margin-top: 10px;
            background: none;
            border: none;
            color: var(--lg-muted);
            font-family: inherit;
            font-size: 0.75rem;
            font-weight: 600;
            padding: 6px 10px;
            cursor: pointer;
            transition: color 0.18s ease;
        }
        .vlg-stay:hover { color: var(--lg-text); }

        /* =========================================================
           2. COMPACT "VIBING WITH VYBE?" LIQUID GLASS TOAST
           ========================================================= */
        .vlg-toast {
            position: fixed;
            right: 22px;
            bottom: 24px;
            z-index: 99970;
            width: 316px;
            padding: 16px 16px 14px;
            border-radius: 26px;
            background: linear-gradient(160deg, rgba(28, 26, 32, 0.64) 0%, rgba(12, 12, 16, 0.8) 100%);
            backdrop-filter: blur(38px) saturate(210%) brightness(1.05);
            -webkit-backdrop-filter: blur(38px) saturate(210%) brightness(1.05);
            border: 1px solid rgba(255, 255, 255, 0.14);
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.24),
                inset 0 -1px 0 rgba(242, 185, 75, 0.12),
                0 24px 60px -14px rgba(0, 0, 0, 0.86);
            display: flex;
            flex-direction: column;
            gap: 11px;
            overflow: hidden;
            opacity: 0;
            pointer-events: none;
            transform: translate3d(0, 26px, 0) scale(0.95);
            transition:
                transform 0.48s var(--lg-spring),
                opacity 0.32s var(--lg-ease),
                bottom 0.3s var(--lg-ease);
        }
        .vlg-toast::before {
            content: "";
            position: absolute;
            top: 0;
            left: 16%;
            right: 16%;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(255, 242, 204, 0.6), transparent);
            pointer-events: none;
        }
        .vlg-toast.show {
            opacity: 1;
            pointer-events: auto;
            transform: translate3d(0, 0, 0) scale(1);
        }
        body.vybe-mini-active .vlg-toast {
            bottom: 304px;
        }
        body.w-land-fs .vlg-toast {
            display: none !important;
        }

        .vlg-fb-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }
        .vlg-fb-id {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
        }
        .vlg-fb-mark {
            width: 34px;
            height: 34px;
            border-radius: 11px;
            background: linear-gradient(145deg, rgba(255, 238, 190, 0.16), rgba(242, 185, 75, 0.05));
            border: 1px solid rgba(242, 185, 75, 0.3);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
            display: grid;
            place-items: center;
            flex-shrink: 0;
        }
        .vlg-fb-mark svg { width: 19px; height: 19px; }

        .vlg-fb-text h4 {
            margin: 0;
            font-family: 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif;
            font-size: 0.98rem;
            font-weight: 800;
            letter-spacing: -0.02em;
            line-height: 1.15;
        }
        .vlg-fb-text p {
            margin: 2px 0 0;
            font-size: 0.74rem;
            font-weight: 600;
            color: var(--lg-muted);
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .vlg-fb-text p.rated {
            color: #FCE29F;
        }

        .vlg-fb-x {
            width: 26px;
            height: 26px;
            border-radius: 50%;
            border: 1px solid rgba(255, 255, 255, 0.11);
            background: rgba(255, 255, 255, 0.06);
            color: var(--lg-muted);
            display: grid;
            place-items: center;
            padding: 0;
            cursor: pointer;
            flex-shrink: 0;
            transition: background 0.16s ease, color 0.16s ease;
        }
        .vlg-fb-x svg { width: 12px; height: 12px; }
        .vlg-fb-x:hover { background: rgba(255, 255, 255, 0.15); color: #fff; }

        .vlg-stars {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 4px;
            padding: 5px;
            border-radius: 16px;
            background: rgba(8, 8, 12, 0.48);
            border: 1px solid rgba(255, 255, 255, 0.09);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }
        .vlg-star {
            height: 36px;
            border-radius: 11px;
            border: none;
            background: transparent;
            color: rgba(255, 255, 255, 0.22);
            display: grid;
            place-items: center;
            padding: 0;
            cursor: pointer;
            transition: transform 0.2s var(--lg-spring), color 0.15s ease, background 0.15s ease;
        }
        .vlg-star svg { width: 19px; height: 19px; fill: currentColor; }
        .vlg-star.lit { color: var(--lg-gold); background: rgba(242, 185, 75, 0.12); }
        .vlg-star:hover,
        .vlg-star.picked { transform: scale(1.1); }
        .vlg-star:active { transform: scale(0.9); }

        .vlg-fb-foot {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .vlg-fb-cta {
            flex: 1;
            height: 38px;
            border-radius: 999px;
            background: var(--lg-grad);
            color: var(--lg-ink);
            font-size: 0.82rem;
            font-weight: 800;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.48), 0 10px 24px -8px rgba(242, 185, 75, 0.5);
            transition: transform 0.2s var(--lg-spring), box-shadow 0.2s ease;
        }
        .vlg-fb-cta svg { width: 14px; height: 14px; }
        .vlg-fb-cta:hover { transform: translateY(-1px); color: var(--lg-ink); }
        .vlg-fb-cta:active { transform: scale(0.97); }

        .vlg-fb-later {
            height: 38px;
            padding: 0 13px;
            border-radius: 999px;
            border: 1px solid rgba(255, 255, 255, 0.11);
            background: rgba(255, 255, 255, 0.05);
            color: var(--lg-muted);
            font-family: inherit;
            font-size: 0.76rem;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.16s ease, color 0.16s ease;
        }
        .vlg-fb-later:hover { background: rgba(255, 255, 255, 0.11); color: #fff; }

        /* --- MOBILE RESPONSIVE --- */
        @media (max-width: 960px) {
            .vlg-backdrop {
                align-items: flex-end;
                padding: 0;
            }
            .vlg-card {
                width: 100%;
                border-radius: 30px 30px 0 0;
                border-inline: none;
                border-bottom: none;
                padding: 24px 20px calc(22px + env(safe-area-inset-bottom, 0px));
                transform: translate3d(0, 100%, 0);
            }
            .vlg-backdrop.open .vlg-card {
                transform: translate3d(0, 0, 0);
            }

            .vlg-toast {
                left: 14px;
                right: 14px;
                width: auto;
                bottom: calc(var(--dock-h, 72px) + env(safe-area-inset-bottom, 0px) + 14px);
                border-radius: 24px;
            }
            body.vybe-mini-active .vlg-toast {
                bottom: calc(var(--dock-h, 72px) + env(safe-area-inset-bottom, 0px) + 94px);
            }
        }
    `;

    function injectStyles() {
        if (document.getElementById("vybe-liquid-popup-css")) return;
        const style = document.createElement("style");
        style.id = "vybe-liquid-popup-css";
        style.textContent = STYLES;
        document.head.appendChild(style);
    }

    function isLegacyDramakan() {
        const host = window.location.hostname.toLowerCase();
        const preview = new URLSearchParams(window.location.search).get("preview_shift") === "1";
        return preview || host === LEGACY_HOST || host.endsWith(`.${LEGACY_HOST}`);
    }

    function isFeedbackPage() {
        const p = window.location.pathname.toLowerCase();
        return p.endsWith("feedback.html") || p.endsWith("/feedback");
    }

    function buildVybeUrl() {
        const params = new URLSearchParams(window.location.search);
        params.delete("preview_shift");
        const q = params.toString();
        return `${NEW_ORIGIN}${window.location.pathname || "/"}${q ? `?${q}` : ""}${window.location.hash || ""}`;
    }

    function formatCountdown(ms) {
        if (ms <= 0) return null;
        const totalSecs = Math.floor(ms / 1000);
        const d = Math.floor(totalSecs / 86400);
        const h = Math.floor((totalSecs % 86400) / 3600);
        const m = Math.floor((totalSecs % 3600) / 60);
        const s = totalSecs % 60;
        const pad = (n) => String(n).padStart(2, "0");
        return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
    }

    // =========================================================================
    // 1. DRAMAKAN.SITE SHUTDOWN NOTICE (DEC 16, 2026) -> ITSVYBE.SITE
    // =========================================================================
    function mountShiftModal() {
        if (document.getElementById("vybe-shift-modal")) return;

        const targetUrl = buildVybeUrl();
        const backdrop = document.createElement("div");
        backdrop.id = "vybe-shift-modal";
        backdrop.className = "vlg-backdrop";
        backdrop.setAttribute("role", "dialog");
        backdrop.setAttribute("aria-modal", "true");
        backdrop.setAttribute("aria-labelledby", "vlgShiftHeading");

        backdrop.innerHTML = `
            <div class="vlg-card" id="vlgShiftCard">
                <span class="vlg-orb vlg-orb-a" aria-hidden="true"></span>
                <span class="vlg-orb vlg-orb-b" aria-hidden="true"></span>

                <button type="button" class="vlg-close" id="vlgShiftClose" aria-label="Close">
                    ${CLOSE_SVG}
                </button>

                <div class="vlg-content">
                    <div class="vlg-emblem">${MARK_SVG("shift")}</div>

                    <div class="vlg-pill">
                        <span class="vlg-pill-dot" aria-hidden="true"></span>
                        <span id="vlgCountdownText">Closes Dec 16, 2026</span>
                    </div>

                    <h2 class="vlg-title" id="vlgShiftHeading">We Moved to <span>VYBE</span></h2>
                    <p class="vlg-sub" id="vlgShiftSub">
                        DramaKan closes permanently on <strong>16 Dec 2026</strong>.<br>
                        <strong>itsvybe.site</strong> is now the only working domain.
                    </p>

                    <div class="vlg-domain-bar">
                        <div class="vlg-domain-flow">
                            <span class="vlg-old">dramakan.site</span>
                            <span class="vlg-arr">${ARROW_SVG}</span>
                            <span class="vlg-new">itsvybe.site</span>
                        </div>
                        <button type="button" class="vlg-copy" id="vlgCopyBtn">
                            ${COPY_SVG}<span>Copy</span>
                        </button>
                    </div>

                    <a class="vlg-cta" href="${targetUrl}" data-no-spa="true">
                        <span>Switch to itsvybe.site</span>
                        ${ARROW_SVG}
                    </a>

                    <button type="button" class="vlg-stay" id="vlgStayBtn">Dismiss for now</button>
                </div>
            </div>
        `;

        document.body.appendChild(backdrop);

        const card = backdrop.querySelector("#vlgShiftCard");
        const countEl = backdrop.querySelector("#vlgCountdownText");
        const subEl = backdrop.querySelector("#vlgShiftSub");

        const updateTimer = () => {
            const left = SHUTDOWN_TS - Date.now();
            const label = formatCountdown(left);
            if (label) {
                countEl.textContent = `Closing Dec 16 · ${label}`;
            } else {
                countEl.textContent = "DramaKan Closed · Dec 16, 2026";
                subEl.innerHTML = `DramaKan is permanently closed.<br><strong>itsvybe.site</strong> is the only working domain.`;
            }
        };
        updateTimer();
        const timerId = setInterval(updateTimer, 1000);

        // Specular cursor-follow glint on pointer devices
        card.addEventListener("pointermove", (e) => {
            const r = card.getBoundingClientRect();
            card.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
            card.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
        }, { passive: true });

        const close = () => {
            clearInterval(timerId);
            backdrop.classList.remove("open");
            document.removeEventListener("keydown", onKey);
            setTimeout(() => backdrop.remove(), 360);
        };
        const onKey = (e) => { if (e.key === "Escape") close(); };
        document.addEventListener("keydown", onKey);

        backdrop.querySelector("#vlgShiftClose").addEventListener("click", close);
        backdrop.querySelector("#vlgStayBtn").addEventListener("click", close);
        backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });

        const copyBtn = backdrop.querySelector("#vlgCopyBtn");
        copyBtn.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(NEW_ORIGIN);
                copyBtn.classList.add("ok");
                copyBtn.innerHTML = `${CHECK_SVG}<span>Copied</span>`;
                setTimeout(() => {
                    copyBtn.classList.remove("ok");
                    copyBtn.innerHTML = `${COPY_SVG}<span>Copy</span>`;
                }, 1800);
            } catch {
                copyBtn.querySelector("span").textContent = "itsvybe.site";
            }
        });

        requestAnimationFrame(() => setTimeout(() => backdrop.classList.add("open"), 180));
    }

    // =========================================================================
    // 2. RATE VYBE LIQUID-GLASS TOAST (ON ITSVYBE.SITE)
    // =========================================================================
    function canShowFeedback() {
        if (isFeedbackPage()) return false;
        try {
            const dismissed = localStorage.getItem("vybe_feedback_dismissed");
            const time = Number(localStorage.getItem("vybe_feedback_time"));
            const waitDays = Number(localStorage.getItem("vybe_feedback_cooldown_days")) || COOLDOWN_DISMISS_DAYS;
            if (dismissed === "true" && time) {
                const days = (Date.now() - time) / 86400000;
                if (Number.isFinite(days) && days < waitDays) return false;
            }
        } catch {}
        return true;
    }

    function saveFeedbackDismiss(days) {
        try {
            localStorage.setItem("vybe_feedback_dismissed", "true");
            localStorage.setItem("vybe_feedback_time", String(Date.now()));
            localStorage.setItem("vybe_feedback_cooldown_days", String(days));
        } catch {}
    }

    function mountRateToast() {
        if (!canShowFeedback() || document.getElementById("vybe-feedback-toast")) return;

        const LABELS = {
            0: "Tap a star — takes 5 seconds",
            1: "1★ · Tell us what broke",
            2: "2★ · Help us fix it fast",
            3: "3★ · What can we improve?",
            4: "4★ · Almost spotless",
            5: "5★ · Pure VYBE!"
        };

        let rating = 0;

        const toast = document.createElement("aside");
        toast.id = "vybe-feedback-toast";
        toast.className = "vlg-toast";
        toast.setAttribute("role", "dialog");
        toast.setAttribute("aria-label", "Rate VYBE");
        toast.innerHTML = `
            <div class="vlg-fb-head">
                <div class="vlg-fb-id">
                    <div class="vlg-fb-mark">${MARK_SVG("fb")}</div>
                    <div class="vlg-fb-text">
                        <h4>Vibing with VYBE?</h4>
                        <p id="vlgFbLine">${LABELS[0]}</p>
                    </div>
                </div>
                <button type="button" class="vlg-fb-x" id="vlgFbX" aria-label="Close">
                    ${CLOSE_SVG}
                </button>
            </div>

            <div class="vlg-stars" id="vlgStars" role="radiogroup" aria-label="Rate VYBE">
                ${[1, 2, 3, 4, 5].map((n) => `
                    <button type="button" class="vlg-star" data-star="${n}" role="radio" aria-checked="false" aria-label="${n} stars">
                        ${STAR_SVG}
                    </button>
                `).join("")}
            </div>

            <div class="vlg-fb-foot">
                <a href="feedback.html" class="vlg-fb-cta" id="vlgFbCta">
                    <span id="vlgFbCtaTxt">Rate VYBE</span>
                    ${ARROW_SVG}
                </a>
                <button type="button" class="vlg-fb-later" id="vlgFbLater">Later</button>
            </div>
        `;
        document.body.appendChild(toast);

        const starsWrap = toast.querySelector("#vlgStars");
        const stars = [...starsWrap.querySelectorAll(".vlg-star")];
        const line = toast.querySelector("#vlgFbLine");
        const cta = toast.querySelector("#vlgFbCta");
        const ctaTxt = toast.querySelector("#vlgFbCtaTxt");

        const paint = (n) => {
            stars.forEach((b) => {
                const v = Number(b.dataset.star);
                b.classList.toggle("lit", v <= n);
                b.classList.toggle("picked", v === rating);
                b.setAttribute("aria-checked", String(v === rating));
            });
        };

        starsWrap.addEventListener("pointerover", (e) => {
            const b = e.target.closest(".vlg-star");
            if (b) paint(Number(b.dataset.star));
        });
        starsWrap.addEventListener("pointerleave", () => paint(rating));
        starsWrap.addEventListener("click", (e) => {
            const b = e.target.closest(".vlg-star");
            if (!b) return;
            rating = Number(b.dataset.star);
            paint(rating);
            line.textContent = LABELS[rating];
            line.classList.add("rated");
            ctaTxt.textContent = `Send ${rating}★ Review`;
            cta.href = `feedback.html?rating=${rating}`;
        });

        const hide = (days) => {
            toast.classList.remove("show");
            saveFeedbackDismiss(days);
            setTimeout(() => toast.remove(), 420);
        };

        toast.querySelector("#vlgFbX").addEventListener("click", () => hide(COOLDOWN_DISMISS_DAYS));
        toast.querySelector("#vlgFbLater").addEventListener("click", () => hide(COOLDOWN_DISMISS_DAYS));

        cta.addEventListener("click", (e) => {
            const dest = rating ? `feedback.html?rating=${rating}` : "feedback.html";
            hide(COOLDOWN_SUBMIT_DAYS);
            if (window.Vybe?.navigate) {
                e.preventDefault();
                window.Vybe.navigate(dest, true);
            }
        });

        const reveal = () => {
            if (!toast.isConnected) return;
            if (isFeedbackPage()) { toast.remove(); return; }
            if (document.body.classList.contains("w-land-fs")) {
                setTimeout(reveal, 15000);
                return;
            }
            toast.classList.add("show");
        };

        setTimeout(reveal, FEEDBACK_DELAY_MS);
    }

    function boot() {
        injectStyles();
        if (isLegacyDramakan()) {
            mountShiftModal();
            return;
        }
        mountRateToast();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
        boot();
    }
})();