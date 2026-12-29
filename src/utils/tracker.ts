/**
 * A visitor keeps one ID, and so one nickname, until they delete the site's data. It is held twice:
 * in a cookie that the server also sets (browsers cut short the ones that scripts set) and in
 * localStorage. Either one brings back the other.
 *
 * Page views and time on page. A view counts once a person shows up: a scroll, a key, a tap,
 * or three seconds with the page visible. Time counts only while the page is visible.
 */

const COOKIE_VISITOR = 'mid_v_id';
const COOKIE_SESSION = 'mid_s_id';
const STORAGE_KEY_STEP = 'mid_step_order';
const SESSION_TTL_SECONDS = 30 * 60;
const VISITOR_TTL_SECONDS = 365 * 24 * 60 * 60;
const ENGAGE_MS = 3000;

function getCookie(name: string): string | null {
    const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return match ? decodeURIComponent(match[1]) : null;
}

function setCookie(name: string, value: string, maxAgeSeconds: number) {
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
}

/** Where this visit came from. Moving between our own pages is not a referral. */
function referrerHost(): string {
    const source = new URLSearchParams(location.search).get('utm_source');
    if (document.referrer) {
        const host = new URL(document.referrer).hostname;
        return host === location.hostname ? '' : host;
    }
    // ChatGPT and others mark their links this way when they send no referrer.
    return source && /^[\w.-]+\.[a-z]+$/i.test(source) ? source.toLowerCase() : 'Direct';
}

interface Page {
    path: string;
    title: string;
    referrer: string;
    counted: boolean;
    visibleMs: number;
    visibleSince: number;
}

let page: Page | null = null;
let engageTimer: ReturnType<typeof setTimeout> | undefined;
let pingTimer: ReturnType<typeof setInterval> | undefined;
let started = false;
let firstPage = true;

function send(type: 'pageview' | 'dwell', dwellTimeSeconds = 0) {
    if (!page) return;
    const visitorId = getCookie(COOKIE_VISITOR) || localStorage.getItem(COOKIE_VISITOR) || crypto.randomUUID();
    localStorage.setItem(COOKIE_VISITOR, visitorId);
    setCookie(COOKIE_VISITOR, visitorId, VISITOR_TTL_SECONDS);
    let sessionId = getCookie(COOKIE_SESSION);
    if (!sessionId) {
        sessionId = crypto.randomUUID();
        sessionStorage.setItem(STORAGE_KEY_STEP, '1');
    }
    setCookie(COOKIE_SESSION, sessionId, SESSION_TTL_SECONDS);
    const stepOrder = parseInt(sessionStorage.getItem(STORAGE_KEY_STEP) || '1', 10);
    const body = JSON.stringify({
        type, visitorId, sessionId, path: page.path, title: page.title, referrer: page.referrer, stepOrder, dwellTimeSeconds
    });

    if (type === 'dwell') {
        navigator.sendBeacon('/api/telemetry/beacon', new Blob([body], { type: 'application/json' }));
        return;
    }
    sessionStorage.setItem(STORAGE_KEY_STEP, String(stepOrder + 1));
    fetch('/api/telemetry/beacon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
        .then((res) => res.json() as Promise<{ ok?: boolean; persona?: { name: string; badgeColor: string } }>)
        .then((data) => {
            if (data.ok && data.persona) {
                localStorage.setItem('mid_persona_name', data.persona.name);
                localStorage.setItem('mid_persona_color', data.persona.badgeColor);
                window.dispatchEvent(new CustomEvent('mid:persona-ready', { detail: data.persona }));
            }
        })
        .catch(() => {});
}

function count() {
    if (!page || page.counted || document.visibilityState !== 'visible') return;
    page.counted = true;
    clearTimeout(engageTimer);
    send('pageview');
}

/** Adds up the visible time and reports the total so far. */
function report() {
    if (!page) return;
    const now = Date.now();
    if (page.visibleSince) page.visibleMs += now - page.visibleSince;
    page.visibleSince = document.visibilityState === 'visible' ? now : 0;
    const seconds = Math.min(Math.round(page.visibleMs / 1000), 1800);
    if (page.counted && seconds > 0) send('dwell', seconds);
}

export function initAnalyticsTracker() {
    if (navigator.webdriver) return;
    report();
    page = {
        path: location.pathname,
        title: document.title || location.pathname,
        referrer: firstPage ? referrerHost() : '',
        counted: false,
        visibleMs: 0,
        visibleSince: document.visibilityState === 'visible' ? Date.now() : 0
    };
    firstPage = false;
    clearTimeout(engageTimer);
    engageTimer = setTimeout(count, ENGAGE_MS);
    clearInterval(pingTimer);
    pingTimer = setInterval(() => {
        count();
        if (document.visibilityState === 'visible') report();
    }, 15000);

    if (started) return;
    started = true;
    for (const event of ['scroll', 'pointerdown', 'keydown']) window.addEventListener(event, count, { passive: true });
    document.addEventListener('visibilitychange', () => {
        report();
        count();
    });
    window.addEventListener('pagehide', report);
}
