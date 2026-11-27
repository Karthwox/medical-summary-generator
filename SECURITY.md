# SECURITY.md

Security decisions for the Medical Summary Generator, kept with [agent-security-skill](https://github.com/Karthwox/agent-security-skill). Anything not listed means no access.

Exposed: no   <!-- Runs locally or as a static page; no server, no stored data. -->

## How the app is built
- A static React app. There is no server and no database.
- The browser calls the Groq API directly, using an API key the user pastes into the form.
- Uploaded PDFs are read in the browser. Only the extracted text, plus what the user typed, is sent to Groq.

## Roles
- **user:** whoever opens the page. There are no accounts.

## Access matrix
| Resource | User | Notes |
|----------|------|-------|
| Patient details typed into the form | own session only | Kept in memory; gone when the page is closed |
| Uploaded PDFs | own session only | Read in the browser; removing a file removes it from what is sent |
| Generated report | own session only | Can be printed or exported as a PDF |

## Secrets inventory
| Name | Can do | Lives in | Read by | Rotate |
|------|--------|----------|---------|--------|
| User's Groq API key | Spend on the user's Groq account | Typed into the form; held in memory for that request only | The browser, sent only to `api.groq.com` | At console.groq.com |

- No key is ever bundled. The app does not read `VITE_` variables, because Vite copies them into the public JavaScript.
- `.env` and `.env.*` are git-ignored.

## Abuse surface
| Path | Caller | Cost / risk | Limit |
|------|--------|-------------|-------|
| Groq request | user, with their own key | Spend on their own account | Output capped at 4,096 tokens; each form field 4,000 characters; all document text 40,000 characters |
| PDF upload | user | Browser memory and CPU | 5 files of 5 MB each; first 30 pages per PDF; type checked from the file's bytes |

## Untrusted model output
- Uploaded documents can contain text that tries to instruct the model (prompt injection). The prompt tells the model to treat documents as data, but the app does not rely on that.
- The model's JSON is checked against the expected shape. Every field is converted to plain text with a length cap.
- The only HTML rendered is the narrative `content`, sanitized with DOMPurify. Allowed tags: `p, b, strong, i, em, ul, ol, li, br`. No attributes are allowed. Everything else is rendered as text by React.
- Patient data and model responses are never written to the browser console.

## Browser hardening (production build)
- Content Security Policy: scripts only from the site itself; network calls only to the site and `https://api.groq.com`; no plugins. Added at build time, since dev mode needs inline scripts.
- `Referrer-Policy: no-referrer`.
- The PDF.js worker is bundled with the app instead of loaded from a CDN.

## Dependencies
- `npm audit` findings in jsPDF (pulled in by html2pdf.js) were fixed with non-breaking updates. Audit is clean as of November 2026.
- Added `dompurify` for sanitizing HTML.

## Assumptions
- Users bring their own Groq key, so there is no shared key to protect or spend.
- The demo report is fictional.

## Deferrals
These must be done if this is ever offered as a hosted service with a shared key:
- Move the Groq call to a small server, so the key never reaches the browser; add per-user rate limits and a spend cap.
- Set the CSP and other headers as real HTTP headers on the host.

## Known limitation
- Image uploads are disabled: Groq currently lists no vision model (its Llama vision models were retired in 2025 and 2026). Upload PDFs instead.

## Accepted risks
None.
