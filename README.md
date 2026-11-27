# Medical Summary Generator

Medical records are written for doctors. This app helps a **patient** understand theirs. Enter your symptoms, medicines and lab results, or upload report PDFs, and an LLM turns them into a plain-language summary:

- **one sentence** on what happened
- **your medicines:** what each one does and why it was likely prescribed
- **your test results:** each number marked high, normal or low, with what it means
- **questions to ask your doctor**
- **warning signs** that mean you should get help promptly

The report can be printed or saved as a PDF. It explains your records; it is **not medical advice** and does not replace your doctor.

Built in 2025 as a personal project.

## Try it

Requires Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. To see a sample report without an API key, type `mock` in the API key field.

To use a real model, get a free API key from [console.groq.com](https://console.groq.com) and paste it into the form. The key is used only for that request and is never saved. Don't put it in a `.env` file: anything in a `VITE_` variable ends up in the public JavaScript.

## How it works

- **React + Vite + Tailwind**, with light and dark themes. Everything runs in the browser; there is no server.
- **PDF reading:** pdf.js extracts the text from uploaded reports in the browser.
- **Models:** Groq's `openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b`. Groq retires models often, so update `TEXT_MODELS` in `src/services/ai.js` if requests start failing.
- **Structured output:** the model returns JSON in a fixed schema, which the app validates and renders into the report.

Image uploads are currently disabled, because Groq lists no vision model right now. Upload PDFs instead.

## Security

Hardened with [agent-security-skill](https://github.com/Karthwox/agent-security-skill). Details are in [SECURITY.md](SECURITY.md).

- **No API key in the code or the build.** Users bring their own key, and `.env` files are git-ignored.
- **Model output treated as untrusted.** Its HTML is sanitized with DOMPurify, and every field is checked against the expected shape. In testing, a malicious response that ran code in the original version is now neutralised.
- **Uploads checked by content,** not file name, and capped in size, count and pages.
- **Removed files are really removed.** Previously, a file removed from the list was still sent to the AI.
- **Content Security Policy** on the production build. The PDF worker is bundled rather than loaded from a CDN.
- **No patient data in the console,** and dependency vulnerabilities fixed (`npm audit` is clean).

## License

MIT. See [LICENSE](LICENSE).
