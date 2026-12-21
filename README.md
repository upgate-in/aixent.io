# aixent.io

Marketing site for Aixent: AI voice, chat, outreach and WhatsApp agents for B2B teams.

Live at **https://upgate-in.github.io/aixent.io/**. It is a static site with no build step, served by GitHub Pages from the root of `main`. Every push to `main` redeploys it within a minute or two.

## What's on the site

| Feature | Where |
| --- | --- |
| **Voice gallery.** 12 agents; tap one to hear its voice sample (English, UK English, Hindi and Hinglish). | `#agents` |
| **Sample call.** A full call with a synced transcript, live waveform and working Mute / Hold / Transfer / End buttons. | `#demo` |
| **Talk to Aira.** A branching voice call: visitors pick replies, and Aira answers out loud, books visits, switches to Hindi or transfers. | Use cases → Voice Calling |
| **Support chat demo.** Order tracking, refunds and delivery questions, with quick replies. | Use cases → Support Chat |
| **Outreach generator.** Writes a 3-email sequence for any prospect and industry, then shows how the agent handles replies. | Use cases → Sales Outreach |
| **WhatsApp demo.** Order tracking, address change and returns, with WhatsApp-style buttons. | Use cases → WhatsApp |
| **Demo request form.** Sends each request to your inbox, and sends the visitor an automatic confirmation email. | `#cta` |
| **Help chat.** A bottom-right assistant on every page. It answers from a built-in knowledge base, captures leads and hands off to the team. | All pages |

## Where leads go

Everything is emailed to **upgate.in@gmail.com** through [FormSubmit](https://formsubmit.co), a free form-to-email service with no account needed:

- **Demo requests** from the form, with the visitor's details and their visit history
- **Chat leads**: when someone books a demo or asks for a person in the help chat, with the full chat transcript
- **Visitor session reports**: when an engaged visitor leaves (tried a demo, chatted, or stayed 60+ seconds). Each report covers where they came from, their device, time zone, pages and sections viewed, the demos they tried and any chat.

Every email includes the visitor's context: referrer, UTM tags, device, browser, screen size, language, time zone, time on site, scroll depth and an activity timeline.

### One-time activation (required)

FormSubmit holds a new address until you confirm it:

1. Open the site and send any message through the demo form.
2. Check **upgate.in@gmail.com** (and its Spam folder) for an email from FormSubmit, and click **Activate Form**.
3. Done. From then on, every lead, chat and session report arrives in that inbox.

Until you activate, visitors who submit see a fallback link that opens the request as a pre-filled email to you, so no lead is lost.

**Optional:** FormSubmit's activation email also gives you a random alias (`https://formsubmit.co/ajax/<random-string>`). Put it in `formEndpoint` in `assets/config.js` to keep your address out of the page source and away from spam bots.

## Settings: `assets/config.js`

| Setting | What it does |
| --- | --- |
| `leadEmail`, `formEndpoint` | Where leads are sent |
| `contactEmail` | The address shown in "email us" links |
| `sessionReports` | `'engaged'` (default), `'all'` (every visit, which can mean a lot of email) or `'off'` |
| `engagedSeconds` | How long a visitor must stay to count as engaged |
| `chatName`, `chatGreetDelaySeconds` | Help chat name, and how long before the greeting bubble appears |

The address is also written in a few HTML files (the footers, `privacy.html`, `terms.html` and the form's `action` in `index.html`). Search for `upgate.in@gmail.com` if you change it.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Landing page: markup and its main styles |
| `assets/config.js` | Site settings (see above) |
| `assets/site.js`, `assets/site.css` | Runs on every page: visitor sessions, lead delivery, mobile menu, help chat |
| `assets/demos.js`, `assets/demos.css` | The interactive demos on the landing page |
| `assets/audio/` | Voice clips (MP3) |
| `assets/og.png` | Preview image shown when the link is shared |
| `privacy.html`, `terms.html`, `assets/page.css` | Privacy Policy and Terms of Use |
| `404.html` | Not-found page |
| `robots.txt`, `sitemap.xml` | For search engines |
| `tools/voice-lines.json`, `tools/make_audio.py` | Script and generator for the voice clips |

## Editing

- **Help chat answers:** edit the `KB()` list in `assets/site.js`. Each entry has trigger keywords (`kw`), an answer (`a`) and follow-up buttons (`chips`).
- **Demo scripts:** edit `assets/demos.js`. If you change a spoken line, also change it in `tools/voice-lines.json` and regenerate the audio.
- **Voice clips:** they're made with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), an open-source (Apache-2.0) neural voice model. To regenerate them:

  ```bash
  python -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile
  # download kokoro-v1.0.onnx and voices-v1.0.bin from
  # https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  .venv/bin/python tools/make_audio.py --models /path/to/model/folder
  ```

  Add `--only avatar-aira,call-01` to redo specific clips. ffmpeg must be installed.

## Custom domain (aixent.io)

1. At your domain registrar, add these DNS records for `aixent.io`:
   - `A` records pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`
   - a `CNAME` record for `www` pointing to `upgate-in.github.io`
2. In **Settings → Pages → Custom domain**, enter `aixent.io` and save. Once the DNS check passes, tick **Enforce HTTPS**.
3. Replace `https://upgate-in.github.io/aixent.io/` with `https://aixent.io/` in `index.html` (the `og:` tags), `robots.txt` and `sitemap.xml`. Search engines only read `robots.txt` at the root of a domain, so it takes effect once the custom domain is live.

## Limits worth knowing

- The help chat is a rule-based assistant, not a large language model, so it answers only what's in its knowledge base. When it can't answer, it offers a hand-off. Making it a real AI needs an AI API key and a small server function to keep the key secret.
- Session reports don't include the visitor's IP address or location. Time zone and language are the closest hints. For full analytics (traffic charts, sources, locations), add Google Analytics or a similar tool, and update the Privacy Policy.
- Browsers that send Do Not Track or Global Privacy Control don't send session reports.
