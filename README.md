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

To use a real model, get an API key from [console.groq.com](https://console.groq.com) and paste it into the form. The key and your draft stay in memory for the current visit, including after a failed request or returning from a report. They are not saved to browser storage. Don't put a key in a `.env` file: anything in a `VITE_` variable ends up in the public JavaScript.

## How it works

- **React + Vite + Tailwind**, with light and dark themes. Everything runs in the browser; there is no server.
- **PDF reading:** PDF.js extracts embedded text in the browser. Scanned pages can use local English OCR through Tesseract.js. The upload control shows actual page/OCR progress and prevents submission while reading is unfinished.
- **Coverage notes:** the form and finished report identify unread pages, extraction cutoffs, shortened typed fields, and text omitted from the model request. These notes are also included in printed/exported reports and do not depend on the model repeating them.
- **Draft recovery:** the parent screen owns the entered fields and reports, so switching to loading or an error preserves the draft. Removing a report removes it from the next request.
- **Models:** Groq's `openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b`. Groq retires models often, so update `TEXT_MODELS` in `src/services/ai.js` if requests start failing.
- **Structured output:** the model returns JSON in a fixed schema, which the app validates and renders into the report.

Only PDFs are accepted. Image-based PDFs are supported through OCR; direct image uploads are not. OCR currently supports English. Check recognized names and numbers against the original report.

Uploads are limited to five files of 5 MiB each, 30 pages and 40,000 retained characters per PDF. OCR rendering is capped at four million pixels and 4,096 pixels per dimension, with a two-minute OCR budget per file and 45-second operation limits. A file with no readable text is rejected with an explanation. The combined document input is capped at 40,000 characters, each typed narrative at 4,000 characters, and the generated response at 4,096 tokens.

OCR workers, cores, and English language data are copied from npm dependencies into `public/ocr/` automatically during installation and before dev/build. They are served by the app itself; no OCR CDN or image-processing service is used. Generated assets are git-ignored.

## Security

Hardened with [agent-security-skill](https://github.com/Karthwox/agent-security-skill). Details are in [SECURITY.md](SECURITY.md).

- **No API key in the code or the build.** Users bring their own key, and `.env` files are git-ignored.
- **Model output treated as untrusted.** Its HTML is sanitized with DOMPurify, and every field is checked against the expected shape. In testing, a malicious response that ran code in the original version is now neutralised.
- **Uploads checked by content,** not file name, and capped in size, count and pages.
- **Removed files are really removed.** Previously, a file removed from the list was still sent to the AI.
- **Content Security Policy** on the production build. PDF/OCR workers and language assets come from the app's own origin. WebAssembly compilation is enabled for OCR; JavaScript eval remains disabled.
- **No patient data in the console,** and dependency vulnerabilities fixed (`npm audit` is clean).

## License

MIT. See [LICENSE](LICENSE).

## Checks

```bash
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:browser
```

Browser tests run against the production build with its CSP, use synthetic PDFs and mocked model responses, and exercise real OCR without sending a patient record or real API key to a provider. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can select an already installed Chromium/Chrome executable.
