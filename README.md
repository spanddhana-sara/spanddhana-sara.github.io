# spanddhana.github.io (personal site)

Plain HTML/CSS/JS. No build step.

## Preview locally
    cd ~/personal-website && python3 -m http.server 8000
    # open http://localhost:8000

## Publish on GitHub Pages
1. Create a repo named `<your-username>.github.io` (or any name).
2. Push this folder to it.
3. Repo → Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.

## Editing
- News, research, publications, background: `index.html`.
- Paper figures live in `images/papers/<paper>-<n>.webp` (cropped from the papers). Hover or tap cycles them;
  the first `<img class="slide is-active">` in each stack is the one shown at rest.
- Art and reflections: `personal.html`. Copy-paste templates are in the HTML comments.
- Colours and fonts: the tokens at the top of `assets/css/site.css`.
- Search for `TODO` to find everything still missing.
- Update the "Last updated" date in both footers when you change things.
