# DOLBi project page

Static project page for **DOLBi: Demonstration-Based Object-centric Learning for Bimanual Manipulation**.

## Structure

```
index.html              page skeleton (sections + data-bind slots)
data/content.json       all text, numbers, links and media paths
static/css/style.css    design tokens and layout
static/js/main.js       renders content.json into index.html
static/fonts/           Plus Jakarta Sans (OFL), JetBrains Mono
static/images/          paper figures (webp), og.jpg link preview, favicon.ico / favicon-*.png (RWH logo)
static/videos/          web-encoded clips + poster .jpg for each
  hero/       four clips behind the title (first slide of video.pptx)
  hello_robot.mp4  waving robot at the bottom of the page
  rollouts/   UR5e–UR5e rollouts per task
  cross/      franka_*, human_*, suction_* per task
  demos/      pose_* (6D tracking overlay), wild_* (raw phone demos)
  sim/        ten CoppeliaSim tasks (slide 24 of the 2026-05-21 deck)
```

## Editing content

Almost everything lives in `data/content.json`:

- `meta.links`: set `"url"` for Paper when the arXiv link exists. An empty URL shows the button as "(soon)".
- `meta.authors[].url` and `meta.affiliations`: add homepages and affiliations.
- `overview.youtube`: put a YouTube video ID here to embed YouTube instead of the local MP4.
- `realWorld.tasks[].videos`, `crossEmbodiment.configs[].videos`: add or swap clips.
- `bibtex`: update once the venue is known.

## Local preview

The page loads `content.json` with `fetch`, so opening `index.html` by double-click will not work.

```
python -m http.server 8000
# open http://localhost:8000
```

## Re-encoding a new clip

```
ffmpeg -i input.mp4 -an -c:v libx264 -preset veryfast -crf 22 \
  -vf "scale='min(960,iw)':-2,fps=30,format=yuv420p" -movflags +faststart out.mp4
ffmpeg -ss 0.3 -i out.mp4 -frames:v 1 -q:v 5 out.jpg
```

## Deploy (GitHub Pages)

1. `git add . && git commit -m "Project page" && git push origin main`
2. GitHub repo → Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
3. The site appears at https://robots-oh.github.io/dolbi/ within a minute or two.

All asset paths are relative (`static/...`, `data/...`), so the page works under the `/dolbi/` sub-path
and on any other host. Only the link-preview tags in `index.html` (`og:url`, `og:image`, `canonical`)
use the absolute Pages URL; update them if the repo or domain changes.

Paths are case-sensitive on GitHub Pages (unlike Windows). Keep file names lowercase, without spaces.

`video_clip/` and `video_clip.zip` are raw sources and are git-ignored; the page only uses `static/videos/`.
