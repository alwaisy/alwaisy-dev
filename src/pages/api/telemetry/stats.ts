import type { APIRoute } from 'astro';

import { AI_ASSISTANTS, publicId } from '../../../utils/traffic';

export const prerender = false;

/** Days start at midnight in Pakistan (UTC+5), where the site is run. */
const TZ_MS = 5 * 60 * 60 * 1000;

export interface JourneyStep {
    id: number;
    sessionId: string;
    path: string;
    title: string;
    referrer: string;
    stepOrder: number;
    dwellTimeSeconds: number;
    createdAt: number;
    country: string;
    city: string;
    device: string;
    browser: string;
}

export interface PageDetail {
    path: string;
    views: number;
    uniqueVisitors: number;
    avgDwellSeconds: number;
    title?: string;
}

export interface RealtimeVisitor {
    id: string;
    personaName: string;
    personaAlias: string;
    personaBadgeColor: string;
    lastCountry: string;
    lastDevice: string;
    lastBrowser: string;
    currentPath: string;
    currentTitle?: string;
    dwellTimeSeconds: number;
    secondsAgo: number;
}

export interface VisitorWithJourney {
    id: string;
    personaName: string;
    personaAlias: string;
    personaRole: string;
    personaQuote: string;
    personaBadgeColor: string;
    personaEmoji: string;
    firstSeen: number;
    lastSeen: number;
    visitCount: number;
    totalPageViews: number;
    lastCountry: string;
    lastDevice: string;
    lastBrowser: string;
    journey: JourneyStep[];
}

