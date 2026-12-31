# Portfolio site

Single page, plain HTML, CSS and JavaScript. No build step: open `index.html`.

| File | What it holds |
|---|---|
| `index.html` | All the text and links |
| `css/style.css` | Layout and colours |
| `js/core.js` | Shared state and drawing helpers |
| `js/charts.js` | One chart per section |
| `js/fuel-data.js` | Real diesel prices for the first project |
| `js/main.js` | Scroll, transitions, section label |

## Add a project

1. **Colour:** add one in `css/style.css` (`:root`) and in `C` in `js/core.js`.
2. **Text:** in `index.html`, copy the sections of one project (`p-gym`, `gym`, `gym-build`, `gym-proof`), paste them after it and change the ids to a new key, for example `p-new`, `new`, `new-build`, `new-proof`. "Project 3 of 4" and the menu label update by themselves.
3. **Diagram:** add the key to `PIPES` in `js/charts.js`, with five steps. This creates the "How it was built" chart.
4. **Finding:** add a chart for `new` to `SCENES`, or leave that section out.
5. **Image:** save the dashboard in `images/` and copy one `<figure class="shot">`, with `data-for="new-proof"`. Change the `<noscript>` image too.
6. **Video (optional):** copy the `gym-video` section and its `<figure class="shot">`, and change the ids to `new-video`. It plays without sound while its section is on screen.
7. **Index:** add a line to the list in `#questions`, and change "Three" in the text above it and in the two descriptions in `<head>`.
