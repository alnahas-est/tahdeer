# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Drivers and operators** (about 30 workers: dump-truck drivers, equipment operators, a tyre-man). They use their own phones on construction sites, often outdoors in strong sun, with gloves or dusty hands. Many read Arabic, Urdu, Pashto or English only a little. They check in and out, report punctures, faults, washing and oil changes, and read their timesheet and warnings.
- **The owner** (Saudi contracting company owner), **the field supervisor**, **the accountant** and **the executive manager** (read-only reports). They use phones and computers about equally (confirmed). They approve attendance, run payroll and slips, follow trucks and jobs, and track money owed to and by the company.

## Product Purpose
Tahdeer runs the daily operation of a small contracting company with about 20 trucks: attendance on site, the truck fleet and its upkeep, payroll and slips, discipline, documents, and an accounting app (expenses, instalments, receivables from companies). Success means the owner sees everything from his phone, workers who barely use apps can still do their part, and nothing needs paper.

## Positioning
Built for one real Saudi contracting operation, end to end: from a worker's selfie check-in on site to the owner's receivables per company. It speaks Gulf Arabic, has a built-in voice assistant in the owner's own voice with highlight-only «ورّني كيف» tours, and works in four languages for the workers.

## Operating Context
- Three entry points: workers app (`index.html`), admin panel (`index.html#admin`), accounting app (`acc.html`). One PWA installed on phones (iPhone Safari and Android), also opened on desktop.
- Supabase free tier backend; static hosting on GitHub Pages. Vanilla JS and CSS, no framework, no build step.
- Printing matters: timesheets, letters, slips print on the company letterhead (owner-uploaded, private).

## Capabilities and Constraints
- Arabic RTL first; workers' UI also Urdu, Pashto (RTL) and English (LTR).
- Big, high-contrast controls for workers outdoors (confirmed priority over decoration).
- No third-party code downloads at runtime besides supabase-js; fonts must be self-hosted or already allowed.
- Offline-tolerant PWA (service worker shell cache).
- No AI features that send worker data out; voice files are static.
- Every existing feature, label and flow must keep working; e2e tests in the scratchpad cover them.

## Brand Commitments
- The owner asked for a **completely new visual identity** (confirmed): new colours and type; the company logo file stays as uploaded.
- Must not look AI-generated; should feel premium, modern, unique, with modern buttons, icons, windows and page transitions (owner's words: «شيء حديث، شيء مبهر»).
- Voice: Gulf Arabic, plain and short.

## Evidence on Hand
- Real feature set and copy across all screens. No real photos of the fleet in the repo; demo data in tests is synthetic. Never commit business data or the letterhead/stamp.

## Product Principles
1. A worker outdoors must finish his task in two taps without reading much.
2. The owner sees what needs him first: alerts, approvals, money.
3. Same vocabulary everywhere: one button shape, one icon style, one sheet behaviour across the three apps.
4. Nothing destructive happens silently; void with a reason instead of delete.

## Accessibility & Inclusion
- Low literacy and multilingual workers: icons plus short words, voice playback, large tap targets (≥48px), strong contrast in sunlight.
