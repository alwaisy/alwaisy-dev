import { describe, expect, test } from 'bun:test';
import { aiCrawler, escapeHtml, isHostingNetwork, publicId } from './traffic';

describe('traffic', () => {
    test('names AI crawlers and leaves browsers alone', () => {
        expect(aiCrawler('Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)')).toBe('GPTBot');
        expect(aiCrawler('Mozilla/5.0 (X11; Linux x86_64) Chrome/140 Safari/537.36')).toBeNull();
    });
    test('knows hosting networks from internet providers', () => {
        expect(isHostingNetwork('Amazon.com, Inc.')).toBe(true);
        expect(isHostingNetwork('Pakistan Telecommunication Company Limited')).toBe(false);
        expect(isHostingNetwork('Google Fiber')).toBe(false);
        expect(isHostingNetwork(undefined)).toBe(false);
    });
    test('escapes markup and hides real IDs', async () => {
        expect(escapeHtml('<img src=x onerror="a">')).toBe('&lt;img src=x onerror=&quot;a&quot;&gt;');
        expect(await publicId('abc')).toHaveLength(16);
    });
});
