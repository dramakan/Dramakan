// popup.js
"use strict";

(function initVybePopups() {
    if (window.__VYBE_POPUPS_INIT__) return;
    window.__VYBE_POPUPS_INIT__ = true;

    const VYBE_HOST = "itsvybe.site";
    const LEGACY_HOST = "dramakan.site";
    const NEW_ORIGIN = `https://${VYBE_HOST}`;
    const SHUTDOWN_TS = new Date("2026-12-16T00:00:00+05:30").getTime();

    // Coordinated timings (guaranteed zero overlap + breathing gaps)
    const LOGIN_INITIAL_DELAY_MS = 1800;
    const INSTALL_INITIAL_DELAY_MS = 9000;
    const FEEDBACK_INITIAL_DELAY_MS = 50000;
    const GAP_AFTER_LOGIN_MS = 14000;
    const GAP_AFTER_INSTALL_MS = 30000;

    // Cooldowns
    const INSTALL_COOLDOWN_DAYS = 5;
    const FEEDBACK_DISMISS_DAYS = 7;
    const FEEDBACK_SUBMIT_DAYS = 30;

    // Storage keys
    const KEY_FIRST_LOGIN = "vybe_first_launch_login_seen";
    const KEY_PWA_INSTALLED = "vybe_pwa_installed";
    const KEY_INSTALL_DISMISSED = "vybe_install_dismissed_at";
    const KEY_FB_DISMISSED = "vybe_feedback_dismissed";
    const KEY_FB_TIME = "vybe_feedback_time";
    const KEY_FB_DAYS = "vybe_feedback_cooldown_days";

    // Native PWA install event capture (runs before DOMContentLoaded)
    let deferredInstallPrompt = null;
    let onInstallPromptReady = null;

    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        safeSet(KEY_PWA_INSTALLED, "");
        if (typeof onInstallPromptReady === "function") onInstallPromptReady();
    });

    window.addEventListener("appinstalled", () => {
        deferredInstallPrompt = null;
        safeSet(KEY_PWA_INSTALLED, "true");
        const el = document.getElementById("vybe-install-toast");
        if (el) {
            el.classList.remove("show");
            setTimeout(() => el.remove(), 340);
        }
    });

    function safeGet(k) {
        try { return localStorage.getItem(k); } catch { return null; }
    }
    function safeSet(k, v) {
        try {
            if (v === "") localStorage.removeItem(k);
            else localStorage.setItem(k, String(v));
        } catch {}
    }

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
    const SHIELD_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 2.5L4 5v4.6c0 3.7 2.5 6.9 6 7.9 3.5-1 6-4.2 6-7.9V5l-6-2.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.3 10.1l1.8 1.8 3.7-3.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const DOWNLOAD_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 3.5v8.8m0 0-3.5-3.5M10 12.3l3.5-3.5M4.5 15.8h11" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const USER_SVG = `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="6.6" r="3.1" stroke="currentColor" stroke-width="1.8"/><path d="M4.2 16.2c.9-2.8 3.1-4.2 5.8-4.2s4.9 1.4 5.8 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

    const STYLES = `
        .vlg-backdrop,
        .vlg-toast {
            --lg-gold: #F2B94B;
            --lg-amber: #E87D2F;
            --lg-grad: linear-gradient(135deg, #FFF0BE 0%, #F2B94B 48%, #E67B28 100%);
            --lg-text: #F7F5F0;
            --lg-muted: rgba(244, 240, 234, 0.64);
            --lg-ink: #09090B;
            --lg-ease: cubic-bezier(0.22, 1, 0.36, 1);
            --lg-spring: cubic-bezier(0.28, 1.32, 0.56, 1);
            box-sizing: border-box;
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
            color: var(--lg-text);
            -webkit-font-smoothing: antialiased;
        }
        .vlg-backdrop *,
        .vlg-toast * { box-sizing: border-box; }

        /* CSS Fail-Safe: Never display install popup inside installed PWA modes */
        @media (display-mode: standalone), (display-mode: minimal-ui), (display-mode: fullscreen), (display-mode: window-controls-overlay) {
            #vybe-install-toast { display: none !important; }
        }

        /* =========================================================
           1. DRAMAKAN.SITE -> ITSVYBE.SITE LIQUID GLASS MODAL
           ========================================================= */
        .vlg-backdrop {
            position: fixed;
            inset: 0;
            z-index: 2147483000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
            background: radial-gradient(circle at 50% 42%, rgba(28, 22, 12, 0.52) 0%, rgba(5, 5, 8, 0.84) 72%);
            backdrop-filter: blur(22px) saturate(165%);
            -webkit-backdrop-filter: blur(22px) saturate(165%);
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.34s var(--lg-ease);
        }
        .vlg-backdrop.open { opacity: 1; pointer-events: auto; }

        .vlg-card {
            --mx: 50%;
            --my: 18%;
            position: relative;
            width: min(374px, 100%);
            padding: 22px 20px 18px;
            border-radius: 30px;
            background: linear-gradient(165deg, rgba(28, 26, 32, 0.62) 0%, rgba(12, 12, 16, 0.8) 100%);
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
        .vlg-backdrop.open .vlg-card { transform: translate3d(0, 0, 0) scale(1); }
        .vlg-card::before {
            content: "";
            position: absolute;
            inset: 0;
            border-radius: inherit;
            background: radial-gradient(250px circle at var(--mx) var(--my), rgba(255, 240, 200, 0.14), transparent 64%);
            pointer-events: none;
            z-index: 0;
        }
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

        .vlg-orb {
            position: absolute;
            border-radius: 50%;
            filter: blur(46px);
            pointer-events: none;
            z-index: -1;
            opacity: 0.4;
            will-change: transform;
        }
        .vlg-orb-a {
            width: 180px;
            height: 180px;
            top: -86px;
            left: -38px;
            background: radial-gradient(circle, #F5C35C 0%, transparent 70%);
            animation: vlgDriftA 9s ease-in-out infinite alternate;
        }
        .vlg-orb-b {
            width: 160px;
            height: 160px;
            bottom: -76px;
            right: -34px;
            background: radial-gradient(circle, #E87D2F 0%, transparent 72%);
            animation: vlgDriftB 11s ease-in-out infinite alternate;
        }
        @keyframes vlgDriftA {
            from { transform: translate3d(0, 0, 0) scale(1); }
            to { transform: translate3d(26px, 16px, 0) scale(1.12); }
        }
        @keyframes vlgDriftB {
            from { transform: translate3d(0, 0, 0) scale(1); }
            to { transform: translate3d(-22px, -14px, 0) scale(1.1); }
        }

        .vlg-content { position: relative; z-index: 1; }

        .vlg-close {
            position: absolute;
            top: 13px;
            right: 13px;
            z-index: 3;
            width: 28px;
            height: 28px;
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
        .vlg-close svg { width: 13px; height: 13px; }
        .vlg-close:hover { background: rgba(255, 255, 255, 0.16); color: #fff; }
        .vlg-close:active { transform: scale(0.9); }

        .vlg-emblem {
            width: 50px;
            height: 50px;
            margin: 0 auto 11px;
            border-radius: 16px;
            background: linear-gradient(150deg, rgba(255, 240, 198, 0.18) 0%, rgba(242, 185, 75, 0.06) 100%);
            border: 1px solid rgba(255, 232, 175, 0.3);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 12px 26px -10px rgba(242, 185, 75, 0.45);
            display: grid;
            place-items: center;
        }
        .vlg-emblem svg { width: 28px; height: 28px; }

        .vlg-pill {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 4px 11px;
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.065);
            border: 1px solid rgba(242, 185, 75, 0.28);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
            font-size: 0.66rem;
            font-weight: 800;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: #FCE29F;
            margin-bottom: 10px;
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
            margin: 0 0 6px;
            font-family: 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif;
            font-size: clamp(1.38rem, 4.2vw, 1.6rem);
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
            margin: 0 0 12px;
            font-size: 0.82rem;
            line-height: 1.45;
            color: rgba(247, 245, 240, 0.78);
        }
        .vlg-sub strong { color: #FFF4D6; font-weight: 700; }

        /* Account Safety Strip */
        .vlg-safe-note {
            display: flex;
            align-items: flex-start;
            gap: 9px;
            text-align: left;
            padding: 9px 11px;
            border-radius: 15px;
            background: linear-gradient(135deg, rgba(52, 211, 153, 0.13) 0%, rgba(16, 185, 129, 0.04) 100%);
            border: 1px solid rgba(52, 211, 153, 0.28);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
            margin-bottom: 12px;
        }
        .vlg-safe-ico {
            width: 24px;
            height: 24px;
            border-radius: 8px;
            background: rgba(52, 211, 153, 0.16);
            color: #6EE7B7;
            display: grid;
            place-items: center;
            flex-shrink: 0;
            margin-top: 1px;
        }
        .vlg-safe-ico svg { width: 14px; height: 14px; }
        .vlg-safe-note p {
            margin: 0;
            font-size: 0.75rem;
            line-height: 1.4;
            color: rgba(236, 253, 245, 0.9);
        }
        .vlg-safe-note strong { color: #A7F3D0; font-weight: 800; }

        /* Domain Switch Capsule */
        .vlg-domain-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 5px 5px 5px 12px;
            border-radius: 999px;
            background: rgba(8, 8, 12, 0.52);
            border: 1px solid rgba(255, 255, 255, 0.11);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
            margin-bottom: 13px;
        }
        .vlg-domain-flow {
            display: flex;
            align-items: center;
            gap: 6px;
            min-width: 0;
            font-size: 0.76rem;
            font-weight: 700;
        }
        .vlg-old {
            color: var(--lg-muted);
            text-decoration: line-through;
            opacity: 0.68;
            white-space: nowrap;
        }
        .vlg-arr { width: 13px; height: 13px; color: var(--lg-gold); flex-shrink: 0; }
        .vlg-new {
            color: #FCE29F;
            font-weight: 800;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .vlg-copy {
            height: 28px;
            padding: 0 10px;
            border-radius: 999px;
            border: 1px solid rgba(255, 255, 255, 0.12);
            background: rgba(255, 255, 255, 0.08);
            color: var(--lg-text);
            font-family: inherit;
            font-size: 0.69rem;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            cursor: pointer;
            flex-shrink: 0;
            transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
        }
        .vlg-copy svg { width: 12px; height: 12px; }
        .vlg-copy:hover { background: rgba(242, 185, 75, 0.16); border-color: rgba(242, 185, 75, 0.4); color: #FCE29F; }
        .vlg-copy.ok { background: rgba(52, 211, 153, 0.16); border-color: rgba(52, 211, 153, 0.45); color: #6EE7B7; }

        /* Primary Liquid-Gold CTA with Gloss Sweep */
        .vlg-cta {
            position: relative;
            width: 100%;
            height: 44px;
            border-radius: 999px;
            border: none;
            background: var(--lg-grad);
            color: var(--lg-ink);
            font-family: inherit;
            font-size: 0.89rem;
            font-weight: 800;
            letter-spacing: -0.01em;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            overflow: hidden;
            cursor: pointer;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 14px 32px -10px rgba(242, 185, 75, 0.62);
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
        .vlg-cta svg { width: 15px; height: 15px; }

        .vlg-stay {
            margin-top: 8px;
            background: none;
            border: none;
            color: var(--lg-muted);
            font-family: inherit;
            font-size: 0.74rem;
            font-weight: 600;
            padding: 5px 10px;
            cursor: pointer;
            transition: color 0.18s ease;
        }
        .vlg-stay:hover { color: var(--lg-text); }

        /* =========================================================
           2. FLOATING LIQUID GLASS TOASTS (LOGIN / INSTALL / RATE)
           ========================================================= */
        .vlg-toast {
            position: fixed;
            right: 20px;
            bottom: 22px;
            z-index: 99970;
            width: 308px;
            padding: 14px 15px 13px;
            border-radius: 25px;
            background: linear-gradient(160deg, rgba(28, 26, 32, 0.66) 0%, rgba(12, 12, 16, 0.82) 100%);
            backdrop-filter: blur(40px) saturate(215%) brightness(1.06);
            -webkit-backdrop-filter: blur(40px) saturate(215%) brightness(1.06);
            border: 1px solid rgba(255, 255, 255, 0.14);
            box-shadow:
                inset 0 1px 0 rgba(255, 255, 255, 0.25),
                inset 0 -1px 0 rgba(242, 185, 75, 0.12),
                0 24px 60px -14px rgba(0, 0, 0, 0.86);
            display: flex;
            flex-direction: column;
            gap: 10px;
            overflow: hidden;
            opacity: 0;
            pointer-events: none;
            transform: translate3d(0, 26px, 0) scale(0.95);
            transition:
                transform 0.46s var(--lg-spring),
                opacity 0.3s var(--lg-ease),
                bottom 0.3s var(--lg-ease);
        }
        .vlg-toast::before {
            content: "";
            position: absolute;
            top: 0;
            left: 16%;
            right: 16%;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(255, 242, 204, 0.62), transparent);
            pointer-events: none;
        }
        .vlg-toast.show {
            opacity: 1;
            pointer-events: auto;
            transform: translate3d(0, 0, 0) scale(1);
        }
        body.vybe-mini-active .vlg-toast { bottom: 304px; }
        body.w-land-fs .vlg-toast { display: none !important; }

        .vlg-t-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 9px;
        }
        .vlg-t-id {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
        }
        .vlg-t-mark {
            width: 34px;
            height: 34px;
            border-radius: 11px;
            background: linear-gradient(145deg, rgba(255, 238, 190, 0.18), rgba(242, 185, 75, 0.05));
            border: 1px solid rgba(242, 185, 75, 0.32);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28);
            display: grid;
            place-items: center;
            flex-shrink: 0;
            color: #FCE29F;
        }
        .vlg-t-mark svg { width: 19px; height: 19px; }

        .vlg-t-text { min-width: 0; }
        .vlg-t-row {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: nowrap;
        }
        .vlg-t-text h4 {
            margin: 0;
            font-family: 'Bricolage Grotesque', 'Plus Jakarta Sans', sans-serif;
            font-size: 0.95rem;
            font-weight: 800;
            letter-spacing: -0.02em;
            line-height: 1.15;
            white-space: nowrap;
        }
        .vlg-chip {
            padding: 2px 7px;
            border-radius: 999px;
            background: rgba(242, 185, 75, 0.14);
            border: 1px solid rgba(242, 185, 75, 0.28);
            color: #FCE29F;
            font-size: 0.6rem;
            font-weight: 800;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            white-space: nowrap;
        }
        .vlg-t-text p {
            margin: 2px 0 0;
            font-size: 0.74rem;
            font-weight: 600;
            color: var(--lg-muted);
            line-height: 1.35;
        }
        .vlg-t-text p.rated { color: #FCE29F; }

        .vlg-t-x {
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
        .vlg-t-x svg { width: 12px; height: 12px; }
        .vlg-t-x:hover { background: rgba(255, 255, 255, 0.15); color: #fff; }

        .vlg-t-desc {
            margin: 0;
            font-size: 0.77rem;
            line-height: 1.44;
            color: rgba(247, 245, 240, 0.8);
        }
        .vlg-t-desc strong { color: #FFF3D1; font-weight: 700; }

        .vlg-stars {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 4px;
            padding: 4px;
            border-radius: 15px;
            background: rgba(8, 8, 12, 0.48);
            border: 1px solid rgba(255, 255, 255, 0.09);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
        }
        .vlg-star {
            height: 34px;
            border-radius: 10px;
            border: none;
            background: transparent;
            color: rgba(255, 255, 255, 0.22);
            display: grid;
            place-items: center;
            padding: 0;
            cursor: pointer;
            transition: transform 0.2s var(--lg-spring), color 0.15s ease, background 0.15s ease;
        }
        .vlg-star svg { width: 18px; height: 18px; fill: currentColor; }
        .vlg-star.lit { color: var(--lg-gold); background: rgba(242, 185, 75, 0.12); }
        .vlg-star:hover,
        .vlg-star.picked { transform: scale(1.1); }
        .vlg-star:active { transform: scale(0.9); }

        .vlg-t-foot {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .vlg-t-cta {
            flex: 1;
            height: 36px;
            border-radius: 999px;
            border: none;
            background: var(--lg-grad);
            color: var(--lg-ink);
            font-family: inherit;
            font-size: 0.8rem;
            font-weight: 800;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            cursor: pointer;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.48), 0 10px 24px -8px rgba(242, 185, 75, 0.5);
            transition: transform 0.2s var(--lg-spring), box-shadow 0.2s ease;
        }
        .vlg-t-cta svg { width: 14px; height: 14px; }
        .vlg-t-cta:hover { transform: translateY(-1px); color: var(--lg-ink); }
        .vlg-t-cta:active { transform: scale(0.97); }

        .vlg-t-later {
            height: 36px;
            padding: 0 12px;
            border-radius: 999px;
            border: 1px solid rgba(255, 255, 255, 0.11);
            background: rgba(255, 255, 255, 0.05);
            color: var(--lg-muted);
            font-family: inherit;
            font-size: 0.74rem;
            font-weight: 700;
            cursor: pointer;
            white-space: nowrap;
            transition: background 0.16s ease, color 0.16s ease;
        }
        .vlg-t-later:hover { background: rgba(255, 255, 255, 0.11); color: #fff; }

        /* --- MOBILE RESPONSIVE --- */
        @media (max-width: 960px) {
            .vlg-backdrop { align-items: flex-end; padding: 0; }
            .vlg-card {
                width: 100%;
                border-radius: 30px 30px 0 0;
                border-inline: none;
                border-bottom: none;
                padding: 22px 18px calc(20px + env(safe-area-inset-bottom, 0px));
                transform: translate3d(0, 100%, 0);
            }
            .vlg-backdrop.open .vlg-card { transform: translate3d(0, 0, 0); }

            .vlg-toast {
                left: 14px;
                right: 14px;
                width: auto;
                bottom: calc(var(--dock-h, 72px) + env(safe-area-inset-bottom, 0px) + 14px);
                border-radius: 23px;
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

    // =========================================================================
    // STRICT DOMAIN, OS & INSTALLED-APP DETECTION
    // =========================================================================
    function getPreviewFlag() {
        const p = new URLSearchParams(window.location.search);
        if (p.get("preview_shift") === "1") return "shift";
        if (p.get("preview_login") === "1") return "login";
        if (p.get("preview_install") === "1") return "install";
        if (p.get("preview_rate") === "1") return "rate";
        return null;
    }

    function getDomainMode() {
        const host = window.location.hostname.toLowerCase().replace(/\.$/, "");
        if (host === LEGACY_HOST || host.endsWith(`.${LEGACY_HOST}`)) return "dramakan";
        if (host === VYBE_HOST || host.endsWith(`.${VYBE_HOST}`)) return "vybe";
        return "other";
    }

    function getCurrentFile() {
        return (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    }

    function isAuthPage() {
        const f = getCurrentFile();
        return f === "login.html" || f === "register.html" || f === "login" || f === "register";
    }

    function isFeedbackPage() {
        const f = getCurrentFile();
        return f === "feedback.html" || f === "feedback";
    }

    // Strictly returns "Android" | "Windows" | null
    function getInstallPlatform() {
        const ua = navigator.userAgent || "";
        const uadPlat = (navigator.userAgentData?.platform || "").toLowerCase();

        // Explicitly reject Apple / ChromeOS
        if (/iphone|ipad|ipod|macintosh|mac os x|cros/i.test(ua)) return null;
        if (uadPlat === "ios" || uadPlat === "macos" || uadPlat === "chrome os") return null;

        if (uadPlat === "android" || /android/i.test(ua)) return "Android";
        if (uadPlat === "windows" || /windows nt|win32|win64|wow64/i.test(ua)) return "Windows";
        return null;
    }

    // Multi-layer detection: returns true if already installed OR running inside an app/APK/WebView
    async function isAlreadyInstalledOrInApp() {
        const ua = navigator.userAgent || "";

        // 1. Running in any installed PWA display mode
        const appModes = ["standalone", "fullscreen", "minimal-ui", "window-controls-overlay"];
        if (appModes.some((m) => window.matchMedia?.(`(display-mode: ${m})`).matches)) return true;

        // 2. iOS/legacy standalone or Android Trusted Web Activity referrer
        if (window.navigator.standalone === true) return true;
        if (document.referrer && document.referrer.startsWith("android-app://")) return true;

        // 3. Running inside Median.co / GoNative / Android WebView wrapper APK
        if (/; wv\)|\bwv\b|median|gonative/i.test(ua)) return true;
        if (typeof window.median !== "undefined" || typeof window.gonative !== "undefined") return true;

        // 4. Previously recorded installation event on this browser
        if (safeGet(KEY_PWA_INSTALLED) === "true" && !deferredInstallPrompt) return true;

        // 5. Browser API check for installed related web/Android apps
        if (typeof navigator.getInstalledRelatedApps === "function") {
            try {
                const apps = await navigator.getInstalledRelatedApps();
                if (Array.isArray(apps) && apps.length > 0) return true;
            } catch {}
        }

        return false;
    }

    // Checks Firebase Auth / shell UI so signed-in users never see the login prompt
    async function isUserLoggedIn() {
        const topAuth = document.getElementById("vybeTopAuth");
        if (topAuth?.classList.contains("avatar-only")) return true;

        try {
            if (window.Vybe?.getFb) {
                const fb = await Promise.race([
                    window.Vybe.getFb(),
                    new Promise((r) => setTimeout(() => r(null), 1500))
                ]);
                if (fb?.auth) {
                    if (fb.auth.currentUser) return true;
                    if (typeof fb.auth.authStateReady === "function") {
                        await Promise.race([
                            fb.auth.authStateReady(),
                            new Promise((r) => setTimeout(r, 1400))
                        ]);
                        if (fb.auth.currentUser) return true;
                    }
                }
            }
        } catch {}
        return Boolean(document.getElementById("vybeTopAuth")?.classList.contains("avatar-only"));
    }

    function buildVybeUrl() {
        const params = new URLSearchParams(window.location.search);
        ["preview_shift", "preview_login", "preview_install", "preview_rate"].forEach((k) => params.delete(k));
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
    // SINGLE-SLOT NON-OVERLAPPING POPUP ORCHESTRATOR
    // =========================================================================
    const PopupQueue = (() => {
        let activeId = null;
        let nextAllowedAt = 0;
        const queue = [];
        let tickTimer = null;

        function isUiBusy() {
            if (document.body.classList.contains("w-land-fs")) return true;
            if (document.getElementById("vybe-search-sheet")?.classList.contains("open")) return true;
            if (document.getElementById("vybe-switcher")) return true;
            if (document.querySelector(".w-modal-bg.open")) return true;
            return false;
        }

        function scheduleTick(delay) {
            clearTimeout(tickTimer);
            tickTimer = setTimeout(process, Math.max(delay, 120));
        }

        async function process() {
            clearTimeout(tickTimer);
            if (activeId || !queue.length) return;

            const now = Date.now();
            if (now < nextAllowedAt) {
                scheduleTick(nextAllowedAt - now);
                return;
            }
            if (isUiBusy()) {
                scheduleTick(4000);
                return;
            }

            // Pick highest-priority item whose earliestAt time has arrived
            queue.sort((a, b) => a.priority - b.priority || a.earliestAt - b.earliestAt);
            const readyIdx = queue.findIndex((item) => item.earliestAt <= now);

            if (readyIdx === -1) {
                const soonest = Math.min(...queue.map((i) => i.earliestAt));
                scheduleTick(soonest - now);
                return;
            }

            const job = queue.splice(readyIdx, 1)[0];
            activeId = job.id;

            let shown = false;
            try {
                shown = await job.run((gapAfterMs = 12000) => {
                    if (activeId === job.id) activeId = null;
                    nextAllowedAt = Math.max(nextAllowedAt, Date.now() + gapAfterMs);
                    process();
                });
            } catch {
                shown = false;
            }

            // If job decided to skip (e.g., user already signed in), release lock immediately
            if (!shown && activeId === job.id) {
                activeId = null;
                process();
            }
        }

        return {
            enqueue(id, priority, delayMs, run) {
                if (activeId === id || queue.some((q) => q.id === id)) return;
                queue.push({ id, priority, earliestAt: Date.now() + Math.max(0, delayMs), run });
                process();
            },
            kick() {
                process();
            }
        };
    })();

    // =========================================================================
    // 1. DRAMAKAN.SITE SHUTDOWN & ACCOUNT SAFETY MODAL (LEGACY DOMAIN ONLY)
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

                    <div class="vlg-safe-note">
                        <span class="vlg-safe-ico" aria-hidden="true">${SHIELD_SVG}</span>
                        <p>
                            <strong>Don't worry, your saved data is safe.</strong> Just log in with your DramaKan account on VYBE and you're good to go.
                        </p>
                    </div>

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
                copyBtn.querySelector("span").textContent = VYBE_HOST;
            }
        });

        requestAnimationFrame(() => setTimeout(() => backdrop.classList.add("open"), 180));
    }

    // =========================================================================
    // 2. FIRST-TIME LAUNCH LOGIN SYNC POPUP (ITSVYBE.SITE ONLY, SHOWN ONCE)
    // =========================================================================
    function queueFirstLaunchLogin(forcePreview = false) {
        if (!forcePreview && safeGet(KEY_FIRST_LOGIN) === "true") return;

        PopupQueue.enqueue("login", 1, forcePreview ? 300 : LOGIN_INITIAL_DELAY_MS, async (done) => {
            if (isAuthPage()) {
                if (!forcePreview) safeSet(KEY_FIRST_LOGIN, "true");
                return false;
            }
            if (!forcePreview && await isUserLoggedIn()) {
                safeSet(KEY_FIRST_LOGIN, "true");
                return false;
            }
            if (document.getElementById("vybe-login-toast")) return false;

            // Mark immediately so this popup ONLY ever shows on the first launch
            if (!forcePreview) safeSet(KEY_FIRST_LOGIN, "true");

            const toast = document.createElement("aside");
            toast.id = "vybe-login-toast";
            toast.className = "vlg-toast";
            toast.setAttribute("role", "dialog");
            toast.setAttribute("aria-label", "Restore your DramaKan account");
            toast.innerHTML = `
                <div class="vlg-t-head">
                    <div class="vlg-t-id">
                        <div class="vlg-t-mark">${USER_SVG}</div>
                        <div class="vlg-t-text">
                            <div class="vlg-t-row">
                                <h4>Restore Your List</h4>
                                <span class="vlg-chip">Welcome</span>
                            </div>
                            <p>Same DramaKan account works here</p>
                        </div>
                    </div>
                    <button type="button" class="vlg-t-x" id="vlgLoginX" aria-label="Close">
                        ${CLOSE_SVG}
                    </button>
                </div>

                <p class="vlg-t-desc">
                    Log back in to get your <strong>Saved List</strong> and <strong>Continue Watching</strong> synced instantly.
                </p>

                <div class="vlg-t-foot">
                    <a href="login.html" class="vlg-t-cta" id="vlgLoginCta">
                        <span>Log In &amp; Sync</span>
                        ${ARROW_SVG}
                    </a>
                    <button type="button" class="vlg-t-later" id="vlgLoginLater">Later</button>
                </div>
            `;
            document.body.appendChild(toast);

            const close = (gapMs = GAP_AFTER_LOGIN_MS) => {
                toast.classList.remove("show");
                setTimeout(() => toast.remove(), 380);
                done(gapMs);
            };

            toast.querySelector("#vlgLoginX").addEventListener("click", () => close(GAP_AFTER_LOGIN_MS));
            toast.querySelector("#vlgLoginLater").addEventListener("click", () => close(GAP_AFTER_LOGIN_MS));
            toast.querySelector("#vlgLoginCta").addEventListener("click", (e) => {
                close(GAP_AFTER_LOGIN_MS);
                if (window.Vybe?.navigate) {
                    e.preventDefault();
                    window.Vybe.navigate("login.html", true);
                }
            });

            requestAnimationFrame(() => toast.classList.add("show"));
            return true;
        });
    }

    // =========================================================================
    // 3. INSTALL WEB APP POPUP (ITSVYBE.SITE + ANDROID & WINDOWS ONLY)
    // =========================================================================
    function canShowInstallByCooldown() {
        const ts = Number(safeGet(KEY_INSTALL_DISMISSED));
        if (!ts) return true;
        const days = (Date.now() - ts) / 86400000;
        return !Number.isFinite(days) || days >= INSTALL_COOLDOWN_DAYS;
    }

    function queueInstallPopup(forcePreview = false) {
        const platform = getInstallPlatform() || (forcePreview ? "Android" : null);
        if (!platform) return;
        if (!forcePreview && !canShowInstallByCooldown()) return;

        const schedule = () => {
            PopupQueue.enqueue("install", 2, forcePreview ? 300 : INSTALL_INITIAL_DELAY_MS, async (done) => {
                if (!forcePreview && await isAlreadyInstalledOrInApp()) return false;
                if (!forcePreview && !deferredInstallPrompt) return false;
                if (document.getElementById("vybe-install-toast")) return false;

                const subline = platform === "Android"
                    ? "1-tap fullscreen app · Zero browser bars"
                    : "Fast desktop app · Launch from taskbar";

                const toast = document.createElement("aside");
                toast.id = "vybe-install-toast";
                toast.className = "vlg-toast";
                toast.setAttribute("role", "dialog");
                toast.setAttribute("aria-label", `Install VYBE for ${platform}`);
                toast.innerHTML = `
                    <div class="vlg-t-head">
                        <div class="vlg-t-id">
                            <div class="vlg-t-mark">${MARK_SVG("inst")}</div>
                            <div class="vlg-t-text">
                                <div class="vlg-t-row">
                                    <h4>Get the VYBE App</h4>
                                    <span class="vlg-chip">${platform}</span>
                                </div>
                                <p>${subline}</p>
                            </div>
                        </div>
                        <button type="button" class="vlg-t-x" id="vlgInstX" aria-label="Close">
                            ${CLOSE_SVG}
                        </button>
                    </div>

                    <div class="vlg-t-foot">
                        <button type="button" class="vlg-t-cta" id="vlgInstBtn">
                            ${DOWNLOAD_SVG}
                            <span>Install App</span>
                        </button>
                        <button type="button" class="vlg-t-later" id="vlgInstLater">Not now</button>
                    </div>
                `;
                document.body.appendChild(toast);

                const close = (recordDismiss = true) => {
                    if (recordDismiss && !forcePreview) {
                        safeSet(KEY_INSTALL_DISMISSED, Date.now());
                    }
                    toast.classList.remove("show");
                    setTimeout(() => toast.remove(), 380);
                    done(GAP_AFTER_INSTALL_MS);
                };

                toast.querySelector("#vlgInstX").addEventListener("click", () => close(true));
                toast.querySelector("#vlgInstLater").addEventListener("click", () => close(true));

                const btn = toast.querySelector("#vlgInstBtn");
                btn.addEventListener("click", async () => {
                    if (!deferredInstallPrompt) {
                        window.Vybe?.toast?.("Use browser menu → Install app");
                        close(true);
                        return;
                    }
                    btn.disabled = true;
                    try {
                        await deferredInstallPrompt.prompt();
                        const choice = await deferredInstallPrompt.userChoice;
                        if (choice?.outcome === "accepted") {
                            safeSet(KEY_PWA_INSTALLED, "true");
                            window.Vybe?.toast?.("Installing VYBE...");
                            close(false);
                        } else {
                            close(true);
                        }
                    } catch {
                        close(true);
                    } finally {
                        deferredInstallPrompt = null;
                    }
                });

                requestAnimationFrame(() => toast.classList.add("show"));
                return true;
            });
        };

        if (forcePreview || deferredInstallPrompt) {
            schedule();
        } else {
            // Only show if browser confirms PWA is installable (and not already installed)
            onInstallPromptReady = () => {
                onInstallPromptReady = null;
                schedule();
            };
        }
    }

    // =========================================================================
    // 4. RATE VYBE LIQUID-GLASS TOAST (ITSVYBE.SITE ONLY)
    // =========================================================================
    function canShowFeedback() {
        const dismissed = safeGet(KEY_FB_DISMISSED);
        const time = Number(safeGet(KEY_FB_TIME));
        const waitDays = Number(safeGet(KEY_FB_DAYS)) || FEEDBACK_DISMISS_DAYS;
        if (dismissed === "true" && time) {
            const days = (Date.now() - time) / 86400000;
            if (Number.isFinite(days) && days < waitDays) return false;
        }
        return true;
    }

    function saveFeedbackDismiss(days) {
        safeSet(KEY_FB_DISMISSED, "true");
        safeSet(KEY_FB_TIME, Date.now());
        safeSet(KEY_FB_DAYS, days);
    }

    function queueRateToast(forcePreview = false) {
        if (!forcePreview && !canShowFeedback()) return;

        PopupQueue.enqueue("rate", 3, forcePreview ? 300 : FEEDBACK_INITIAL_DELAY_MS, async (done) => {
            if (!forcePreview && (isFeedbackPage() || isAuthPage())) return false;
            if (document.getElementById("vybe-feedback-toast")) return false;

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
                <div class="vlg-t-head">
                    <div class="vlg-t-id">
                        <div class="vlg-t-mark">${MARK_SVG("fb")}</div>
                        <div class="vlg-t-text">
                            <h4>Vibing with VYBE?</h4>
                            <p id="vlgFbLine">${LABELS[0]}</p>
                        </div>
                    </div>
                    <button type="button" class="vlg-t-x" id="vlgFbX" aria-label="Close">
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

                <div class="vlg-t-foot">
                    <a href="feedback.html" class="vlg-t-cta" id="vlgFbCta">
                        <span id="vlgFbCtaTxt">Rate VYBE</span>
                        ${ARROW_SVG}
                    </a>
                    <button type="button" class="vlg-t-later" id="vlgFbLater">Later</button>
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

            const close = (days) => {
                toast.classList.remove("show");
                if (!forcePreview) saveFeedbackDismiss(days);
                setTimeout(() => toast.remove(), 380);
                done(15000);
            };

            toast.querySelector("#vlgFbX").addEventListener("click", () => close(FEEDBACK_DISMISS_DAYS));
            toast.querySelector("#vlgFbLater").addEventListener("click", () => close(FEEDBACK_DISMISS_DAYS));

            cta.addEventListener("click", (e) => {
                const dest = rating ? `feedback.html?rating=${rating}` : "feedback.html";
                close(FEEDBACK_SUBMIT_DAYS);
                if (window.Vybe?.navigate) {
                    e.preventDefault();
                    window.Vybe.navigate(dest, true);
                }
            });

            requestAnimationFrame(() => toast.classList.add("show"));
            return true;
        });
    }

    // =========================================================================
    // BOOT ROUTER
    // =========================================================================
    function boot() {
        injectStyles();

        const preview = getPreviewFlag();
        if (preview === "shift") return mountShiftModal();
        if (preview === "login") return queueFirstLaunchLogin(true);
        if (preview === "install") return queueInstallPopup(true);
        if (preview === "rate") return queueRateToast(true);

        const mode = getDomainMode();

        // 1. Strict legacy domain: ONLY show the Dec 16 shutdown & migration modal
        if (mode === "dramakan") {
            mountShiftModal();
            return;
        }

        // 2. Strict VYBE domain: coordinated non-overlapping queue
        if (mode === "vybe") {
            queueFirstLaunchLogin(false);
            queueInstallPopup(false);
            queueRateToast(false);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
        boot();
    }
})();