export const GET: APIRoute = async ({ request, locals }) => {
    let db: D1Database | undefined;
    let dbError: string | null = null;
    try {
        const cfModule = await import('cloudflare:workers');
        const workerEnv = cfModule?.env as unknown as { ANALYTICS_DB?: D1Database } | undefined;
        db = workerEnv?.ANALYTICS_DB;
        if (!db) {
            const runtime = locals as { runtime?: { env?: { ANALYTICS_DB?: D1Database } } };
            db = runtime.runtime?.env?.ANALYTICS_DB;
        }
    } catch (e) {
        dbError = e instanceof Error ? e.message : String(e);
        db = undefined;
    }

    if (!db) {
        return new Response(JSON.stringify({
            summary: {
                totalPageViews: 0,
                uniqueVisitors: 0,
                returningVisitors: 0,
                topCountry: '--',
                bounceRate: '0%'
            },
            visitors: [],
            topPages: [],
            topReferrers: [],
            countries: [],
            devices: [],
            dailyTrends: [],
            debugDbMissing: true,
            dbError
        }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    }
 
    try {
        const url = new URL(request.url);
        const timeframe = (url.searchParams.get('timeframe') || 'all').toLowerCase();
        const isFresh = url.searchParams.has('fresh') || url.searchParams.get('refresh') === 'true';
        const now = Date.now();

        let minTime = 0;
        let trendDaysCount = 14;

        if (timeframe === 'today') {
            minTime = Math.floor((now + TZ_MS) / 86400000) * 86400000 - TZ_MS;
            trendDaysCount = 1;
        } else if (timeframe === '7d') {
            minTime = now - (7 * 24 * 60 * 60 * 1000);
            trendDaysCount = 7;
        } else if (timeframe === '30d') {
            minTime = now - (30 * 24 * 60 * 60 * 1000);
            trendDaysCount = 30;
        } else {
            // all time
            minTime = 0;
            trendDaysCount = 14;
        }

        // 1. Core Totals
        const totalViewsRow = await db.prepare(`SELECT COUNT(*) as count FROM journeys WHERE created_at >= ?`).bind(minTime).first<{ count: number }>();

        const uniqueVisitorsRow = await db.prepare(`SELECT COUNT(DISTINCT visitor_id) as count FROM journeys WHERE created_at >= ?`).bind(minTime).first<{ count: number }>();

        const singlePageBouncesRow = await db.prepare(`
                SELECT COUNT(*) as count FROM (
                    SELECT visitor_id FROM journeys WHERE created_at >= ? GROUP BY visitor_id HAVING COUNT(*) = 1
                )
            `).bind(minTime).first<{ count: number }>();

        const returningVisitorsRow = await db.prepare(`
                SELECT COUNT(*) as count FROM (
                    SELECT visitor_id FROM journeys WHERE created_at >= ? GROUP BY visitor_id HAVING COUNT(DISTINCT session_id) > 1
                )
            `).bind(minTime).first<{ count: number }>();

        const topCountryRow = await db.prepare(`SELECT country, COUNT(*) as count FROM journeys WHERE country != '' AND country IS NOT NULL AND created_at >= ? GROUP BY country ORDER BY count DESC LIMIT 1`).bind(minTime).first<{ country: string; count: number }>();

        const totalViews = totalViewsRow?.count || 0;
        const uniqueVisitors = uniqueVisitorsRow?.count || 0;
        const singlePageBounces = singlePageBouncesRow?.count || 0;
        const bounceRate = uniqueVisitors > 0 ? Math.round((singlePageBounces / uniqueVisitors) * 100) : 0;
        const topCountry = topCountryRow ? `${topCountryRow.country} (${Math.round((topCountryRow.count / (totalViews || 1)) * 100)}%)` : '--';

        // 2. Top Pages with full metrics
        const topPages = await db.prepare(`
                SELECT 
                    path, 
                    COUNT(*) as views,
                    COUNT(DISTINCT visitor_id) as uniqueVisitors,
                    ROUND(AVG(dwell_time_seconds)) as avgDwellSeconds,
                    MAX(title) as title
                FROM journeys 
                WHERE created_at >= ?
                GROUP BY path 
                ORDER BY views DESC 
                LIMIT 15
            `).bind(minTime).all<PageDetail>();

        // 3. Top Referrers
        const topReferrers = await db.prepare(`
                SELECT referrer, COUNT(*) as count 
                FROM journeys 
                WHERE referrer NOT IN ('', 'alwaisy.dev', 'www.alwaisy.dev') AND referrer IS NOT NULL AND created_at >= ?
                GROUP BY referrer 
                ORDER BY count DESC 
                LIMIT 8
            `).bind(minTime).all<{ referrer: string; count: number }>();

        // 4. Country Breakdown
        const countries = await db.prepare(`
                SELECT country, COUNT(*) as count 
                FROM journeys 
                WHERE country != '' AND country IS NOT NULL AND created_at >= ?
                GROUP BY country 
                ORDER BY count DESC 
                LIMIT 8
            `).bind(minTime).all<{ country: string; count: number }>();

        // 5. Device Breakdown
        const devices = await db.prepare(`
                SELECT device, COUNT(*) as count 
                FROM journeys 
                WHERE device != '' AND device IS NOT NULL AND created_at >= ?
                GROUP BY device 
                ORDER BY count DESC
            `).bind(minTime).all<{ device: string; count: number }>();

        // 6. Recent Visitors with their Journeys (latest 15 visitors)
        const recentVisitors = await db.prepare(`
            SELECT 
                id, 
                persona_name as personaName, 
                persona_alias as personaAlias, 
                persona_role as personaRole, 
                persona_quote as personaQuote, 
                persona_badge_color as personaBadgeColor, 
                persona_emoji as personaEmoji, 
                first_seen as firstSeen, 
                last_seen as lastSeen, 
                (SELECT COUNT(DISTINCT session_id) FROM journeys j WHERE j.visitor_id = visitors.id) as visitCount,
                (SELECT COUNT(*) FROM journeys j WHERE j.visitor_id = visitors.id) as totalPageViews, 
                last_country as lastCountry, 
                last_device as lastDevice, 
                last_browser as lastBrowser
            FROM visitors
            ORDER BY last_seen DESC
            LIMIT 15
        `).all<Omit<VisitorWithJourney, 'journey'>>();

        // Fetch journey steps for each recent visitor
        const visitorsWithJourney: VisitorWithJourney[] = [];
        for (const visitor of (recentVisitors.results || [])) {
            const steps = await db.prepare(`
                SELECT * FROM (
                    SELECT id, path, title, referrer, step_order as stepOrder, dwell_time_seconds as dwellTimeSeconds,
                           created_at as createdAt, country, device, browser
                    FROM journeys WHERE visitor_id = ? ORDER BY created_at DESC LIMIT 20
                ) ORDER BY createdAt ASC
            `).bind(visitor.id).all<JourneyStep>();

            visitorsWithJourney.push({
                ...visitor,
                id: await publicId(visitor.id),
                journey: steps.results || []
            });
        }

        // 7. Daily Trends (continuous range based on timeframe with 0-filled days)
        const trendsMinTime = timeframe === 'today'
            ? minTime
            : (now - (trendDaysCount * 24 * 60 * 60 * 1000));

        const rawTrends = await db.prepare(`
            SELECT 
                date(created_at / 1000, 'unixepoch', '+5 hours') as date, 
                COUNT(*) as views 
            FROM journeys 
            WHERE created_at >= ?
            GROUP BY date 
            ORDER BY date ASC
        `).bind(trendsMinTime).all<{ date: string; views: number }>();

        const trendMap = new Map<string, number>();
        for (const row of (rawTrends.results || [])) {
            trendMap.set(row.date, row.views);
        }

        // Fill continuous days for range
        const dailyTrends: Array<{ date: string; label: string; views: number }> = [];
        const daysToFill = Math.max(1, trendDaysCount);
        for (let i = daysToFill - 1; i >= 0; i--) {
            const d = new Date(Date.now() + TZ_MS - (i * 24 * 60 * 60 * 1000));
            const dateStr = d.toISOString().split('T')[0];
            const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            dailyTrends.push({
                date: dateStr,
                label,
                views: trendMap.get(dateStr) || 0
            });
        }

        // 8. Real-Time Active Online Visitors (Active within the last 3 minutes / 180s)
        const threeMinutesAgo = now - 180000;
        const activeVisitorsQuery = await db.prepare(`
            SELECT 
                v.id,
                v.persona_name as personaName,
                v.persona_alias as personaAlias,
                v.persona_badge_color as personaBadgeColor,
                v.last_country as lastCountry,
                v.last_device as lastDevice,
                v.last_browser as lastBrowser,
                j.path as currentPath,
                j.title as currentTitle,
                j.dwell_time_seconds as dwellTimeSeconds,
                ROUND((? - v.last_seen) / 1000) as secondsAgo
            FROM visitors v
            JOIN journeys j ON j.visitor_id = v.id AND j.id = (
                SELECT id FROM journeys WHERE visitor_id = v.id ORDER BY created_at DESC LIMIT 1
            )
            WHERE v.last_seen >= ?
            ORDER BY v.last_seen DESC
            LIMIT 10
        `).bind(now, threeMinutesAgo).all<RealtimeVisitor>();

        const activeVisitors = await Promise.all(
            (activeVisitorsQuery.results || []).map(async (v) => ({ ...v, id: await publicId(v.id) }))
        );

        // AI: crawlers that fetched pages, and people who arrived from an AI answer.
        const aiAssistants = await db
            .prepare(`SELECT referrer as name, COUNT(*) as count FROM journeys
                      WHERE referrer IN (${AI_ASSISTANTS.map(() => '?').join(',')}) AND created_at >= ?
                      GROUP BY referrer ORDER BY count DESC`)
            .bind(...AI_ASSISTANTS, minTime)
            .all<{ name: string; count: number }>();
        const aiCrawlers = await db
            .prepare('SELECT bot as name, COUNT(*) as count FROM ai_hits WHERE created_at >= ? GROUP BY bot ORDER BY count DESC LIMIT 10')
            .bind(minTime)
            .all<{ name: string; count: number }>();
        const aiPages = await db
            .prepare('SELECT path as name, COUNT(*) as count FROM ai_hits WHERE created_at >= ? GROUP BY path ORDER BY count DESC LIMIT 8')
            .bind(minTime)
            .all<{ name: string; count: number }>();
        const onlineCount = activeVisitors.length;

        const cacheHeader = isFresh
            ? 'no-cache, no-store, must-revalidate'
            : 'public, max-age=10, stale-while-revalidate=45';

        return new Response(JSON.stringify({
            summary: {
                totalPageViews: totalViews,
                uniqueVisitors: uniqueVisitors,
                returningVisitors: returningVisitorsRow?.count || 0,
                topCountry,
                topCountryCode: topCountryRow?.country || '',
                bounceRate: `${bounceRate}%`,
                onlineCount
            },
            visitors: visitorsWithJourney,
            activeVisitors,
            topPages: topPages.results || [],
            topReferrers: topReferrers.results || [],
            countries: countries.results || [],
            devices: devices.results || [],
            dailyTrends,
            ai: {
                assistants: aiAssistants.results || [],
                crawlers: aiCrawlers.results || [],
                pages: aiPages.results || []
            }
        }), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'Cache-Control': cacheHeader
            }
        });
    } catch (err) {
        return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
};
