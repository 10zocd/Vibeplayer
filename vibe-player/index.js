/*
 * Vibe Player - a full-screen "now playing" view for Spotify (Spicetify custom app)
 * Queue on the left, album card in the middle, synced lyrics on the right,
 * floating control pill at the bottom, blurred album-art backdrop.
 * No build step: plain JavaScript using Spicetify.React.
 */

const VibePlayerApp = (() => {
    const React = Spicetify.React;
    const h = React.createElement;
    const { useState, useEffect, useLayoutEffect, useRef, useCallback } = React;

    const STORE = 'vibe-player-open-settings-v1';

    const THEMES = {
        aurora: { name: 'Aurora', accent: '#ff8a3d' },
        sunset: { name: 'Sunset', accent: '#ff5d73' },
        neon:   { name: 'Neon',   accent: '#39ff9c' },
        lilac:  { name: 'Lilac',  accent: '#b98cff' },
        mono:   { name: 'Mono',   accent: '#ffffff' },
    };

    const DEFAULTS = { theme: 'aurora', blur: 46, albumColors: true, showQueue: true, view: 'flow', clockMode: 'clock', flowLyrics: true, videoBg: false, lyricSize: 'm', immersive: true, curveLyrics: false, curveQueue: false, dragMode: 'snap', lyricStyle: 'kinetic', expanded: false, popMode: 'window', chrome: 'clear', lyricPos: { lyrics: { x: 0, y: 0 }, flow: { x: 0, y: 0 } } };

    function loadSettings() {
        try { const o = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(STORE) || '{}')); if (['water','kinetic','fisheye','neon','bold'].indexOf(o.lyricStyle) < 0) o.lyricStyle = 'kinetic'; o.videoBg = false; o.popMode = 'window'; o.chrome = 'clear'; return o; }
        catch (e) { return Object.assign({}, DEFAULTS); }
    }

    // ------------------------------------------------------------------ icons
    const ICONS = {
        play: 'M8 5v14l11-7z',
        pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
        next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
        prev: 'M6 6h2v12H6zM9.5 12l8.5 6V6z',
        shuffle: 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
        repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
        heart: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
        heartOn: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
        moon: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z',
        volume: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z',
        eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
        queue: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
        video: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z',
        expand: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
        collapse: 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z',
        move: 'M10 9h4V6h3l-5-5-5 5h3v3zm-1 1H6V7l-5 5 5 5v-3h3v-4zm14 2l-5-5v3h-3v4h3v3l5-5zm-9 3h-4v3H7l5 5 5-5h-3v-3z',
        popout: 'M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 1.98 2 1.98h18c1.1 0 2-.88 2-1.98V5c0-1.1-.9-2-2-2zm0 16.01H3V4.98h18v14.03z',
        close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
        plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
        lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
        refresh: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
        lyrics: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.2L4 17.2V4h16v12zM6 9h12v2H6zm0-3h12v2H6zm0 6h8v2H6z',
        flow: 'M4 7h3v10H4zM8.5 5h7v14h-7zM17 7h3v10h-3z',
        curve: 'M3 21C3 11 11 3 21 3V5C12 5 5 12 5 21Z',
        gear: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
    };

    function icon(name, size) {
        const s = size || 20;
        return h('svg', { viewBox: '0 0 24 24', width: s, height: s, fill: 'currentColor', 'aria-hidden': 'true' },
            h('path', { d: ICONS[name] }));
    }

    // ------------------------------------------------------------------ css
    const CSS = `
.vp-root{--vp-accent:#ff8a3d;--vp-accent-rgb:255,138,61;--vp-blur:46px;position:relative;width:100%;height:calc(100vh - 112px);min-height:540px;overflow:hidden;color:#fff;border-radius:8px;background:#0b0f10;isolation:isolate}
.vp-root.vp-immersive{background:transparent;border-radius:0}
.vp-bg{position:absolute;inset:-12%;background-size:cover;background-position:center;filter:blur(var(--vp-blur)) saturate(1.5) brightness(.58);transform:scale(1.15);animation:vp-drift 48s ease-in-out infinite alternate,vp-in 1.2s ease both;z-index:-3}
.vp-bg.vp-old{animation:vp-drift 48s ease-in-out infinite alternate,vp-out 1.2s ease both;z-index:-4}
.vp-shade{position:absolute;inset:0;z-index:-2;background:radial-gradient(120% 90% at 70% 40%,rgba(var(--vp-accent-rgb),.10),rgba(0,0,0,.5)),linear-gradient(180deg,rgba(var(--vp-accent-rgb),.22),rgba(0,0,0,.08) 28%,rgba(0,0,0,.6))}
.vp-backdrop-host{display:none;position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none;background:#0b0f10;--vp-blur:46px;--vp-accent-rgb:255,138,61}
body.vp-immersive-on .vp-backdrop-host{display:block}
@keyframes vp-drift{from{transform:scale(1.15) translate3d(-1.5%,-1%,0)}to{transform:scale(1.25) translate3d(1.5%,1%,0)}}
@keyframes vp-in{from{opacity:0}to{opacity:1}}
@keyframes vp-out{from{opacity:1}to{opacity:0}}
.vp-ghost{position:absolute;top:10px;left:50%;transform:translateX(-50%);font-size:min(17vw,190px);font-weight:200;line-height:1;letter-spacing:.03em;color:transparent;-webkit-text-stroke:2px rgba(var(--vp-accent-rgb),.55);opacity:.7;pointer-events:none;font-variant-numeric:tabular-nums;z-index:-1;user-select:none}
.vp-stage{position:absolute;inset:0;display:grid;grid-template-columns:minmax(190px,22%) minmax(230px,28%) minmax(0,1fr);gap:28px;padding:34px 30px 112px}
.vp-stage>*{min-width:0}
.vp-stage.vp-noqueue{grid-template-columns:minmax(230px,34%) minmax(0,1fr)}
.vp-stage.vp-noqueue>.vp-queue{display:none}
.vp-stage.vp-tiny{grid-template-columns:minmax(0,1fr)}
.vp-stage.vp-tiny>.vp-card{display:none}
.vp-stage.vp-flowview{grid-template-columns:minmax(190px,22%) minmax(0,1fr)}
.vp-stage.vp-flowview.vp-noqueue,.vp-stage.vp-flowview.vp-tiny{grid-template-columns:minmax(0,1fr)}
.vp-queue.vp-glass{background:transparent;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
.vp-collage{display:grid;grid-template-columns:1fr 1fr;width:36px;height:36px;border-radius:8px;overflow:hidden;flex:none;background:rgba(255,255,255,.1)}
.vp-collage img{width:100%;height:100%;object-fit:cover;display:block}
.vp-queue-head .vp-btn.vp-sm{width:26px;height:26px;margin-left:auto}
.vp-clock{position:absolute;top:4px;left:50%;transform:translateX(-50%);text-align:center;pointer-events:none;user-select:none}
.vp-date{font-size:15px;font-weight:600;letter-spacing:.06em;color:rgba(var(--vp-accent-rgb),.95)}
.vp-time{font-family:'Bahnschrift','Bahnschrift SemiCondensed','Arial Narrow',sans-serif;font-stretch:75%;font-size:clamp(90px,19vh,190px);line-height:.95;font-weight:300;white-space:nowrap;background:linear-gradient(180deg,rgba(var(--vp-accent-rgb),1),rgba(var(--vp-accent-rgb),.5));-webkit-background-clip:text;background-clip:text;color:transparent;transform:scaleX(.86);transform-origin:center top}
.vp-flowwrap{position:relative;min-height:0;display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:4px;transition:opacity .35s ease}
.vp-flow{position:relative;width:100%;perspective:1300px;perspective-origin:50% 38%}
.vp-fcard{position:absolute;left:50%;top:50%;padding:10px 10px 12px;border-radius:20px;text-align:center;color:inherit;font:inherit;cursor:pointer;appearance:none;transition:transform .55s cubic-bezier(.2,.8,.2,1),opacity .4s ease;will-change:transform}
.vp-fcard img{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:12px;display:block;background:rgba(255,255,255,.06)}
.vp-fcard .vp-ft{margin-top:9px;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-fcard .vp-fa{font-size:12px;color:rgba(255,255,255,.65);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-fcard.vp-center{box-shadow:0 24px 70px rgba(0,0,0,.55)}
.vp-fcard.vp-fnow{box-shadow:0 0 0 2px rgba(var(--vp-accent-rgb),.75),0 20px 60px rgba(0,0,0,.45)}
.vp-fcard:focus-visible{outline:2px solid var(--vp-accent);outline-offset:3px}
.vp-w{display:inline-block;margin-right:.1em;opacity:.2;transform:translateY(.35em) scale(.82) rotate(var(--r,0deg));filter:blur(5px);transition:opacity .45s ease,transform .65s cubic-bezier(.34,1.56,.5,1),filter .45s ease}
.vp-w.vp-won{opacity:1;transform:none;filter:none}
.vp-wv0{font-weight:900;text-transform:uppercase;letter-spacing:.02em}
.vp-wv1{color:transparent;-webkit-text-stroke:.04em #fff;font-weight:900;text-transform:uppercase}
.vp-wv2{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:700}
.vp-wv3{font-family:'Segoe Script','Bradley Hand','Snell Roundhand','Comic Sans MS',cursive;font-weight:700;color:var(--vp-accent)}
.vp-wv4{background:var(--vp-accent);color:#0b0f10;padding:0 .22em;border-radius:.22em;font-weight:900}
.vp-wv5{background:linear-gradient(100deg,#fff,var(--vp-accent));-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;text-transform:uppercase}
.vp-kinetic .vp-line.vp-active{color:#fff;background:none;-webkit-background-clip:border-box;background-clip:border-box;filter:none;animation:none;transform:scale(1.14);text-shadow:0 4px 26px rgba(0,0,0,.5)}
.vp-stage.vp-expanded{grid-template-columns:minmax(0,1fr);padding:30px 9% 118px}
.vp-stage.vp-expanded>.vp-lyrics{text-align:center;padding:30% 12px;animation:vp-pop .7s cubic-bezier(.22,.9,.28,1)}
.vp-stage.vp-expanded .vp-line{transform-origin:center center}
@keyframes vp-pop{from{opacity:.4;transform:scale(.95)}to{opacity:1;transform:none}}
.vp-sample{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 8px;--vp-ly:15px;overflow:hidden}
.vp-sample .vp-line{display:block;margin:0;font-size:var(--vp-ly);white-space:nowrap;transform-origin:center;text-align:center}
.vp-stiles{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 10px}
.vp-stile{position:relative;height:62px;padding:0;border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.28);color:#fff;cursor:pointer}
.vp-stile.vp-sel{border-color:var(--vp-accent);box-shadow:0 0 0 1px var(--vp-accent)}
.vp-stname{position:absolute;left:8px;bottom:3px;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.6);font-family:'Segoe UI',sans-serif;font-weight:600;z-index:1}
@property --p{syntax:'<percentage>';inherits:false;initial-value:0%}
.vp-st-fisheye .vp-line{transition:transform .8s cubic-bezier(.34,1.28,.5,1),opacity .6s ease,color .5s ease;margin-bottom:.35em}
@keyframes vp-flicker{0%,18%,22%,62%,64%,100%{opacity:1}20%,63%{opacity:.55}21%{opacity:.9}}
.vp-ripple{position:absolute;left:50%;top:56%;width:420px;height:420px;margin:-210px 0 0 -210px;pointer-events:none}
.vp-ripple i{position:absolute;inset:0;border-radius:50%;border:2px solid rgba(var(--vp-accent-rgb),.65);animation:vp-ring 1.8s cubic-bezier(.2,.7,.3,1) both}
.vp-ripple i:nth-child(2){animation-delay:.28s;border-width:1px}
.vp-swap{animation:vp-swapin .85s cubic-bezier(.22,.9,.28,1) both}
.vp-rise{animation:vp-textin .7s ease both}
@keyframes vp-wave{0%,100%{translate:calc(var(--wa,.2) * -9px) calc(var(--wa,.2) * 2px)}50%{translate:calc(var(--wa,.2) * 9px) calc(var(--wa,.2) * -2px)}}
@keyframes vp-sheen{from{background-position:130% 0}to{background-position:-130% 0}}
@keyframes vp-rise{from{opacity:0;filter:blur(10px)}}
@keyframes vp-ring{from{transform:scale(.15);opacity:.8}to{transform:scale(3.4);opacity:0}}
@keyframes vp-swapin{from{opacity:0;transform:translateY(22px) scale(.92);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}
@keyframes vp-textin{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.vp-dots{display:flex;justify-content:center;gap:9px;margin-top:14px;padding-bottom:6px}
.vp-dot{width:8px;height:8px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.32);cursor:pointer;transition:transform .2s ease,background .2s ease}
.vp-dot.vp-on{background:#fff;transform:scale(1.3)}
.vp-hidden .vp-flowwrap{opacity:0;pointer-events:none}
.vp-panel{max-height:calc(100% - 160px);overflow-y:auto}
.vp-glass{background:rgba(22,28,28,.42);backdrop-filter:blur(22px) saturate(1.5);-webkit-backdrop-filter:blur(22px) saturate(1.5);border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 50px rgba(0,0,0,.35)}
.vp-queue{display:flex;flex-direction:column;min-height:0;border-radius:22px;padding:14px 10px 10px}
.vp-queue-head{display:flex;align-items:center;gap:10px;padding:2px 8px 12px}
.vp-queue-head b{display:block;font-size:15px}
.vp-queue-head span{font-size:12px;color:rgba(255,255,255,.6)}
.vp-queue-list{overflow-y:auto;min-height:0;scrollbar-width:none}
.vp-queue-list::-webkit-scrollbar{display:none}
.vp-item{display:flex;align-items:center;gap:12px;width:100%;padding:7px 18px 7px 8px;margin-bottom:6px;border:0;border-radius:999px;background:transparent;color:inherit;text-align:left;cursor:pointer}
.vp-item:hover{background:rgba(255,255,255,.08)}
.vp-item:focus-visible,.vp-btn:focus-visible,.vp-chip:focus-visible{outline:2px solid var(--vp-accent);outline-offset:2px}
.vp-item img{width:42px;height:42px;border-radius:50%;object-fit:cover;flex:none;background:rgba(255,255,255,.08)}
.vp-item .vp-t{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-item .vp-a{font-size:12px;color:rgba(255,255,255,.58);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-item>div{min-width:0}
.vp-item.vp-now{background:linear-gradient(100deg,rgba(var(--vp-accent-rgb),.40),rgba(var(--vp-accent-rgb),.10));box-shadow:0 10px 30px rgba(var(--vp-accent-rgb),.26),inset 0 1px 0 rgba(255,255,255,.14);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.vp-item.vp-now .vp-t{color:var(--vp-accent)}
.vp-card{align-self:center;border-radius:26px;padding:20px 20px 22px;text-align:center}
.vp-art{width:100%;aspect-ratio:1/1;border-radius:18px;object-fit:cover;display:block;box-shadow:0 14px 40px rgba(0,0,0,.5);background:rgba(255,255,255,.06)}
.vp-title{margin:18px 0 4px;font-size:24px;font-weight:800;line-height:1.15}
.vp-artist{font-size:15px;color:rgba(255,255,255,.66)}
.vp-chip{margin:16px auto 0;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:rgba(255,255,255,.8);font-size:12px;cursor:default}
.vp-lyrics{position:relative;min-height:0;min-width:0;overflow-x:hidden;overflow-wrap:anywhere;overflow-y:auto;scrollbar-width:none;padding:34% 12px;-webkit-mask-image:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent);mask-image:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent)}
.vp-lyrics::-webkit-scrollbar{display:none}
.vp-line{margin:0 0 .5em;font-size:var(--vp-ly,36px);font-weight:800;line-height:1.14;letter-spacing:-.01em;color:rgba(255,255,255,.34);cursor:pointer;transition:color .6s ease,transform .9s cubic-bezier(.34,1.28,.5,1),opacity .7s ease,filter .6s ease;transition-delay:calc(var(--d,0) * 26ms);transform-origin:left center;transform:scale(.94);text-shadow:0 2px 18px rgba(0,0,0,.35);animation:vp-wave 7s ease-in-out infinite,vp-rise .9s ease backwards;animation-delay:calc(var(--i,0) * -.55s),calc(var(--i,0) * 28ms)}
.vp-line:hover{color:rgba(255,255,255,.7)}
.vp-line.vp-active{color:transparent;transform:scale(1);text-shadow:none;background:linear-gradient(100deg,#fff 0%,#fff 38%,rgba(var(--vp-accent-rgb),1) 50%,#fff 62%,#fff 100%);background-size:260% 100%;-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 16px rgba(var(--vp-accent-rgb),.5));animation:vp-wave 7s ease-in-out infinite,vp-sheen 5s linear infinite;animation-delay:calc(var(--i,0) * -.55s),0s}
.vp-item{transition:transform .65s cubic-bezier(.22,.9,.28,1),opacity .4s ease,background .35s ease,box-shadow .45s ease}
.vp-empty{align-self:center;justify-self:center;font-size:20px;font-weight:700;color:rgba(255,255,255,.5);text-align:center;max-width:22ch}
.vp-bar{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:min(820px,94%);display:flex;align-items:center;gap:12px;padding:9px 18px;border-radius:999px;background:rgba(28,28,30,.55);backdrop-filter:blur(26px) saturate(1.6);-webkit-backdrop-filter:blur(26px) saturate(1.6);border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 40px rgba(0,0,0,.4)}
.vp-btn{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:rgba(255,255,255,.82);cursor:pointer;flex:none}
.vp-btn:hover{color:#fff;background:rgba(255,255,255,.1)}
.vp-btn.vp-on{color:var(--vp-accent)}
.vp-btn.vp-main{width:40px;height:40px;background:rgba(255,255,255,.16);color:#fff}
.vp-mini{display:flex;align-items:center;gap:10px;min-width:0;flex:1}
.vp-mini img{width:38px;height:38px;border-radius:6px;object-fit:cover}
.vp-mini .vp-meta{min-width:0;flex:1}
.vp-mini .vp-mt{font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-mini .vp-ma{font-size:12px;color:rgba(255,255,255,.62);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vp-seek{position:relative;height:4px;margin-top:5px;border-radius:2px;background:rgba(255,255,255,.2);cursor:pointer}
.vp-seek:before{content:"";position:absolute;inset:-7px 0}
.vp-seek i{position:absolute;left:0;top:0;bottom:0;border-radius:2px;background:var(--vp-accent)}
.vp-vol{width:70px;accent-color:var(--vp-accent)}
.vp-sleep{font-size:11px;font-weight:700;color:var(--vp-accent);min-width:34px;text-align:left}
.vp-float{position:absolute;right:30px;bottom:92px;display:flex;gap:8px;z-index:2}
.vp-float .vp-btn{background:rgba(28,28,30,.55);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.12)}
.vp-eye{position:absolute;left:30px;bottom:92px;z-index:2}
.vp-eye .vp-btn{background:rgba(28,28,30,.55);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.12)}
.vp-hidden .vp-stage>.vp-queue,.vp-hidden .vp-stage>.vp-card,.vp-hidden .vp-bar,.vp-hidden .vp-float,.vp-hidden .vp-flowwrap{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .35s ease,visibility 0s linear .35s}
.vp-hidden .vp-queue *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
.vp-queue,.vp-card,.vp-bar,.vp-float{transition:opacity .35s ease}
.vp-panel{position:absolute;right:30px;bottom:140px;width:292px;padding:16px;border-radius:20px;z-index:3;font-size:13px}
.vp-panel h4{margin:0 0 10px;font-size:14px}
.vp-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0}
.vp-swatches{display:flex;gap:8px;flex-wrap:wrap}
.vp-sw{width:26px;height:26px;border-radius:50%;border:2px solid transparent;cursor:pointer}
.vp-sw.vp-sel{border-color:#fff}
.vp-panel input[type=range]{accent-color:var(--vp-accent);width:130px}
.vp-seg{display:flex;gap:4px}
.vp-seg button{padding:4px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:transparent;color:inherit;cursor:pointer}
.vp-seg button.vp-on{background:var(--vp-accent);color:#000;border-color:transparent;font-weight:700}
/* full-window mode: transparent Spotify chrome, no sidebars, no player bar */
body.vp-immersive-on,body.vp-immersive-on #main,body.vp-immersive-on .Root,body.vp-immersive-on .Root__top-container,body.vp-immersive-on .Root__main-view,body.vp-immersive-on .Root__globalNav,body.vp-immersive-on .main-view-container,body.vp-immersive-on .main-view-container__scroll-node-child,body.vp-immersive-on .main-topBar-container,body.vp-immersive-on .main-topBar-background,body.vp-immersive-on .main-topBar-overlay{background:transparent!important;background-color:transparent!important}
body.vp-immersive-on #main{position:relative;z-index:1}
body.vp-immersive-on .Root__nav-bar,body.vp-immersive-on #Desktop_LeftSidebar_Id,body.vp-immersive-on .Root__right-sidebar,body.vp-immersive-on #Desktop_PanelContainer_Id,body.vp-immersive-on .Root__now-playing-bar{display:none!important}
body.vp-immersive-on .Root__top-container{--left-sidebar-width:0px!important;--right-sidebar-width:0px!important}
/* top bar: search box, home button, history buttons, avatar... all see-through (Clear) or frosted (Glass) */
body.vp-immersive-on .Root__globalNav *:not(img):not(svg):not(path):not(circle){background-color:transparent!important;background-image:none!important;box-shadow:none!important}
body.vp-immersive-on .Root__globalNav :is([data-testid="home-button"],[data-testid="search-input"],.main-globalNav-searchContainer,[role="search"]){border:1px solid rgba(255,255,255,.16)!important;border-radius:999px}
body.vp-immersive-on .Root__globalNav input{color:#fff}
body.vp-immersive-on .Root__globalNav input::placeholder{color:rgba(255,255,255,.62)}
body.vp-immersive-on.vp-chrome-glass .Root__globalNav :is(button,[data-testid="home-button"],.main-globalNav-searchContainer,[role="search"]){background-color:rgba(255,255,255,.09)!important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
body.vp-immersive-on :is(.main-contextMenu-menu,[role="menu"]){background-color:rgba(24,24,26,.55)!important;-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4)}

.vp-lockwrap{position:relative;display:inline-flex;align-items:center;justify-content:center}
.vp-locked{opacity:.55;filter:blur(1.2px);cursor:not-allowed!important;pointer-events:none}
.vp-lockov{position:absolute;inset:-5px;border-radius:14px;background:rgba(10,10,12,.22);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);pointer-events:none}
.vp-lockcap{display:inline-block;padding:5px 10px;border-radius:999px;background:rgba(6,6,8,.9);color:#fff;font-size:11px;font-weight:700;white-space:nowrap;pointer-events:none;letter-spacing:.01em}
.vp-lockov .vp-lockcap{position:absolute;bottom:calc(100% + 10px);left:50%;transform:translateX(-50%)}
.vp-lockrow .vp-lockcap{padding:3px 9px;background:rgba(255,255,255,.12);color:rgba(255,255,255,.85);opacity:1}
.vp-locked{opacity:.85!important;filter:blur(.3px)!important}
.vp-lockov{inset:-4px;background:rgba(10,10,12,.16);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);border:1px solid rgba(255,255,255,.22)}
.vp-lockov .vp-lockcap{opacity:0;transition:opacity .18s ease}
.vp-lockwrap:hover .vp-lockcap{opacity:1}
.vp-lockbadge{position:absolute;right:-5px;bottom:-5px;width:17px;height:17px;border-radius:50%;background:rgba(6,6,8,.92);display:flex;align-items:center;justify-content:center;color:#fff;border:1px solid rgba(255,255,255,.3);pointer-events:none}
.vp-lockwrap:hover .vp-locked{opacity:1!important}
.vp-lockedtile{cursor:not-allowed;background:rgba(0,0,0,.4);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.vp-lockedtile .vp-stname{opacity:.9}
.vp-lockedtile .vp-lockcap{position:absolute;top:5px;right:5px;font-size:9px;padding:2px 6px;opacity:1}
`;

    function ensureStyle() {
        if (document.getElementById('vp-style')) return;
        const s = document.createElement('style');
        s.id = 'vp-style';
        s.textContent = CSS;
        document.head.appendChild(s);
    }

    // ------------------------------------------------------------------ helpers
    function fmt(ms) {
        const s = Math.max(0, Math.floor((ms || 0) / 1000));
        return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }

    function hexToRgb(hex) {
        const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
        if (!m) return null;
        const n = parseInt(m[1], 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    // make sure an album colour is bright enough to read on a dark glass background
    function lift(rgb) {
        const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
        if (lum >= 120) return rgb;
        const t = Math.min(0.6, (120 - lum) / 160 + 0.25);
        return rgb.map((c) => Math.round(c + (255 - c) * t));
    }

    function toImageUrl(u) {
        if (!u) return '';
        if (u.indexOf('spotify:image:') === 0) return 'https://i.scdn.co/image/' + u.slice('spotify:image:'.length);
        return u;
    }

    function bestImage(list) {
        if (!list || !list.length) return '';
        const sorted = list.slice().sort((a, b) => (b.width || 0) - (a.width || 0));
        return toImageUrl(sorted[0].url);
    }

    function readTrack() {
        const d = Spicetify.Player.data || {};
        const item = d.item || d.track || null;
        if (!item || !item.uri) return null;
        const meta = item.metadata || {};
        const artists = (item.artists || []).map((a) => a.name).filter(Boolean).join(', ');
        const cover = bestImage(item.album && item.album.images) || bestImage(item.images)
            || toImageUrl(meta.image_xlarge_url || meta.image_large_url || meta.image_url);
        return {
            uri: item.uri,
            title: item.name || meta.title || '',
            artist: artists || meta.artist_name || '',
            album: (item.album && item.album.name) || meta.album_title || '',
            cover: cover,
        };
    }

    function readQueue() {
        const q = Spicetify.Queue || {};
        const out = [];
        (q.nextTracks || []).forEach((t) => {
            const ct = t.contextTrack || {};
            const uri = ct.uri || '';
            if (!uri || uri.indexOf('delimiter') !== -1) return;
            const m = ct.metadata || {};
            out.push({
                uri: uri,
                title: m.title || '',
                artist: m.artist_name || '',
                cover: toImageUrl(m.image_xlarge_url || m.image_large_url || m.image_url || m.image_small_url),
            });
        });
        return out.slice(0, 40);
    }

    function readPrev() {
        const q = Spicetify.Queue || {};
        const out = [];
        (q.prevTracks || []).forEach((t) => {
            const ct = t.contextTrack || {};
            const uri = ct.uri || '';
            if (!uri || uri.indexOf('delimiter') !== -1) return;
            const m = ct.metadata || {};
            out.push({ uri: uri, title: m.title || '', artist: m.artist_name || '', cover: toImageUrl(m.image_xlarge_url || m.image_large_url || m.image_url || m.image_small_url) });
        });
        return out.slice(-4);
    }

    async function fetchLyrics(track) {
        const id = (track.uri || '').split(':')[2];
        if (!id) return null;
        const base = 'https://spclient.wg.spotify.com/color-lyrics/v2/track/' + id;
        const imageId = (track.cover || '').split('/').pop();
        const attempts = [];
        if (imageId) attempts.push(base + '/image/spotify:image:' + imageId);
        attempts.push(base);
        for (let i = 0; i < attempts.length; i++) {
            try {
                const body = await Spicetify.CosmosAsync.get(attempts[i] + '?format=json&vocalRemoval=false&market=from_token');
                const l = body && body.lyrics;
                if (l && l.lines && l.lines.length) {
                    return {
                        synced: l.syncType === 'LINE_SYNCED',
                        lines: l.lines.map((x) => ({ t: Number(x.startTimeMs) || 0, text: (x.words || '').trim() || '\u266A' })),
                    };
                }
            } catch (e) { /* try next endpoint */ }
        }
        return null;
    }


    // spring-driven scrolling: keeps flowing even when the target changes mid-motion (feels like water)
    function springTo(box, target, st) {
        st.target = target;
        if (st.raf) return;
        st.pos = box.scrollTop;
        let last = performance.now();
        const step = (t) => {
            const dt = Math.min(0.05, (t - last) / 1000);
            last = t;
            const k = 46;
            const c = 2 * 0.86 * Math.sqrt(k);
            st.vel += (k * (st.target - st.pos) - c * st.vel) * dt;
            st.pos += st.vel * dt;
            box.scrollTop = st.pos;
            if (Math.abs(st.target - st.pos) < 0.4 && Math.abs(st.vel) < 5) { box.scrollTop = st.target; st.vel = 0; st.raf = 0; return; }
            st.raf = requestAnimationFrame(step);
        };
        st.raf = requestAnimationFrame(step);
    }

    // ---- kinetic typography: every word gets its own look and pops in as it is sung
    function hashStr(str) {
        let hs = 0;
        for (let i = 0; i < str.length; i++) hs = (hs * 31 + str.charCodeAt(i)) >>> 0;
        return hs;
    }
    function wordTimes(line, nextT) {
        const words = String(line.text || '').split(/\s+/).filter(Boolean);
        const dur = Math.max(700, Math.min(8000, (nextT || line.t + 3000) - line.t));
        const total = words.reduce((a, w) => a + w.length + 1, 0) || 1;
        let acc = 0;
        return words.map((w) => { const st = line.t + dur * 0.92 * (acc / total); acc += w.length + 1; return { w: w, st: st }; });
    }
    function kineticWords(line, nextT, posMs) {
        const out = [];
        wordTimes(line, nextT).forEach((o, k) => {
            const hs = hashStr(o.w.toLowerCase().replace(/[^a-z0-9']/g, ''));
            out.push(h('span', { key: k, className: 'vp-w vp-wv' + (hs % 6) + (posMs >= o.st - 30 ? ' vp-won' : ''), style: { '--r': (((hs >> 3) % 13) - 6) + 'deg' } }, o.w));
            out.push(' ');
        });
        return out;
    }

    // Free lyric styles: Water, Kinetic, Fisheye, Neon. The others are shown as locked tiles.
    const LYRIC_STYLES = [
        { id: 'water', name: 'Water' }, { id: 'kinetic', name: 'Kinetic' }, { id: 'fisheye', name: 'Fisheye' }, { id: 'neon', name: 'Neon' }, { id: 'bold', name: 'Bold' },
    ];
    const LOCKED_STYLE_NAMES = ['Spread', 'Karaoke', 'Typewriter', 'Echo', 'Glitch', 'Cinema'];
    function activeKids(style, line, nextT, posMs) {
        if (style === 'kinetic') return kineticWords(line, nextT, posMs);
        return line.text;
    }
    function fisheyeStyle(d) {
        const g = Math.exp(-(d * d) / 4.5);
        return { transform: 'scale(' + (0.58 + 0.58 * g).toFixed(3) + ')', opacity: Math.max(0.18, 0.22 + 0.78 * Math.exp(-(d * d) / 7)) };
    }
    // what each premium item is, shown on hover
    const LOCK_INFO = {
        'Add song to playlist': 'Add the song that is playing to one of your playlists in one click.',
        'Pop-out player': 'A small always-on-top mini player with controls, the current lyric line and a progress bar.',
        'Music video background': 'Plays the official music video behind the player, kept in sync with the song.',
        'Top bar buttons': 'Glass style for the top bar buttons and menus (frosted instead of see-through).',
        'Spread': 'Letters spread wide on the line being sung.',
        'Karaoke': 'A colour wipe moves across each line as it is sung.',
        'Typewriter': 'The line types itself out letter by letter.',
        'Echo': 'Outline copies ripple outwards from the line being sung.',
        'Glitch': 'A colour-split glitch effect on the line being sung.',
        'Cinema': 'One subtitle at a time between letterbox bars.',
        'Move lyrics': 'Drag the lyrics anywhere on screen, with snap or free placement.',
        'Lyric dragging': 'Drag the lyrics anywhere on screen, with snap or free placement.',
        'Lyric position': 'Reset the dragged lyrics back to their normal place.',
        'Lyrics in Cover flow': 'A karaoke-style lyric strip under the cover flow carousel.',
        'Curve lyrics': 'Bends the lyrics into a curved wheel that follows the line being sung.',
        'Curve queue': 'Bends the queue list into a curved wheel.',
        'Curve lyrics and queue': 'Turns on the curved wheel for both the lyrics and the queue.',
    };
    function lockCap(text) { return h('span', { className: 'vp-lockcap' }, text || 'Premium 1.99$'); }
    function lockBtn(label, iconName) {
        const info = LOCK_INFO[label] || '';
        return h('span', { className: 'vp-lockwrap', title: label + ': ' + info + ' (Premium, 1.99 dollars)' },
            h('button', { className: 'vp-btn vp-locked', tabIndex: -1, 'aria-label': label + ' - premium feature, 1.99 dollars. ' + info, 'aria-disabled': true }, icon(iconName)),
            h('span', { className: 'vp-lockov', 'aria-hidden': 'true' },
                h('span', { className: 'vp-lockbadge' }, icon('lock', 10)),
                lockCap(label + ' - Premium 1.99$')));
    }
    function lockRow(label) {
        return h('div', { className: 'vp-row vp-lockrow', title: label + ': ' + (LOCK_INFO[label] || '') + ' (Premium, 1.99 dollars)' },
            h('span', null, label), lockCap('Premium 1.99$'));
    }
    function StylePicker(props) {
        const [t, setT] = useState(0);
        useEffect(() => {
            const id = setInterval(() => setT((x) => (x + 120) % 4800), 120);
            return () => clearInterval(id);
        }, []);
        const line = { t: 0, text: 'Feel the light' };
        const free = LYRIC_STYLES.map((st) => {
            let inner;
            if (st.id === 'fisheye') {
                inner = ['Late night', 'Feel the light', 'Rise again'].map((tx, i) => h('span', { key: i, className: 'vp-line' + (i === 1 ? ' vp-active' : ''), 'data-t': tx, style: Object.assign({ '--i': i, fontSize: '11px' }, fisheyeStyle(i - 1)) }, tx));
            } else {
                inner = h('span', { className: 'vp-line vp-active', 'data-t': line.text, style: { '--i': 0 } }, activeKids(st.id, line, 4000, t));
            }
            return h('button', { key: st.id, className: 'vp-stile' + (props.value === st.id ? ' vp-sel' : ''), onClick: () => props.onPick(st.id), 'aria-label': st.name + ' lyric style', 'aria-pressed': props.value === st.id },
                h('span', { className: 'vp-sample vp-st vp-st-' + st.id + (st.id === 'kinetic' ? ' vp-kinetic' : '') }, inner),
                h('span', { className: 'vp-stname' }, st.name));
        });
        const locked = LOCKED_STYLE_NAMES.map((nm) => h('button', { key: 'locked-' + nm, className: 'vp-stile vp-lockedtile', 'aria-disabled': true, tabIndex: -1, title: nm + ': ' + LOCK_INFO[nm] + ' (Premium, 1.99 dollars)', 'aria-label': nm + ' lyric style (premium feature, 1.99 dollars)' },
            h('span', { className: 'vp-stname' }, nm), lockCap('Premium 1.99$')));
        return h('div', { className: 'vp-stiles', role: 'group', 'aria-label': 'Lyric style' }, free.concat(locked));
    }

    function keyedList(list) {
        const seen = {};
        return list.map((x) => { seen[x.uri] = (seen[x.uri] || 0) + 1; return Object.assign({}, x, { fk: x.uri + '#' + seen[x.uri] }); });
    }
    function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    // nine snap anchors (as element centres, viewport coordinates) for an element w x h inside rect rr
    function snapPoints(rr, w, hh) {
        const padX = 24; const topPad = 72; const botPad = 128;
        const availW = rr.width - 2 * padX;
        const availH = rr.height - topPad - botPad;
        const xs = w >= availW ? [rr.left + rr.width / 2] : [rr.left + padX + w / 2, rr.left + rr.width / 2, rr.right - padX - w / 2];
        const ys = hh >= availH ? [rr.top + topPad + availH / 2] : [rr.top + topPad + hh / 2, rr.top + topPad + availH / 2, rr.bottom - botPad - hh / 2];
        const pts = [];
        ys.forEach((y) => xs.forEach((x) => pts.push({ x: x, y: y })));
        return pts;
    }

    // cover-flow card placement: centre card is flat and large, neighbours tilt away in 3D
    function flowStyle(o, w) {
        const ao = Math.abs(o);
        const sg = o === 0 ? 0 : (o < 0 ? -1 : 1);
        const x = o === 0 ? 0 : sg * (w * 0.66 + (ao - 1) * w * 0.34);
        const ry = sg * 52;
        const z = o === 0 ? 70 : -ao * 55;
        const sc = o === 0 ? 1.12 : Math.max(0.7, 0.9 - (ao - 1) * 0.06);
        return {
            width: w + 'px',
            marginTop: '-' + Math.round(w * 0.64) + 'px',
            marginLeft: '-' + Math.round(w / 2) + 'px',
            transform: 'translateX(' + x.toFixed(1) + 'px) translateZ(' + z + 'px) rotateY(' + ry + 'deg) scale(' + sc.toFixed(3) + ')',
            opacity: ao > 4 ? 0 : 1 - Math.max(0, ao - 2) * 0.3,
            zIndex: 100 - ao,
            pointerEvents: ao > 4 ? 'none' : 'auto',
        };
    }

    // ------------------------------------------------------------------ component
    function VibePlayer() {
        const [settings, setSettings] = useState(loadSettings);
        const [track, setTrack] = useState(null);
        const [queue, setQueue] = useState([]);
        const [lyrics, setLyrics] = useState({ state: 'idle', data: null });
        const [pos, setPos] = useState(0);
        const [dur, setDur] = useState(0);
        const [playing, setPlaying] = useState(false);
        const [liked, setLiked] = useState(false);
        const [shuffle, setShuffle] = useState(false);
        const [repeat, setRepeat] = useState(0);
        const [vol, setVol] = useState(0.5);
        const [layers, setLayers] = useState([]);
        const [albumColor, setAlbumColor] = useState(null);
        const [hidden, setHidden] = useState(false);
        const [panel, setPanel] = useState(false);
        const [sleepEnd, setSleepEnd] = useState(0);
        const [sleepLeft, setSleepLeft] = useState(0);
        const lyricsRef = useRef(null);
        const lineRefs = useRef([]);
        const sleepTimer = useRef(null);
        const rootRef = useRef(null);
        const [size, setSize] = useState({ w: 1200, h: 700 });
        const [host, setHost] = useState(null);
        const [focus, setFocus] = useState(0);
        const [prevQ, setPrevQ] = useState([]);
        const scrollSt = useRef({ raf: 0, target: 0, vel: 0, pos: 0 });
        const queueListRef = useRef(null);
        const flipPos = useRef({});
        const dragRef = useRef(null);
        const suppressClick = useRef(false);
        const settingsRef = useRef(null);
        const [now, setNow] = useState(Date.now());

        const focusBoundsRef = useRef({ min: 0, max: 0 });
        const focusRef = useRef(0);
        const activateRef = useRef(null);
        const wheelTs = useRef(0);

        settingsRef.current = settings;

        const update = (patch) => {
            setSettings((prev) => {
                const next = Object.assign({}, prev, patch);
                try { localStorage.setItem(STORE, JSON.stringify(next)); } catch (e) { /* ignore */ }
                return next;
            });
        };

        useEffect(() => { ensureStyle(); }, []);

        // full-window backdrop host (sits behind Spotify's own, now transparent, top bar)
        useEffect(() => {
            const el = document.createElement('div');
            el.className = 'vp-backdrop-host';
            document.body.appendChild(el);
            setHost(el);
            return () => { if (el.parentNode) el.parentNode.removeChild(el); };
        }, []);

        // keep the player exactly as tall/wide as the space Spotify gives it
        useEffect(() => {
            const measure = () => {
                const el = rootRef.current;
                if (!el) return;
                const r = el.getBoundingClientRect();
                const w = Math.round(r.width);
                const hh = Math.max(480, Math.round(window.innerHeight - r.top - (settings.immersive ? 6 : 96)));
                setSize((p) => (p.w === w && p.h === hh ? p : { w: w, h: hh }));
            };
            measure();
            const timers = [setTimeout(measure, 250), setTimeout(measure, 900)];
            window.addEventListener('resize', measure);
            let ro = null;
            if (window.ResizeObserver && rootRef.current && rootRef.current.parentElement) {
                ro = new ResizeObserver(measure);
                ro.observe(rootRef.current.parentElement);
            }
            return () => {
                timers.forEach(clearTimeout);
                window.removeEventListener('resize', measure);
                if (ro) ro.disconnect();
            };
        }, [settings.immersive]);

        useEffect(() => {
            const onKey = (e) => {
                if (e.key === 'Escape' && settingsRef.current && settingsRef.current.expanded) update({ expanded: false });
            };
            window.addEventListener('keydown', onKey);
            return () => window.removeEventListener('keydown', onKey);
        }, []);

        useEffect(() => {
            document.body.classList.toggle('vp-chrome-glass', settings.chrome === 'glass');
            return () => document.body.classList.remove('vp-chrome-glass');
        }, [settings.chrome]);

        // hide Spotify's own now-playing bar while the immersive layout is on
        useEffect(() => {
            document.body.classList.toggle('vp-immersive-on', !!settings.immersive);
            return () => document.body.classList.remove('vp-immersive-on');
        }, [settings.immersive]);

        const refresh = useCallback(() => {
            const t = readTrack();
            setTrack(t);
            setQueue(readQueue());
            setPrevQ(readPrev());
            setDur(Spicetify.Player.getDuration() || 0);
        }, []);

        useEffect(() => {
            let timer = null;
            const onChange = () => { clearTimeout(timer); timer = setTimeout(refresh, 400); };
            Spicetify.Player.addEventListener('songchange', onChange);
            refresh();
            const poll = setInterval(() => { setQueue(readQueue()); setPrevQ(readPrev()); }, 3000);
            return () => {
                clearTimeout(timer);
                clearInterval(poll);
                Spicetify.Player.removeEventListener('songchange', onChange);
            };
        }, [refresh]);

        // playback state ticker
        useEffect(() => {
            const id = setInterval(() => {
                const P = Spicetify.Player;
                setNow(Date.now());
                setPos(P.getProgress() || 0);
                setPlaying(!!P.isPlaying());
                setLiked(!!P.getHeart());
                setShuffle(!!P.getShuffle());
                setRepeat(P.getRepeat() || 0);
                setVol(typeof P.getVolume === 'function' ? P.getVolume() : 0.5);
                const d = P.getDuration();
                if (d) setDur(d);
            }, 120);
            return () => clearInterval(id);
        }, []);

        // cover flow follows the playing song; arrow keys / Enter browse it
        useEffect(() => { setFocus(0); }, [track && track.uri]);

        useEffect(() => {
            if (settings.view !== 'flow') return undefined;
            const onKey = (e) => {
                const t = e.target;
                if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
                if (e.key === 'ArrowRight') { setFocus((f) => Math.min(focusBoundsRef.current.max, f + 1)); e.preventDefault(); }
                else if (e.key === 'ArrowLeft') { setFocus((f) => Math.max(focusBoundsRef.current.min, f - 1)); e.preventDefault(); }
                else if (e.key === 'Enter' && activateRef.current) { activateRef.current(focusRef.current); }
            };
            window.addEventListener('keydown', onKey);
            return () => window.removeEventListener('keydown', onKey);
        }, [settings.view]);

        // backdrop cross-fade between covers
        useEffect(() => {
            if (!track || !track.cover) return undefined;
            setLayers((prev) => {
                if (prev.length && prev[prev.length - 1].url === track.cover) return prev;
                return prev.concat([{ url: track.cover, key: track.uri + ':' + Date.now() }]).slice(-2);
            });
            const t = setTimeout(() => setLayers((prev) => prev.slice(-1)), 1400);
            return () => clearTimeout(t);
        }, [track && track.cover]);

        // album colour
        useEffect(() => {
            let alive = true;
            setAlbumColor(null);
            if (!track || !settings.albumColors || typeof Spicetify.colorExtractor !== 'function') return undefined;
            Promise.resolve(Spicetify.colorExtractor(track.uri)).then((c) => {
                if (!alive || !c) return;
                const rgb = hexToRgb(c.VIBRANT || c.PROMINENT || c.LIGHT_VIBRANT || c.DESATURATED);
                if (rgb) setAlbumColor(lift(rgb));
            }).catch(() => {});
            return () => { alive = false; };
        }, [track && track.uri, settings.albumColors]);

        // lyrics
        useEffect(() => {
            let alive = true;
            lineRefs.current = [];
            if (!track) { setLyrics({ state: 'idle', data: null }); return undefined; }
            setLyrics({ state: 'loading', data: null });
            fetchLyrics(track).then((data) => {
                if (!alive) return;
                setLyrics(data ? { state: 'ok', data: data } : { state: 'none', data: null });
            });
            return () => { alive = false; };
        }, [track && track.uri]);

        // sleep timer
        useEffect(() => {
            if (!sleepEnd) { setSleepLeft(0); return undefined; }
            const id = setInterval(() => {
                const left = sleepEnd - Date.now();
                if (left <= 0) {
                    clearInterval(id);
                    Spicetify.Player.pause();
                    setSleepEnd(0);
                    Spicetify.showNotification('Vibe Player: sleep timer finished - playback paused');
                } else setSleepLeft(left);
            }, 1000);
            return () => clearInterval(id);
        }, [sleepEnd]);

        const cycleSleep = () => {
            const steps = [15, 30, 60];
            if (!sleepEnd) { setSleepEnd(Date.now() + steps[0] * 60000); return; }
            const mins = Math.round((sleepEnd - Date.now()) / 60000);
            const idx = steps.findIndex((s) => s >= mins);
            if (idx === -1 || idx === steps.length - 1) setSleepEnd(0);
            else setSleepEnd(Date.now() + steps[idx + 1] * 60000);
        };

        // active lyric line
        let activeIdx = -1;
        const ly = lyrics.state === 'ok' ? lyrics.data : null;
        if (ly && ly.synced) {
            for (let i = 0; i < ly.lines.length; i++) { if (ly.lines[i].t <= pos + 260) activeIdx = i; else break; }
        }

        useEffect(() => {
            const box = lyricsRef.current;
            const el = lineRefs.current[activeIdx];
            if (!box || !el) return;
            const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const target = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
            if (reduce) { box.scrollTop = target; return; }
            springTo(box, target, scrollSt.current);
        }, [activeIdx, lyrics.state]);

        useEffect(() => () => { if (scrollSt.current.raf) cancelAnimationFrame(scrollSt.current.raf); }, []);


        // colours
        const theme = THEMES[settings.theme] || THEMES.aurora;
        const accentRgb = albumColor || hexToRgb(theme.accent) || [255, 138, 61];
        const accentCss = 'rgb(' + accentRgb.join(',') + ')';
        const accentRgbStr = accentRgb.join(',');
        const factor = settings.lyricSize === 's' ? 0.72 : (settings.lyricSize === 'l' ? 1.3 : 1);
        const lyPx = Math.round(Math.max(20, Math.min(46, size.w / 42)) * factor * (settings.expanded ? 1.35 : 1));
        const rootStyle = { '--vp-accent': accentCss, '--vp-accent-rgb': accentRgbStr, '--vp-blur': settings.blur + 'px', '--vp-ly': lyPx + 'px', height: size.h + 'px' };

        // the backdrop host needs the same colours as the player
        useEffect(() => {
            if (!host) return;
            host.style.setProperty('--vp-blur', settings.blur + 'px');
            host.style.setProperty('--vp-accent-rgb', accentRgbStr);
        }, [host, settings.blur, accentRgbStr]);

        const compact = size.w < 980;
        const tiny = size.w < 700;

        const P = Spicetify.Player;
        const seekTo = (e) => {
            const r = e.currentTarget.getBoundingClientRect();
            P.seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur);
        };
        const skipTo = (index) => {
            // queue order is preserved by stepping forward, so shuffle/context behave normally
            let n = index + 1;
            const step = () => { if (n-- > 0) { P.next(); setTimeout(step, 140); } };
            step();
        };

        // ---- queue rows glide to their new place when the song changes (FLIP)
        const mapQ0 = (q) => ({ uri: q.uri, title: q.title, artist: q.artist, cover: q.cover, now: false });
        const qItems = keyedList(track ? [{ uri: track.uri, title: track.title, artist: track.artist, cover: track.cover, now: true }].concat(queue.map(mapQ0)) : []);
        const qSig = qItems.map((q) => q.fk).join('|');
        useLayoutEffect(() => {
            const list = queueListRef.current;
            if (!list) return;
            const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const next = {};
            const els = list.querySelectorAll('[data-fk]');
            for (let i = 0; i < els.length; i++) {
                const el = els[i];
                const k = el.getAttribute('data-fk');
                const top = el.offsetTop;
                next[k] = top;
                const was = flipPos.current[k];
                if (!reduce && was !== undefined && was !== top) {
                    const orig = el.style.transform;
                    el.style.transition = 'none';
                    el.style.transform = 'translateY(' + (was - top) + 'px) ' + orig;
                    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = ''; el.style.transform = orig; }));
                }
            }
            flipPos.current = next;
        }, [qSig]);

        const mvLy = { cls: '', style: undefined, down: undefined };
        const mvFl = mvLy;

        // ---------------- render pieces
        const bg = layers.map((l, i) => h('div', {
            key: l.key,
            className: 'vp-bg' + (i < layers.length - 1 ? ' vp-old' : ''),
            style: { backgroundImage: 'url("' + l.url + '")' },
        }));

        const mapQ = (q) => ({ uri: q.uri, title: q.title, artist: q.artist, cover: q.cover, now: false });
        const prevItems = prevQ.slice(-4).map(mapQ);
        const nowIdx = track ? prevItems.length : 0;
        const rawItems = track
            ? prevItems.concat([{ uri: track.uri, title: track.title, artist: track.artist, cover: track.cover, now: true }], queue.slice(0, 14).map(mapQ))
            : [];
        const items = keyedList(rawItems);
        const fi = Math.max(0, Math.min(items.length - 1, nowIdx + focus));
        const goBack = (n) => {
            if ((P.getProgress() || 0) > 3000) P.seek(0);
            let c = n;
            const step = () => { if (c-- > 0) { P.back(); setTimeout(step, 220); } };
            setTimeout(step, 140);
        };
        const activate = (i) => {
            if (i !== fi) { setFocus(i - nowIdx); return; }
            if (i === nowIdx) P.togglePlay();
            else if (i > nowIdx) skipTo(i - nowIdx - 1);
            else goBack(nowIdx - i);
        };
        focusBoundsRef.current = { min: -nowIdx, max: Math.max(0, items.length - 1 - nowIdx) };
        focusRef.current = fi;
        activateRef.current = activate;

        const flowCols = settings.showQueue && !compact ? 0.74 : 0.92;
        const flowH = Math.max(230, Math.min(400, size.h * (settings.flowLyrics ? 0.4 : 0.5)));
        const cardW = Math.max(150, Math.min(250, flowH * 0.66, size.w * flowCols * 0.21));
        const dots = [];
        const dotStart = Math.max(0, Math.min(Math.max(0, items.length - 9), fi - 4));
        for (let di = 0; di < Math.min(items.length, 9); di++) {
            const ai = dotStart + di;
            dots.push(h('button', { key: ai, className: 'vp-dot' + (ai === fi ? ' vp-on' : ''), 'aria-label': 'Show item ' + (ai + 1), onClick: () => setFocus(ai - nowIdx) }));
        }
        const stripEl = null;

        const flowView = h('section', { className: 'vp-flowwrap', 'aria-label': 'Queue carousel' },
            items.length ? h('div', {
                className: 'vp-flow', style: { height: flowH + 'px' },
                onWheel: (e) => {
                    const t = Date.now();
                    if (t - wheelTs.current < 220) return;
                    wheelTs.current = t;
                    const dir = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) > 0 ? 1 : -1;
                    setFocus((f) => Math.max(focusBoundsRef.current.min, Math.min(focusBoundsRef.current.max, f + dir)));
                },
            }, items.map((it, i) => h('button', {
                key: it.fk,
                className: 'vp-fcard vp-glass' + (i === fi ? ' vp-center' : '') + (it.now ? ' vp-fnow' : ''),
                style: flowStyle(i - fi, cardW),
                onClick: () => activate(i),
                tabIndex: Math.abs(i - fi) <= 2 ? 0 : -1,
                'aria-label': (it.now ? 'Now playing: ' : 'Play ') + it.title + ' by ' + it.artist,
            }, h('img', { src: it.cover, alt: '', loading: 'lazy' }), h('div', { className: 'vp-ft' }, it.title), h('div', { className: 'vp-fa' }, it.artist))))
                : h('div', { className: 'vp-empty' }, 'Play something to browse your queue here.'),
            h('div', { className: 'vp-dots', role: 'group', 'aria-label': 'Position in queue' }, dots),
            stripEl);

        let clockEl = null;
        if (settings.clockMode === 'clock') {
            const d = new Date(now);
            const hr = d.getHours() % 12 || 12;
            const timeStr = hr + ':' + String(d.getMinutes()).padStart(2, '0');
            const dateStr = d.toLocaleDateString(undefined, { weekday: 'short' }) + ' ' + d.toLocaleDateString(undefined, { month: 'short' }) + ' ' + d.getDate();
            clockEl = h('div', { className: 'vp-clock', 'aria-hidden': 'true' }, h('div', { className: 'vp-date' }, dateStr), h('div', { className: 'vp-time' }, timeStr));
        } else if (settings.clockMode === 'song' && track) {
            clockEl = h('div', { className: 'vp-ghost', 'aria-hidden': 'true' }, fmt(pos));
        }

        const shade = h('div', { className: 'vp-shade' });
        const PortalFn = Spicetify.ReactDOM && Spicetify.ReactDOM.createPortal;
        const useHost = !!(settings.immersive && host && PortalFn);
        const bgTree = useHost ? PortalFn(h(React.Fragment, null, bg, shade), host) : h(React.Fragment, null, bg, shade);


        const queuePanel = settings.showQueue ? h('aside', { className: 'vp-queue vp-glass', 'aria-label': 'Queue' },
            h('div', { className: 'vp-queue-head' },
                h('div', { className: 'vp-collage', 'aria-hidden': 'true' }, [track ? track.cover : ''].concat(queue.slice(0, 3).map((q) => q.cover)).filter(Boolean).slice(0, 4).map((c, ci) => h('img', { key: ci, src: c, alt: '' }))),
                h('div', null, h('b', null, 'Continue playing'), h('span', null, 'Up next in your queue')),
                h('button', { className: 'vp-btn vp-sm', onClick: refresh, 'aria-label': 'Refresh queue', title: 'Refresh queue' }, icon('refresh', 15))),
            h('div', { className: 'vp-queue-list' + '', ref: queueListRef },
                qItems.map((q, i) => h('button', {
                    key: q.fk, 'data-fk': q.fk,
                    className: 'vp-item' + (q.now ? ' vp-now' : ''),
                    onClick: q.now ? () => P.togglePlay() : () => skipTo(i - 1),
                    title: (q.now ? 'Now playing: ' : 'Play ') + q.title,
                }, h('img', { src: q.cover, alt: '', loading: 'lazy' }),
                    h('div', null, h('div', { className: 'vp-t' }, q.title), h('div', { className: 'vp-a' }, q.artist)))))) : null;

        const chipText = lyrics.state === 'loading' ? 'Finding lyrics...'
            : lyrics.state === 'ok' ? (ly.synced ? 'Synced lyrics' : 'Lyrics (not synced)')
            : lyrics.state === 'none' ? 'No lyrics found' : 'Lyrics';

        const card = h('section', { className: 'vp-card vp-glass' },
            track ? h('img', { key: 'art' + track.uri, className: 'vp-art vp-swap', src: track.cover, alt: 'Album cover of ' + (track.album || track.title) }) : null,
            h('div', { key: 'tt' + (track ? track.uri : ''), className: 'vp-title vp-rise' }, track ? track.title : 'Nothing playing'),
            h('div', { key: 'ta' + (track ? track.uri : ''), className: 'vp-artist vp-rise' }, track ? track.artist : 'Start a song in Spotify'),
            h('div', { className: 'vp-chip' }, chipText));

        let lyricsBody;
        if (!track) lyricsBody = h('div', { className: 'vp-empty' }, 'Play something and the lyrics will appear here.');
        else if (lyrics.state === 'none') lyricsBody = h('div', { className: 'vp-empty' }, 'No lyrics available for this song.');
        else if (ly) {
            const curveL = false;
            lyricsBody = h('div', { key: 'ly' + track.uri, className: 'vp-lyrics' + (curveL ? ' vp-curved' : '') + (settings.lyricStyle !== 'water' ? ' vp-st vp-st-' + settings.lyricStyle : '') + (settings.lyricStyle === 'kinetic' ? ' vp-kinetic' : '') + mvLy.cls, ref: lyricsRef, style: mvLy.style, onPointerDown: mvLy.down },
                ly.lines.map((l, i) => {
                    const dist = ly.synced && activeIdx >= 0 ? Math.abs(i - activeIdx) : 6;
                    const sty = Object.assign({ '--i': i, '--d': Math.min(10, dist), '--wa': Math.max(0.12, 1 - dist / 7) }, {});
                    if (settings.lyricStyle === 'fisheye' && ly.synced && activeIdx >= 0) Object.assign(sty, fisheyeStyle(i - activeIdx));
                    return h('p', {
                        key: i,
                        ref: (el) => { lineRefs.current[i] = el; },
                        className: 'vp-line' + (ly.synced ? (i === activeIdx ? ' vp-active' : (i < activeIdx ? ' vp-past' : '')) : ' vp-plain'),
                        'data-t': l.text,
                        style: sty,
                        onClick: ly.synced ? () => { if (!suppressClick.current) P.seek(l.t); } : undefined,
                    }, (ly.synced && i === activeIdx) ? activeKids(settings.lyricStyle, l, ly.lines[i + 1] && ly.lines[i + 1].t, pos + 260) : l.text);
                }));
        } else lyricsBody = h('div', { className: 'vp-empty' }, 'Loading lyrics...');

        const pct = dur ? Math.min(100, (pos / dur) * 100) : 0;
        const sleepLabel = sleepEnd ? Math.ceil(sleepLeft / 60000) + 'm' : '';

        const bar = h('div', { className: 'vp-bar', role: 'group', 'aria-label': 'Player controls' },
            h('button', { className: 'vp-btn' + (shuffle ? ' vp-on' : ''), onClick: () => P.toggleShuffle(), 'aria-label': 'Shuffle', 'aria-pressed': shuffle }, icon('shuffle')),
            h('button', { className: 'vp-btn', onClick: () => P.back(), 'aria-label': 'Previous' }, icon('prev', 22)),
            h('button', { className: 'vp-btn vp-main', onClick: () => P.togglePlay(), 'aria-label': playing ? 'Pause' : 'Play' }, icon(playing ? 'pause' : 'play', 24)),
            h('button', { className: 'vp-btn', onClick: () => P.next(), 'aria-label': 'Next' }, icon('next', 22)),
            h('button', { className: 'vp-btn' + (repeat ? ' vp-on' : ''), onClick: () => P.toggleRepeat(), 'aria-label': 'Repeat', 'aria-pressed': !!repeat }, icon('repeat')),
            h('div', { className: 'vp-mini' },
                track ? h('img', { src: track.cover, alt: '' }) : null,
                h('div', { className: 'vp-meta' },
                    h('div', { className: 'vp-mt' }, track ? track.title : 'Nothing playing'),
                    h('div', { className: 'vp-ma' }, track ? track.artist + (track.album ? ' - ' + track.album : '') : ''),
                    h('div', { className: 'vp-seek', onClick: seekTo, role: 'slider', 'aria-label': 'Seek', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(pct) },
                        h('i', { style: { width: pct + '%' } })))),
            h('button', { className: 'vp-btn' + (liked ? ' vp-on' : ''), onClick: () => P.toggleHeart(), 'aria-label': liked ? 'Remove from Liked Songs' : 'Save to Liked Songs', 'aria-pressed': liked }, icon(liked ? 'heartOn' : 'heart')),
            h('button', { className: 'vp-btn' + (sleepEnd ? ' vp-on' : ''), onClick: cycleSleep, 'aria-label': 'Sleep timer (click to cycle 15, 30, 60 minutes, off)', title: 'Sleep timer' }, icon('moon')),
            sleepLabel ? h('span', { className: 'vp-sleep' }, sleepLabel) : null,
            h('button', { className: 'vp-btn', onClick: () => P.setVolume(vol > 0 ? 0 : 0.5), 'aria-label': 'Mute' }, icon('volume')),
            h('input', { className: 'vp-vol', type: 'range', min: 0, max: 100, value: Math.round(vol * 100), 'aria-label': 'Volume', onChange: (e) => P.setVolume(Number(e.target.value) / 100) }));

        const settingsPanel = panel ? h('div', { className: 'vp-panel vp-glass', role: 'dialog', 'aria-label': 'Vibe Player settings' },
            h('h4', null, 'Appearance'),
            h('div', { className: 'vp-swatches' }, Object.keys(THEMES).map((k) => h('button', {
                key: k, className: 'vp-sw' + (settings.theme === k ? ' vp-sel' : ''), title: THEMES[k].name, 'aria-label': THEMES[k].name + ' theme',
                style: { background: THEMES[k].accent }, onClick: () => update({ theme: k }),
            }))),
            h('div', { className: 'vp-row' }, h('span', null, 'Use album colours'),
                h('input', { type: 'checkbox', checked: settings.albumColors, onChange: (e) => update({ albumColors: e.target.checked }) })),
            h('div', { className: 'vp-row' }, h('span', null, 'Backdrop blur'),
                h('input', { type: 'range', min: 0, max: 90, value: settings.blur, onChange: (e) => update({ blur: Number(e.target.value) }) })),
            h('div', { className: 'vp-row' }, h('span', null, 'Lyric size'),
                h('div', { className: 'vp-seg' }, ['s', 'm', 'l'].map((s) => h('button', { key: s, className: settings.lyricSize === s ? 'vp-on' : '', onClick: () => update({ lyricSize: s }) }, s.toUpperCase())))),
            lockRow('Pop-out player'),
            lockRow('Top bar buttons'),
            h('h4', null, 'Lyric style'),
            h(StylePicker, { value: settings.lyricStyle, onPick: (id) => update({ lyricStyle: id }) }),
            h('div', { className: 'vp-row' }, h('span', null, 'Expand lyrics'),
                h('div', { className: 'vp-seg' }, h('button', { className: settings.expanded ? 'vp-on' : '', onClick: () => update({ expanded: !settings.expanded }) }, settings.expanded ? 'On' : 'Off'))),
            lockRow('Move lyrics'),
            lockRow('Lyric position'),
            lockRow('Lyrics in Cover flow'),
            lockRow('Music video background'),
            lockRow('Curve lyrics'),
            lockRow('Curve queue'),
            h('div', { className: 'vp-row' }, h('span', null, 'Show queue'),
                h('input', { type: 'checkbox', checked: settings.showQueue, onChange: (e) => update({ showQueue: e.target.checked }) })),
            h('div', { className: 'vp-row' }, h('span', null, 'View'),
                h('div', { className: 'vp-seg' }, [['flow', 'Flow'], ['lyrics', 'Lyrics']].map((o) => h('button', { key: o[0], className: settings.view === o[0] ? 'vp-on' : '', onClick: () => update({ view: o[0] }) }, o[1])))),
            h('div', { className: 'vp-row' }, h('span', null, 'Big clock'),
                h('div', { className: 'vp-seg' }, [['clock', 'Clock'], ['song', 'Song'], ['off', 'Off']].map((o) => h('button', { key: o[0], className: settings.clockMode === o[0] ? 'vp-on' : '', onClick: () => update({ clockMode: o[0] }) }, o[1])))),
            h('div', { className: 'vp-row' }, h('span', null, 'Full-window mode (hides Spotify sidebars)'),
                h('input', { type: 'checkbox', checked: settings.immersive, onChange: (e) => update({ immersive: e.target.checked }) }))) : null;

        return h('div', { ref: rootRef, className: 'vp-root' + (settings.immersive ? ' vp-immersive' : '') + (hidden ? ' vp-hidden' : ''), style: rootStyle },
            bgTree,
            clockEl,
            track ? h('div', { key: 'rip' + track.uri, className: 'vp-ripple', 'aria-hidden': 'true' }, h('i'), h('i')) : null,
            settings.expanded
                ? h('div', { className: 'vp-stage vp-expanded' }, lyricsBody)
                : settings.view === 'flow'
                ? h('div', { className: 'vp-stage vp-flowview' + ((!settings.showQueue || compact) ? ' vp-noqueue' : '') + (tiny ? ' vp-tiny' : '') }, queuePanel, flowView)
                : h('div', { className: 'vp-stage' + ((!settings.showQueue || compact) ? ' vp-noqueue' : '') + (tiny ? ' vp-tiny' : '') }, queuePanel, card, lyricsBody),
            h('div', { className: 'vp-eye' }, h('button', { className: 'vp-btn' + (hidden ? ' vp-on' : ''), onClick: () => setHidden(!hidden), 'aria-label': 'Hide interface', 'aria-pressed': hidden }, icon('eye'))),
            h('div', { className: 'vp-float' },
                lockBtn('Add song to playlist', 'plus'),
                lockBtn('Pop-out player', 'popout'),
                lockBtn('Music video background', 'video'),
                h('button', { className: 'vp-btn' + (settings.expanded ? ' vp-on' : ''), onClick: () => update({ expanded: !settings.expanded }), 'aria-label': settings.expanded ? 'Collapse lyrics' : 'Expand lyrics', 'aria-pressed': !!settings.expanded, title: settings.expanded ? 'Collapse lyrics (Esc)' : 'Expand lyrics' }, icon(settings.expanded ? 'collapse' : 'expand')),
                lockBtn('Lyric dragging', 'move'),
                lockBtn('Curve lyrics and queue', 'curve'),
                h('button', { className: 'vp-btn' + (settings.view === 'lyrics' ? ' vp-on' : ''), onClick: () => update({ view: 'lyrics' }), 'aria-label': 'Lyrics view', 'aria-pressed': settings.view === 'lyrics', title: 'Lyrics view' }, icon('lyrics')),
                h('button', { className: 'vp-btn' + (settings.view === 'flow' ? ' vp-on' : ''), onClick: () => update({ view: 'flow' }), 'aria-label': 'Cover flow view', 'aria-pressed': settings.view === 'flow', title: 'Cover flow view' }, icon('flow')),
                h('button', { className: 'vp-btn' + (panel ? ' vp-on' : ''), onClick: () => setPanel(!panel), 'aria-label': 'Settings' }, icon('gear'))),
            settingsPanel,
            bar);
    }

    return VibePlayer;
})();

// Spicetify calls this to draw the custom app.
function render() {
    return Spicetify.React.createElement(VibePlayerApp);
}
