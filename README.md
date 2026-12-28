# Hadi Moalpour

A bilingual video editing portfolio on [GitHub Pages](https://thatsokdude.github.io/hadi-moalpour-portfolio/). The page uses local fonts, images and MP4s. There is no build step.

## Preview and publish

Run this command in the repository folder with Node.js installed.

```sh
npx --yes http-server@14.1.1 . -a 127.0.0.1 -p 4173 -c-1 -d false --no-dotfiles
```

Preview [Persian](http://127.0.0.1:4173/?lang=fa) and [English](http://127.0.0.1:4173/?lang=en). The language button updates the current URL and remembers the preference locally. A language in a shared URL takes priority. The message editor keeps separate drafts in memory until the page reloads. Visitors copy and send their own messages.

GitHub Pages publishes the root of `main`. Keep `.nojekyll` and use relative asset URLs. Bump asset query versions in `index.html` when updating scripts or styles.

## Adding work

Only commit files approved for public viewing, including source clips. Keep private raw footage outside the repository. Export a short web copy for each version as H.264 MP4 with fast start, plus AAC if needed. Use a still JPG at the same moment in both versions.

Add an entry to the `projects` array in `projects.js` for each piece. The first entry opens by default. Three projects appear per page. Filters and paging appear automatically as the collection grows. The player attaches videos on demand. Only three thumbnails and the selected project’s posters are needed for a page.

```js
{
  id: "project-slug",
  category: "instagram",
  title: { fa: "نام پروژه", en: "Project title" },
  note: { fa: "شرح کوتاه تدوین", en: "A short description of the edit" },
  demo: false,
  ratio: 9 / 16,
  duration: 18.5,
  synced: true,
  audio: true,
  before: "media/project-slug-source.mp4",
  beforePoster: "media/project-slug-source.jpg",
  after: "media/project-slug-edit.mp4",
  poster: "media/project-slug-edit.jpg",
},
```

- Give every project a unique `id`. The built-in categories are `youtube`, `instagram`, `shorts`, `motion`, `animation` and `brand`. Add other translations to `formats` in `portfolio.js`.
- Set `ratio` to the pixel width divided by the height. Use the same frame size for each version. Give durations in seconds.
- For aligned clips, use `synced: true` to enable the draggable comparison. Both clips should have the same timing and length. The edited version supplies the audio during comparison.
- For a recut, use `synced: false` and add `beforeDuration` in seconds. Switching versions preserves the relative playback position.
- For a standalone edit, omit `before` and `beforePoster` and set `synced: false`. The viewer hides comparison controls.
- Set `audio: false` for silent work. Keep `demo: true` for stock examples. Replace the fallback videos in the gallery’s `noscript` block in `index.html` when retiring the demos.

## Page content

Persian copy lives in `index.html`. English equivalents use `data-en`, `data-label-en` and `data-template-en`. Contact links go to [@oneatem](https://t.me/oneatem), WhatsApp and the phone dialer. Layout and animations live in `styles.css` and `portfolio.js`.

The silent hero uses `loop.mp4` or `loop-small.mp4` with matching first-frame JPEGs. It pauses offscreen, during gallery playback and in hidden tabs. Reduced motion and data saver use a still.

## Media credits

The demo footage comes from Pexels. The reel combines cottonbro studio clips 5940954, 4488715 and 10378612. The gallery uses cottonbro studio clips 4488715 and 10378612 and paashuu clip 28879317. The corresponding `-grade` files demonstrate color changes using the same footage.

Vazirmatn and Albert Sans are bundled with their licenses in `fonts/`.
