# Kridashala — Preschool Website

A modern, premium, fully responsive preschool website built with **pure HTML, CSS and vanilla JavaScript** — no frameworks, no Bootstrap, no build step.

## Run locally

Any static server works:

```bash
npx serve .          # or
python -m http.server 8080
```

Then open http://localhost:8080. (Opening `index.html` directly also works — scripts are classic, not ES modules.)

## Structure

```
index.html                 Semantic markup for all 15 sections + SVG icon sprite + JSON-LD
css/styles.css             Design tokens (CSS variables), light/dark themes, components, responsive rules
js/components/*.js         One file per interactive component
  theme.js                 Dark mode toggle (persists, follows OS by default)
  navbar.js                Glass sticky nav, mobile menu, scroll progress, active links, back-to-top
  reveal.js                IntersectionObserver scroll reveals + lazy image fade-in
  counters.js              Animated statistic counters
  parallax.js              Pointer + scroll parallax for hero shapes/media
  journey.js               About-section milestone tabs (ARIA tabs pattern)
  timeline.js              Scroll-linked daily activities timeline
  carousel.js              Testimonials carousel (autoplay, pause, keyboard, swipe)
  gallery.js               Filterable Pinterest-style gallery
  countdown.js             Live event countdowns
  accordion.js             FAQ accordion
  forms.js                 Inquiry + newsletter validation
js/main.js                 Bootstraps every component
```

## Customising

- **Brand colours / radii / shadows**: edit the `:root` and `[data-theme="dark"]` tokens at the top of `css/styles.css`.
- **Events**: change each card's `data-date` attribute (ISO format) — countdowns update automatically.
- **Form submission**: the admission inquiry is emailed via [FormSubmit](https://formsubmit.co) to the address in the form's `action` attribute (`index.html`). The very first submission triggers a one-time activation email to that inbox — click **Activate Form** in it, and every inquiry after that is delivered. To hide the address from page source, replace it in `action` with the random alias FormSubmit gives you after activation. The site must be served over http(s) (not opened as `file://`) for submissions to work.
- **Images**: currently served from Unsplash's CDN; swap for your own photography (keep `width`/`height` attributes to avoid layout shift).
- **SEO**: update the canonical URL, Open Graph tags and JSON-LD in `<head>`, plus `robots.txt` / `sitemap.xml`.

## Accessibility

Skip link, semantic landmarks, labelled controls, visible focus rings, ARIA tabs/accordion/carousel patterns,
pausable autoplay, live regions for form/gallery feedback, AA-contrast text colours and full `prefers-reduced-motion` support.
