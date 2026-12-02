# Project Plan — Dr. Amelia Hart, Cardiologist Portfolio (Rebuild v2)

Internal plan only. Not published on the site itself.

## Design direction
Dark premium medical: deep navy neutrals, teal primary, coral heart accent,
Fraunces display serif + Inter body. Layered shadows, glass panels, grain,
scroll reveal, animated counters, Three.js hero with static fallback.

## Sitemap (single page, anchored sections)
Home (3D hero + stats) · About & credentials · Services (6, with fees) ·
Calculators (BMI + heart risk) · Chamber schedule · Journey (timeline) ·
Patient stories (carousel) · Health tips · FAQ · Book appointment · Contact

## User roles
Visitor (browse, calculate, book) · Patient (booking confirmation, WhatsApp
follow-up). No accounts on a static site; bookings are confirmed on screen
with a reference and handed off via WhatsApp/email links.

## Feature list
Sticky nav + mobile menu, Three.js DNA/heart hero with mouse parallax and
off-screen pause, animated stat counters, BMI calculator, heart-risk
estimator (simplified Framingham-inspired points, with disclaimer), weekly
schedule with today highlighted, testimonial carousel, FAQ accordion,
appointment booking with day-based slot logic (Fri closed, Thu half day,
past slots filtered for today, some slots shown booked), inline validation,
booking reference + copy + WhatsApp actions.

## Data model
Static site: no server database. All state lives in the browser session.
Demo content is labelled in the top banner and footer; replace names,
fees, phone and address with the real doctor's verified details before sale.

## Tech stack
Plain HTML/CSS/JS in a multi-file structure (assets/css, assets/js),
Three.js via CDN for the hero, Google Fonts, hosted on GitHub Pages.
GitHub Pages is static-only, so no PHP/MySQL runs there; the booking flow
is implemented fully client-side as the working equivalent.

## SEO
Unique title/description, canonical, Open Graph, Twitter cards,
Physician + FAQPage JSON-LD, sitemap.xml, robots.txt, semantic landmarks,
labelled form controls, alt text on every image.
