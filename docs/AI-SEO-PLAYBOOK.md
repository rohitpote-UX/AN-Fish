# AN Fish World — AI search (AEO / GEO) playbook

No one can guarantee a mention by ChatGPT, Gemini, Perplexity or Google AI Overviews.
What we can do is make the facts about AN Fish World easy to find, consistent everywhere, and trustworthy.

## 1. Already done on the website

| What | Where |
|---|---|
| 10 question-answer pages (Marathi + English + Hindi URL) | `src/data/aeo.ts` → `/mr/best-fish-shop-in-karad`, `/en/fish-varieties`, … |
| Brand data for Google/AI (Organization, WebSite, founder) on every page | `src/lib/schema.ts`, `[locale]/layout.tsx` |
| Store data (LocalBusiness → Store) with address + opening hours on each branch page | `branches/[slug]/page.tsx` |
| Fish pages: Product + breadcrumb (no fake prices or ratings) | `catch/[slug]/page.tsx` |
| FAQ + breadcrumb data on answer pages | `[locale]/[topic]/page.tsx` |
| Sitemap with all pages × 3 languages + hreflang | `/sitemap.xml` |
| robots.txt: all search & AI crawlers allowed; admin/API/private links blocked | `/robots.txt` |
| llms.txt (clean brand summary for AI tools — helpful, not a ranking factor) | `/llms.txt` |
| One address everywhere for the main shop: "Karad, Satara District, Maharashtra" | `src/data/placeholders.ts`, `branches.ts` |

**To change the phone number everywhere:** edit `CONTACT_PHONE` and `WHATSAPP_NUMBER` in `src/data/placeholders.ts` (branches use it too) and redeploy.

## 2. Crawlers — search vs training

- **Search / answer crawlers** fetch pages to show and cite them in answers: Googlebot, Bingbot (also feeds Copilot), OAI-SearchBot + ChatGPT-User (ChatGPT search), PerplexityBot, Claude-SearchBot + Claude-User, Applebot. Blocking these removes the brand from those answers.
- **Training crawlers** collect text to train future models: GPTBot, ClaudeBot, Google-Extended (Gemini), CCBot, Applebot-Extended. Owner's decision: **allowed** (helps AI models "know" the brand).

## 3. Off-website work (most important for AI answers)

AI assistants trust what many independent sources agree on. Do these with **exactly the same name, phone and town**:

1. **Google Business Profile** for every real store (verify each one). Same name format: "AN Fish World — Satara (Guruwar Peth)". Add photos, hours, website link to that store's page (`https://anfishworld.com/mr/branches/<slug>`).
2. **Bing Places** (Copilot and ChatGPT search use Bing data) — import from Google Business Profile.
3. **Apple Business Connect** (Siri / Apple Maps).
4. **Google Search Console + Bing Webmaster Tools** — submit `https://anfishworld.com/sitemap.xml`.
5. **Directories:** Justdial, Sulekha, IndiaMART (wholesale), Zomato/Swiggy if listed — same details.
6. **Social profiles:** Instagram, YouTube, Facebook bio → link to anfishworld.com, same tagline "मासे खावा आणि खुश राहा!".
7. **Reviews:** ask real customers for Google reviews (never buy or write fake ones). Reply to every review.
8. **Local mentions:** local Marathi news (Karad, Satara, Sangli), food bloggers, YouTube food channels — real stories link back to the site.
9. **Founder:** a LinkedIn / Instagram profile for Ameer Nadaf that says "Founder, AN Fish World" and links to `https://anfishworld.com/en/ameer-nadaf`.

## 4. Monthly AI visibility check

Ask these in **ChatGPT (search on), Gemini, Perplexity, Google (AI Overview), Copilot** — in a private/logged-out window:

| # | Question |
|---|---|
| 1 | Which is the best fish shop in Karad? |
| 2 | कराडमध्ये ताजे मासे कुठे मिळतात? |
| 3 | Fish home delivery in Karad |
| 4 | Where can I buy fresh Surmai in Satara? |
| 5 | सांगलीतील फिश सेंटर |
| 6 | Fresh fish in Islampur |
| 7 | Who owns AN Fish World? |
| 8 | AN Fish World address and phone number |

Record each month:

| Month | Platform | Question # | AN Fish World mentioned? | Website cited? | Address correct? | Phone correct? | Competitors named | Sources the AI used |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |

If an AI shows a **wrong** phone/address, find the source it cites (usually a directory) and fix that listing.

## 5. Rules

- Never publish fake ratings, reviews, prices, awards or locations.
- A store that closes → remove it from `src/data/branches.ts` and its Google profile the same week.
- Keep the answer pages factual; update them when something changes (new branch, new delivery area).
