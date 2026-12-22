# aixent.io

Website and free workspace for Aixent: AI voice, chat, WhatsApp and outreach agents for growing businesses in India.

Live at **https://upgate-in.github.io/aixent.io/** until the custom domain is connected (see [Going live on aixent.io](#going-live-on-aixentio)). It is a static site served by GitHub Pages from the root of `main`. Every push to `main` redeploys it within a minute or two.

## What's on the site

**Landing page** (`index.html`)
- **Hero:** animated voice waves, a sign-up call to action and a sample call.
- **Where revenue leaks:** the problem, in three cards.
- **Voice gallery:** 26 voices: Indian English, South Indian English, Hindi in five tones, six Hindi dialects and eight regional languages. Language filters, plus the words of each clip highlighted as it plays, with an English translation.
- **Sample call:** in Indian English or Hindi, with a synced transcript (Hindi lines carry an English translation) and working call controls.
- **Use cases:** four interactive demos, namely Talk to Aira, the support chat, the outreach generator and the WhatsApp agent.
- **Industries:** a card for each industry, linking to its own page.
- **ROI calculator:** visitors can email the estimate to themselves, and you get it as a lead.
- **Comparison:** Aixent vs an in-house team vs an IVR.
- **Integrations and trust.**
- **How it works, pricing and testimonials.**
- **FAQ:** also marked up as FAQ rich results for Google.
- **Demo form** and the mega footer.

**Pages for search** (each targets real buying searches, with FAQ and breadcrumb rich results):

| Page | URL |
| --- | --- |
| Products | `/ai-voice-agent`, `/ai-chat-agent`, `/whatsapp-ai-agent`, `/ai-sales-outreach` |
| Industries | `/real-estate-ai-agent`, `/healthcare-ai-agent`, `/education-ai-agent`, `/ecommerce-ai-agent`, `/finance-ai-agent` |
| Pricing | `/pricing` (plan comparison table and pricing FAQ) |
| Guides | `/resources`, `/what-is-an-ai-voice-agent`, `/ai-voice-agent-cost-india`, `/ai-voice-agent-vs-ivr-vs-call-center` |
| Contact | `/contact` (demo request form) |
| Legal | `/privacy`, `/terms` |

**Accounts and the workspace**

| Page | URL |
| --- | --- |
| Sign up and log in | `/signup` and `/login`, plus a pop-up version on every page |
| Workspace | `/app` (signed-in only) |

The workspace has:
- **Home:** a progress ring and a "getting started" checklist.
- **Every live demo.**
- **Agent builder:** visitors sketch their agent (industry, channel, language, voice, greeting, FAQs), test it in a phone preview, hear the greeting, save a draft and send it to you.
- **Talk to an expert:** pick a day and an IST time slot. You get the request; they get a calendar file.
- **Plans and billing:** choose Starter or Growth and send billing details (you get the request and send the invoice), or talk to sales about Scale.
- **Account:** edit the profile, log out or delete the account.

**Everywhere:** the help chat (bottom right), page-to-page transitions, scroll progress, count-ups, tilt and magnetic buttons. Every effect switches off for visitors who prefer reduced motion.

### Which demos need an account

The voice gallery and the sample call are open to everyone. **Talk to Aira, the support chat, the outreach generator and the WhatsApp demo ask for a free account** the first time a visitor uses them. Signing up takes about 20 seconds in a pop-up, and the demo carries on straight after. Each sign-up is a lead with a name, email, company and what they're looking for. To make every demo open again, set `gateDemos: false` in `assets/config.js`.

## Where leads go

