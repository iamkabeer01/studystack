# StudyStack

[Open StudyStack](https://iamkabeer01.github.io/studystack/) to practice 350 illustrated interview questions. Search by topic, filter by difficulty and save progress in your browser.

| Course | Questions | Chapters | Study guide |
| --- | ---: | ---: | --- |
| [The System Design](https://iamkabeer01.github.io/studystack/system-design.html) | 200 | 15 | [PDF](https://iamkabeer01.github.io/studystack/the-system-design.pdf) |
| [AI Engineering](https://iamkabeer01.github.io/studystack/ai-engineering.html) | 150 | 14 | [PDF](https://iamkabeer01.github.io/studystack/ai-engineering.pdf) |

## Hosting

Pushes to `main` run [Publish StudyStack](https://github.com/iamkabeer01/studystack/actions/workflows/pages.yml). GitHub Actions sets `NEXT_PUBLIC_BASE_PATH=/studystack`, generates the diagrams and PDFs, tests the export and publishes `out/` to GitHub Pages. For a different project URL, change the prefix in `.github/workflows/pages.yml` and select GitHub Actions in the repository's Pages settings.

For local or root hosting, leave `NEXT_PUBLIC_BASE_PATH` unset. Publish the contents of `out/` including `_next/`, both course folders, HTML files and PDFs. No server-side routing, database, external fonts or account is needed. Bookmarks, progress, the last question and theme are local to the browser and origin.

To preview the built files, run `python -m http.server 4077 --bind 127.0.0.1 --directory out` from the repository root and visit http://127.0.0.1:4077/.

## Rebuild

Use Node 22.13+ and Chrome, Chromium or Edge. Set `CHROME_PATH` if the browser executable is in a nonstandard location. Course introductions and the diagram renderer are included in `content/theses.json` and `scripts/render-diagram.mjs`.

```sh
npm ci
npm run build
npm test
```

`npm run dev` starts Next.js in development mode. After editing course records, restart it to recompile lessons. `npm run build` refreshes the downloadable book. No build tools are needed at the destination host.

## Course data

`content/practice/<slug>.psv` holds `number|plain-language explanation|spoken interview answer`. Its matching `.scenes` file lists the number, layout (`steps` for a sequence or `map` for a comparison) and three drawing names from `components/Picture.js` in the order of the lesson points. The HTML walkthrough supports pause, play and reduced motion. The printable edition includes both answers, the static SVG and the three captions.

`content/questions.json` supplies the 15 ordered chapters, question IDs, wording and difficulty. The top-level `.txt` files contain `number thesis related1 related2|headline|label:detail|label:detail|label:detail|explanation|mistake;mistake`. A zero thesis selects an independently written introduction. `content/notes/` supplies interview intent and examples, `content/decisions/` the final trade-off and `content/signals.psv` four listening points. Figures are compiled in `scripts/diagrams.mjs`.

`content/ai/questions.json` supplies the 14 AI Engineering chapters. Each numbered `.psv` file uses `number related1 related2 type|headline|why|intro|label:detail|label:detail|label:detail|example|explanation|decision|checks|mistakes`. Separate the four checks and two mistakes with semicolons within their fields. `application.txt` holds the closing examples by number. `scripts/ai-course.mjs` and `scripts/ai-diagrams.mjs` produce the lessons and figures.

For another course, add an entry in `catalog.mjs` with a distinct slug, title, description, chapters, art and PDF name. Give it a separate compiler producing `.book/<slug>.json` with the same lesson fields and `public/<slug>/figures/<id>.svg`. Invoke that compiler from `prepare-course`. The library, course switcher, progress storage and book generator use the catalog. Each course index is at `/<slug>.html`.
