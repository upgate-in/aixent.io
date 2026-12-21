# aixent.io

Marketing site for Aixent: AI voice, chat, outreach and WhatsApp agents for B2B teams.

It is a static site with no build step, served by GitHub Pages from the root of `main`.

| File | What it is |
| --- | --- |
| `index.html` | Landing page. Its styles and scripts are inline. |
| `privacy.html`, `terms.html` | Privacy Policy and website Terms of Use |
| `assets/page.css` | Shared styles for the privacy and terms pages |
| `404.html` | Not-found page |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Going live

1. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then select `main` and `/ (root)`, and click **Save**.
2. After a minute or two, the site is live at `https://upgate-in.github.io/aixent.io/`.

### Custom domain (aixent.io)

1. At your domain registrar, add these DNS records for `aixent.io`:
   - `A` records pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`
   - a `CNAME` record for `www` pointing to `upgate-in.github.io`
2. In **Settings → Pages → Custom domain**, enter `aixent.io` and save. GitHub commits a `CNAME` file to `main` for you.
3. Once the DNS check passes, tick **Enforce HTTPS**.

## Demo request form

The "Book a free demo" form in the final section of `index.html` sends each request to **hello@aixent.io** through [FormSubmit](https://formsubmit.co). It needs no account or API key.

- **Activate it once.** The first time someone submits the form, FormSubmit emails an activation link to hello@aixent.io. Click it, and every later submission arrives as an email. Until then, visitors see an error with a link that opens the request as a pre-filled email to hello@aixent.io, so no request is lost.
- **Change where requests go** by editing `DEMO_ENDPOINT` and the form's `action` in `index.html`.
- Buttons that point to the form preselect its "What do you need?" field and record the plan that was clicked. These are the "Deploy … agent" buttons and the pricing buttons.

## Editing

Edit the HTML files directly and push to `main`. GitHub Pages redeploys on every push.
