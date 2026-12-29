// The site's Worker: Astro serves the request, and visits by AI crawlers are noted on the way out.
// Crawlers run no JavaScript, so the tracker in the page never sees them.
import { handle } from '@astrojs/cloudflare/handler';
import { aiCrawler } from './utils/traffic';

export default {
    async fetch(request, env, ctx) {
        // Astro's handler skips redirects (public/_redirects, trailing slashes) when the Worker runs first: ask the assets.
        const asset = request.method === 'GET' || request.method === 'HEAD' ? await env.ASSETS.fetch(request.clone()) : null;
        if (asset && [301, 302, 307, 308].includes(asset.status)) return asset;

        const response = await handle(request, env, ctx);
        const bot = aiCrawler(request.headers.get('user-agent'));
        const db = (env as { ANALYTICS_DB?: D1Database }).ANALYTICS_DB;
        if (bot && db && request.method === 'GET' && response.status === 200) {
            const path = new URL(request.url).pathname.slice(0, 200);
            ctx.waitUntil(
                db
                    .prepare('INSERT INTO ai_hits (bot, path, created_at) VALUES (?, ?, ?)')
                    .bind(bot, path, Date.now())
                    .run()
                    .catch((error) => console.error('ai_hits', error))
            );
        }
        return response;
    }
} satisfies ExportedHandler<Env>;
