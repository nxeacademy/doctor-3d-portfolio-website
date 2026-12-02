# Doctor 3D Portfolio Website

Premium portfolio website for **Dr. Amelia Hart, MBBS MD FACC —
Interventional Cardiologist in Dhaka** (Heart Care Clinic).
Dark premium medical design, Three.js 3D hero, working calculators and a
full appointment booking flow. Sample demo content — replace with the real
doctor's verified details before sale or launch.

Live: https://nxeacademy.github.io/doctor-3d-portfolio-website/

## Structure

```
index.html              Semantic page, SEO meta, Physician + FAQ JSON-LD
assets/css/style.css    Design system (CSS variables) + all styling
assets/js/main.js       Nav, reveal, counters, calculators, carousel,
                        FAQ, schedule highlight, booking with slot logic
assets/js/three-hero.js Three.js DNA helix hero (parallax, off-screen
                        pause, static fallback if WebGL/CDN unavailable)
robots.txt, sitemap.xml Search engine basics
PLAN.md                 Internal build plan (not part of the site)
```

## Run locally

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

An internet connection is needed for Google Fonts, the Three.js CDN and
the Unsplash images.

## Deploy

Static site: push this folder to the GitHub repository and serve the
`main` branch root with GitHub Pages. No build step, no server code.

## Backup

Keep a zipped copy of this whole folder (project backup) and the Git
history in the repository; either one restores the full site.
