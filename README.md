# mijaelbueno.com

The website of Mijael Bueno, dancer, teacher and choreographer of Cuban and Latin American dances. Plain HTML, CSS and JavaScript, no libraries and nothing to build: whatever is on `main` is the website.

| File | What it holds |
|---|---|
| `index.html` | all text, one `<section>` for each of the twelve places |
| `style.css` | the look |
| `stage.js` | the films, the light between day and night, the menu |
| `dates.js` | takes past events off the page by itself (`data-until` in `index.html` is an event's last day) |
| `media/` | the films and photos; `NAME.mp4` is a film, `NAME.webp` its first picture, `NAME-cut.webp` the outline of the dancers |

To look at a change before saving it, run `python -m http.server` in this folder and open http://localhost:8000.

Films, photos and text belong to their makers and may not be reused.
