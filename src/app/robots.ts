import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/schema";

/**
 * Crawler policy (decided by the owner: allow all, incl. AI training).
 *  - Search / answer crawlers: Googlebot, Bingbot, OAI-SearchBot & ChatGPT-User (ChatGPT search),
 *    PerplexityBot, Claude-SearchBot & Claude-User, Applebot, DuckDuckBot.
 *  - Training crawlers: GPTBot (OpenAI), ClaudeBot (Anthropic), Google-Extended (Gemini), CCBot, Applebot-Extended.
 * Blocking a search crawler removes the brand from that AI's answers; blocking a training crawler only
 * stops future model training. Admin, API and private customer links are closed for everyone.
 */
const PRIVATE = ["/api/", "/admin", "/*/styleguide", "/*/khajur/location/"];

const AI_AND_SEARCH = [
  "Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "GPTBot", "PerplexityBot", "Perplexity-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User", "Google-Extended", "Applebot", "Applebot-Extended",
  "DuckDuckBot", "CCBot", "meta-externalagent",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: AI_AND_SEARCH, allow: "/", disallow: PRIVATE },
      { userAgent: "*", allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
