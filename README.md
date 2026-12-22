# NeuroContext

NeuroContext is a web app that helps neurodivergent people, especially autistic and ADHD users, understand implicit language — including but not limited to idioms, figurative speech, sarcasm, and social cues in text — by breaking them down into clear, literal explanations.

## Why I'm Building This

I'm autistic, and growing up, I struggled with English reading comprehension — especially idioms, figurative language, and picking up on social cues in text and conversation. Over time, I significantly improved, but I remember how disorienting it was to read something and know every word individually while still missing what it actually meant.

Most existing tools for autism and ADHD focus on sensory regulation or social-script practice. NeuroContext is different: it's about decoding *meaning* — helping users understand what's actually being said beneath the literal words, whether that's an idiom, a sarcastic remark, or an implied social cue.

This project started as an evolution of **AutiKit**, a tool I built in 3 hours at the February 2026 Anthropic Claude Code Portland Hackathon (placed 6th out of 125 hackers).
- GitHub: [github.com/harry23yu/autikit](https://github.com/harry23yu/autikit)
- Live demo: [autikit.onrender.com](https://autikit.onrender.com/)

NeuroContext takes that initial idea and rebuilds it as a more complete, production-style tool. It also helps people who are learning English.

Live at [neurocontext.app](https://neurocontext.app/).

## What It Does

- **Paste short text** (up to 1,000 characters): each example of implicit language like idioms, sarcasm, or social cues is explained in plain terms.
- **Paste longer text with context** (up to 10,000 characters): the same explanations, plus a summary and key points. You can add a note about where the text is from.
- **Upload a PDF** (up to 10,000 characters of text and 500 KB): the same output as longer text.

## Chrome Extension

The `extension/` folder contains a Chrome extension (Manifest V3) that brings the same explanations to any web page. Highlight text, click the NeuroContext button that appears, and the results open in a panel. The toolbar popup can also paste text or analyze a PDF open in the current tab.

It uses the same credits and login as the website, and signed-in results are saved to your history. The extension sends text to NeuroContext's server only when you click Analyze.

**Status:** submitted to the Chrome Web Store and awaiting review. It isn't published yet, so it isn't available to install from the store. Until then, you can run it unpacked from the `extension/` folder in developer mode.

Limitations:
- The highlight button doesn't appear in Chrome's built-in PDF viewer, Google Sheets, or Google Slides. Use the toolbar popup for those.
- Google Docs support is best-effort, and works best in the default light theme.
- Logout only works in the copy installed from the Chrome Web Store, because the server accepts logout requests from one extension ID. It won't work in a copy loaded in developer mode.

## Plans and Credits

| Plan | Price | Credits per week | History kept |
|---|---|---|---|
| Visitor (no account) | Free | 10 | Not saved |
| Free account | Free | 20 | 7 days |
| Silver | $9/month | 100 | 30 days |
| Gold | $16/month | 200 | Unlimited |

Credits reset every Monday at 12:00 a.m. Pacific Time. Visitors without an account are limited by both a per-browser count and a per-IP-address count, so clearing cookies or using a private window doesn't reset the limit. Sign-up is limited to gmail.com addresses, and each account needs a verified email.

Paid plans are monthly subscriptions billed through Stripe. Upgrades take effect immediately, prorated. Downgrades and cancellations take effect at the end of the billing period. Deleting an account is permanent.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** CSS Modules and Tailwind CSS 4
- **AI:** Anthropic Claude API
- **Database:** Postgres (Supabase), accessed with Drizzle ORM
- **Auth:** email and password, with a 6-digit email verification code; sessions use signed cookies (jose)
- **Payments:** Stripe (Checkout, customer portal, subscription schedules, webhooks)
- **Email:** Resend
- **PDFs:** pdf-parse
- **Hosting:** Vercel
- **Chrome extension:** plain JavaScript, Manifest V3

## Pages

- `/` — landing page
- `/app` — the actual tool
- `/signup`, `/login`, `/verify` — accounts
- `/pricing` — plans
- `/account` — current plan, billing, account deletion
- `/history` — saved results (signed-in users)
- `/faq`, `/privacy`, `/terms` — information pages

## Roadmap

**Done**
- Paid plans
- Landing page
- FAQ
- History
- Privacy policy and terms
- Sign-up and email verification

**In review**
- Chrome extension that explains highlighted text on any web page (submitted to the Chrome Web Store, not yet published)

**Planned improvements**
- Option to reset password
- History displays time of each analysis in the user's time zone instead of UTC Time

## Status

🚀 Live. The explainer, visitor use, account sign-up, and paid-plan checkout are working. Verification codes are sent from an address on neurocontext.app, which is verified in Resend. Sign-up is limited to gmail.com addresses, because some university mail systems were blocking the verification codes.

The Chrome extension is version 0.23.0. It's under Chrome Web Store review and isn't published yet.

## Author

Built by Harry Yu, a CS student at Oregon State University. Feedback is welcome at [harry23yu@gmail.com](mailto:harry23yu@gmail.com).