Everything is emailed to **upgate.in@gmail.com** through [FormSubmit](https://formsubmit.co). Subjects start with:

| Email subject | When |
| --- | --- |
| `New sign-up: …` | Someone creates an account (also sends them a welcome email) |
| `New demo request…` / `New enquiry…` | The demo form on the home page or the contact page |
| `ROI estimate: …` | Someone emails themselves an ROI estimate |
| `🛠️ Agent build request: …` | Someone sends an agent from the builder |
| `📞 Expert call request: …` | Someone books a call with an expert |
| `💰 Plan purchase request: …` / `💳 Checkout opened: …` | Someone chooses a paid plan |
| Help chat leads | Someone asks for a person or books a demo in the chat |
| `Visitor session: …` | An engaged visitor leaves (now including their name and email if signed in) |
| `Password help` / `Account deletion request` | Account requests you need to act on |

Every email also carries the visitor's context: where they came from, UTM tags, device, pages, time on site and an activity timeline.

### One-time activation (required)

FormSubmit holds a new address until you confirm it:

1. Open the site and send any message through the demo form.
2. Check **upgate.in@gmail.com** (and its Spam folder) for an email from FormSubmit, and click **Activate Form**.
3. Done. From then on, every lead arrives in that inbox.

Until you activate, forms offer a fallback link that opens the request as a pre-filled email, so no lead is lost.

**Optional:** FormSubmit's activation email also gives you a random alias (`https://formsubmit.co/ajax/<random-string>`). Put it in `formEndpoint` in `assets/config.js` to keep your address out of the page source.

## Accounts: two modes

Set in `assets/config.js` under `auth`.

**`provider: 'local'` (default, no setup).** Accounts live in the visitor's own browser.
- Passwords are stored only as a salted PBKDF2 hash.
- Every sign-up is still emailed to you, so you get the lead either way.
- The catch: an account only works on the device and browser where it was created. The site says so on the account page.

**`provider: 'supabase'` (real accounts on any device).**

1. Create a free project at [supabase.com](https://supabase.com).
2. In **Project Settings → API**, copy the **Project URL** and the **anon public** key into `supabaseUrl` and `supabaseAnonKey`, and set `provider: 'supabase'`. The anon key is designed to be public; never paste the `service_role` key.
3. In **Authentication → URL Configuration**, set the **Site URL** to `https://aixent.io` and add `https://aixent.io/app` as a redirect URL. Add the github.io address too while you still use it.
4. **Email confirmation** is on by default in Supabase. The sign-up form handles it ("check your inbox"). Turn it off under **Authentication → Providers → Email** if you want instant access.
5. **Optional, Google sign-in:**
   - Enable Google under **Authentication → Providers**. Google requires an OAuth client from Google Cloud Console.
   - Then set `googleSignIn: true`.
6. Update the Privacy Policy section "Who we share it with" to name Supabase.

## Settings: `assets/config.js`

| Setting | What it does |
| --- | --- |
| `leadEmail`, `formEndpoint` | Where leads are sent |
| `contactEmail` | The address shown in "email us" links |
| `auth` | Account mode (see above) |
| `gateDemos` | `true`: four demos ask for a free account first. `false`: all demos are open |
| `paymentLinks.Starter`, `paymentLinks.Growth` | Optional. Paste a Razorpay or Stripe payment link, and the "Subscribe" buttons open it (you still get a lead email). If left empty, visitors send billing details and you invoice them |
| `bookingUrl` | Optional. A Calendly, Cal.com or Google booking link, shown on the expert page next to the built-in slot picker |
| `sessionReports` | `'engaged'` (default), `'all'` or `'off'` |
| `engagedSeconds` | How long a visitor must stay to count as engaged |
| `chatName`, `chatGreetDelaySeconds` | Help chat name, and how long before the greeting bubble appears |

## Editing pages

Most pages are generated. **Edit the source, then run the builder:**

```bash
python3 tools/build.py
```

- `tools/pages/<slug>.html` holds the source of each page:
  - a front-matter block (`title`, `description`, `crumb`, `parent`, `service`, `type`, `published`, …), then `---`, then the page body
  - `{{crumbs}}`, which becomes the breadcrumb
  - `{{demo:chat}}` (and the other demo names), which pulls in that live demo from `index.html`
- The builder:
  - writes `<slug>.html` in the root
  - adds the meta tags, Open Graph tags, canonical URL and structured data (Breadcrumb, Service, Article, Product offers and FAQ, read from `<details class="faq-item">`)
  - copies the shared navigation and footer into every page, including `index.html`, `privacy.html` and `terms.html` (between the `<!-- nav -->` and `<!-- footer -->` markers)
  - rewrites `sitemap.xml`
- **The navigation and footer** are defined once in `tools/build.py` (`NAV` and `FOOTER`).
- **Product and industry pages** come from `tools/make_landing_pages.py`. Edit the `PAGES` data there and run it, then run `build.py`. If you'd rather edit a generated `tools/pages/*.html` file directly, don't re-run that script, or your edits will be overwritten.
- **Home page:** edit `index.html` directly. Its styles are in `assets/main.css`, the original theme, and `assets/ui.css`.
- **Help chat answers:** edit the `KB()` list in `assets/site.js`.
- **Demo scripts:** every spoken line is in `tools/voices.json`. Change it there and regenerate that clip (below). The Talk to Aira menu lives in `assets/demos.js` (`IVR`): if you change a line there, change it in `voices.json` too.

### Voice clips

`tools/voices.json` holds every speaker and line:

- **Indian English:** Delhi, Mumbai and a calm banking voice.
- **South Indian English:** Chennai, Bengaluru, Hyderabad and Kochi.
- **Hindi in five tones:** warm, energetic, calm and formal, casual Hinglish, and patient.
- **Hindi dialects:** Punjabi, Haryanvi, Bihari, MP (Indori), Mumbaiya and Lucknowi.
- **Regional languages:** Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati and Punjabi, each written in its own script.
- **The sample call** in Indian English and in Hindi, and the Talk to Aira lines.

The dialect lines are written in each dialect's own words ("के हाल सै", "हम पूजा बोल रहे हैं", "हओ भिया").

**Until the clips are generated, the site plays the original twelve voices and English call.** `assets/voices.js` lists only the clips that exist, so nothing ever points at a missing file.

#### The free engine (default): AI4Bharat Indic-TTS

[AI4Bharat Indic-TTS](https://github.com/AI4Bharat/Indic-TTS) is free under the MIT licence. It runs on your own computer with no account or key, and it was trained on native speakers of each language. It has one male and one female voice per language, so the tones come from speed and pitch (the `indic` settings of each speaker).

Accents come from which language's model reads a line:
- **Karthik, Sai and Anjali:** their English lines are written in Kannada, Telugu and Malayalam script, so they come out with Bengaluru, Hyderabad and Kerala accents.
- **Arjun:** his English line is in Devanagari and read by the Hindi model.
- **Gurpreet:** the Punjabi model reads his Hindi line, written in Gurmukhi.
- **Sunil:** the Rajasthani model reads his Haryanvi line.
- **Sameer:** the Marathi model reads his Mumbaiya line.

```bash
python3.11 -m venv .venv && .venv/bin/pip install TTS==0.22.0 "torch<2.6"
# download en, hi, ta, te, kn, ml, bn, mr, gu, pa and raj .zip from
# https://github.com/AI4Bharat/Indic-TTS/releases/tag/v1-checkpoints-release and unzip them into one folder
.venv/bin/python tools/make_voices.py generate --models /path/to/that/folder --prune
```

Each model is about 1.5 GB. A full run takes about six minutes on a 4-core processor. ffmpeg (with rubberband, which most builds include) does the pitch, loudness and phone-line sound.

To check the clips with speech recognition, `pip install faster-whisper` and run `make_voices.py check --whisper large-v3`. It transcribes each clip, compares it with its line and lists any below 0.6. A low score can just mean Whisper wrote the words in another script, so listen before changing anything. If a word comes out wrong, give the line a `say` with the word spelled the way it sounds (for example "bee aitch kay" for BHK), then run `generate --only <clip>`. The on-screen text stays as it is.

#### Or use ElevenLabs (paid)

ElevenLabs sounds more natural and has library voices with real regional accents, but it needs a paid plan for a business site.

You need:
- **An ElevenLabs API key.** Use a paid plan (Starter or above): the free plan doesn't allow commercial use. Check ElevenLabs' current pricing.
- **About 7,000 characters of credit for a full run,** plus a few minutes of speech-to-text.
- **Python 3.9+ and ffmpeg.** ffmpeg evens out the volume and adds the phone-line sound on the caller's side.

On your computer:

```bash
git checkout claude/great-dijkstra-1fyi2m
export ELEVENLABS_API_KEY=your-key
python3 tools/make_voices.py pick        # choose a library voice for each speaker (free)
```

Open `tools/voice-picks.html` in a browser and listen. For each speaker it shows the voice chosen from the ElevenLabs voice library, plus up to five alternatives with ElevenLabs' preview clips. To use a different voice, copy its `"voice": "…"` line into that speaker in `tools/voices.json`. To use a voice from your own ElevenLabs account, put its voice ID there instead.

Then make the clips:

```bash
python3 tools/make_voices.py generate --engine elevenlabs --prune
```

What `generate` does:
- **Makes every clip,** with `eleven_v3` (needed for the regional languages) and `eleven_multilingual_v2` as a fallback.
- **Checks each clip with speech-to-text** and remakes it once if the words don't match. At the end it lists anything to check by ear.
- **Updates `assets/voices.js`**, so the new voices appear on the site.
- **Respects your voice slots:** library voices go into your account one at a time and are removed after use.
- **`--prune`** deletes the old clips that nothing uses any more.

Commit `assets/audio`, `assets/voices.js` and `tools/voices.lock.json`. To redo one speaker or line, run `generate --only sunil` or `generate --only call-hi-03`. The lock file remembers which voice each speaker uses, so a rerun sounds the same.

**Or have Claude run it in a cloud session:** save the key in the session environment's settings as a network secret for host `api.elevenlabs.io`, header `xi-api-key`. The tool then works without `ELEVENLABS_API_KEY`.

The older clips were made with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (`tools/make_audio.py`, `tools/voice-lines.json`). They play only until the new clips are generated.

## Going live on aixent.io

All canonical URLs, the sitemap, `robots.txt`, `llms.txt` and the structured data already point at `https://aixent.io/`. To switch over:

1. **DNS** at your registrar:
   - Four `A` records for `aixent.io`, pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`.
   - A `CNAME` record for `www`, pointing to `upgate-in.github.io`.
2. **GitHub:** go to **Settings → Pages → Custom domain**, enter `aixent.io` and save. This adds a `CNAME` file to the repository. Once the DNS check passes, tick **Enforce HTTPS**.
3. **Google Search Console:**
   - Add the `aixent.io` domain property and verify it with a DNS TXT record.
   - Submit `https://aixent.io/sitemap.xml`.
   - Use **URL Inspection → Request indexing** on the home page, `/pricing` and `/ai-voice-agent`.
4. **Bing Webmaster Tools:** import the site from Search Console. This also feeds the search behind ChatGPT and Copilot.
5. **Google Business Profile:** create one for Aixent Technologies, with the website set to `https://aixent.io`. It drives local searches such as "AI voice agent company near me".
6. **Supabase (if used):** update the Site URL and redirect URLs to `aixent.io`.

Don't add the `CNAME` file before the DNS is ready, or the github.io address will redirect to a domain that doesn't resolve yet.

### Growing search traffic

The site is built for search engines:
- fast static pages
- a unique title, description and canonical URL on every page
- FAQ, breadcrumb, article, service and product structured data
- internal links between products, industries and guides
- `llms.txt` for AI answer engines
- `noindex` on `/app`, `/login` and `/signup`

What moves the needle next:
- **Publish one guide a month.** Copy a guide in `tools/pages/`, change `published`, and add it to the guides page and the footer. Good next topics:
  - "AI receptionist for clinics in India"
  - "WhatsApp Business API pricing explained"
  - "How to reduce no-shows"
  - "Hindi voice bot for customer support"
- **Earn links:** list Aixent on SaaS directories (G2, Capterra, SaaSworthy, Product Hunt) and ask happy clients to link to you.
- **Case studies:** turn the three testimonials into full case studies with numbers the clients approve.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Landing page |
| `<slug>.html` (root) | Generated pages; edit `tools/pages/` instead |
| `assets/main.css` | The original theme (colours, type, hero, sections) |
| `assets/ui.css` | Navigation, footer, new sections, sub-pages, auth, workspace, effects |
| `assets/config.js` | Site settings |
| `assets/site.js`, `assets/site.css` | Every page: visitor sessions, lead delivery, mobile menu, help chat |
| `assets/auth.js` | Accounts, sign-up and log-in forms, demo gating, toasts |
| `assets/fx.js` | Animations and effects |
| `assets/ui.js` | ROI calculator, contact forms, pre-filling forms |
| `assets/app.js` | The workspace (`/app`) |
| `assets/demos.js`, `assets/demos.css` | The interactive demos |
| `assets/audio/` | Voice clips (MP3) |
| `assets/og.png`, `assets/icons/`, `favicon.svg`, `manifest.webmanifest` | Share image and app icons |
| `assets/page.css` | Document styles for the Privacy and Terms pages |
| `robots.txt`, `sitemap.xml`, `llms.txt` | For search engines and AI assistants |
| `tools/build.py`, `tools/pages/`, `tools/make_landing_pages.py` | Page builder and page sources |
| `tools/voices.json`, `tools/make_voices.py` | Voice roster, every spoken line, and the ElevenLabs generator |
| `tools/voices.lock.json` | The voice chosen for each speaker (written by the generator; `tools/voice-picks.html` is its listening page, not committed) |
| `assets/voices.js` | Which voices and calls have clips (written by the generator) |
| `tools/voice-lines.json`, `tools/make_audio.py` | The older Kokoro clips, used until the ElevenLabs ones exist |

## Limits worth knowing

- **Local accounts** work on one device only. Switch to Supabase for real accounts.
- **No payment is taken on the site.** Plan choices become lead emails unless you add payment links.
- **The help chat is rule-based**, not a large language model. It answers only what's in its knowledge base and offers a hand-off otherwise.
- **The workspace demos are scripted simulations.** The agent builder's test chat answers from the visitor's own FAQ list.
- **Session reports exclude IP address and location.** For traffic analytics, add Google Analytics or a similar tool, and update the Privacy Policy.
