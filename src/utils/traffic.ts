// Who is visiting: AI crawlers, AI assistants that send people here, and machines that pretend to be people.

/** Crawlers and agents of AI companies, by a part of their User-Agent. */
const AI_CRAWLERS = [
    'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai',
    'PerplexityBot', 'Perplexity-User', 'Amazonbot', 'Applebot', 'meta-externalagent', 'meta-externalfetcher',
    'Bytespider', 'CCBot', 'cohere-ai', 'DuckAssistBot', 'MistralAI-User', 'YouBot'
];

/** Sites where an AI answer can link here. */
export const AI_ASSISTANTS = [
    'chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'www.perplexity.ai', 'claude.ai', 'gemini.google.com',
    'copilot.microsoft.com', 'chat.deepseek.com', 'grok.com', 'meta.ai', 'chat.mistral.ai', 'you.com', 'phind.com'
];

/** Cloud hosting networks. People browse from internet providers; scripts run here. */
const HOSTING = /amazon|\baws\b|google cloud|microsoft azure|microsoft corporation|digitalocean|hetzner|\bovh|alibaba|tencent|huawei cloud|linode|vultr|oracle cloud|contabo/i;

export function aiCrawler(userAgent: string | null): string | null {
    const ua = (userAgent || '').toLowerCase();
    return AI_CRAWLERS.find((name) => ua.includes(name.toLowerCase())) ?? null;
}

export function isHostingNetwork(organization: unknown): boolean {
    return typeof organization === 'string' && HOSTING.test(organization);
}

/** A stand-in for a visitor ID that can be shown in public: it cannot be used to send data as that visitor. */
export async function publicId(visitorId: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(visitorId));
    return Array.from(new Uint8Array(digest).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function escapeHtml(value: unknown): string {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
