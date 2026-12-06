# User guide

BidBro is in beta for the San Francisco Bay Area. Everything below uses real services — there is no sample data.

## Homeowners

1. **Start a project** (`/start`). Tap **Describe your whole project out loud** and talk ("We want to redo our 12 by 14 kitchen in Hayward, 94541, warm modern, around 40 thousand"). Gemini fills in the steps; fix anything it misheard. Every text box also has its own mic.
2. **Add photos** of the room as it is today (stored in your browser, compressed, location data removed).
3. **Pick a style** — or browse **Inspiration** (`/inspiration`, 27 styles) first.
4. In the **project workspace** (`/project?id=…`):
   - **Generate redesign** — Gemini edits your photo in the chosen style; drag the slider to compare. AI images carry Google's SynthID watermark.
   - **Build my price list** — Gemini searches Google for real products at retailers near your ZIP. Each line shows the retailer, product link, listed price, quantity with waste, and a low–high total. Export as CSV. Google Search suggestions are shown as required.
   - **Local pros** — Google Maps results near your city for the kind of pro you need.
5. Projects are listed under **My projects** (`/projects`), in this browser only, until accounts launch.

## Pros

`/for-pros` collects listing requests. A business appears as a BidBro member only after it claims a profile. BidBro Pro and Crew (`/pro`, `/crew`) are gated until real accounts launch.

## Internal: prospect finder

`/admin/prospects` (requires the `ADMIN_TOKEN`) searches Google Maps by trade × Bay Area city for businesses to invite. It saves only Google place IDs and your outreach status (in your browser; `business_prospects` table when Supabase is connected) and exports CSV. Follow CAN-SPAM for outreach email.

## Limits during beta

Per-IP hourly limits and a global daily cap per feature (defaults: 6 redesigns/hour, 100 redesigns/day site-wide; 10 price lists/hour). Configure with env vars on Cloud Run (see DEPLOYMENT.md).


## Color palettes
**Inspiration → Color palettes** lists 16 palettes. Each one shows its five colors (tap a hex code to copy it), the styles it suits, and example rooms. **Try this palette on my room** opens a new project with the palette already written into the description, so the redesign and price list follow it.

## Design lab
**Design lab** (footer link) previews alternate looks for the site: five color and type themes (Slate, Terracotta, Forest, Midnight dark mode, Blueprint), seven mascot outfits, and three home page layouts. Picks apply right away but are saved only in your browser; visitors still see the default.
