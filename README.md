# Hadi Moalpour

Static Persian RTL portfolio for GitHub Pages. The website uses local fonts, images and MP4s. No build command is required.

## Local preview

Open `index.html` directly or run the following command in the project folder with Node.js installed.

```sh
npx --yes http-server@14.1.1 . -a 127.0.0.1 -p 4173 -c-1 -d false --no-dotfiles
```

Visit [the local preview](http://127.0.0.1:4173/). Press Ctrl+C in that terminal to stop the server.

## GitHub Pages

Push the site to your GitHub repository with `index.html` in its root. In Settings → Pages, choose deployment from a branch, select the branch containing the site and the `/ (root)` folder, then save. Keep `.nojekyll` in the root. All asset URLs are relative to the site directory.

## Content

- Edit the Persian text and the three Telegram anchors in `index.html`. The current destination is [@oneatem](https://t.me/oneatem).
- Replace the demo files in `media/` with matching MP4 and JPG pairs. Use H.264 MP4 with fast start and AAC if audio is needed. The story and brand slots are landscape. The short slot is portrait.
- The silent hero uses `loop.mp4` or `loop-small.mp4` and their first-frame JPG posters. It pauses offscreen, during gallery playback, and in hidden tabs. Reduced motion and data saver use a still. The original reel remains in the media folder for editing.
- When changing gallery media, update poster descriptions and duration labels in `index.html`. Keep the demo labels until footage has been replaced with approved work.
- `styles.css` contains layout and motion. `portfolio.js` manages playback. Native controls provide volume and fullscreen where supported by the browser.

## Demo sources and typography

The demo footage comes from Pexels. The reel combines cottonbro studio clips 5940954, 4488715 and 10378612 with a synthesized backing track. The gallery uses cottonbro studio clips 4488715 and 10378612 and paashuu clip 28879317. These clips are placeholders for the design.

Vazirmatn and Albert Sans are bundled with their licenses in `fonts/`.
