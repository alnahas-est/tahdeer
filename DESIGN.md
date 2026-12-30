# Design: «دفتر السندات» (v8)

The app is the company's receipt book made live: every record looks like the carbon copy it replaces (سند قبض، سند صرف، كشف حضور). Tokens live in `world.css` (loaded last, after `style.css`, `acc.css`, `theme.css`); older files keep layout, `world.css` owns the look.

## Colour
| Role | Token | Value | Use |
|---|---|---|---|
| Shell | `--canary` | `#FFD83D` | Top bar of every screen, active nav pill, worker check-in ring |
| Ink | `--ink` | `#141518` | Text, primary buttons, bottom nav, app mark |
| Ground | `--ground` | `#ECEDEF` | Page background |
| Paper | `--paper` | `#FFFFFF` | Cards, sheets, inputs |
| Pen | `--pen` | `#2D3FD8` | Links, focus ring, checkboxes, caret |
| Stamp | `--stamp` | `#D4202D` | Critical, errors, badges, overdue numbers |
| Money ply | `--ply-y` / `--ply-y-ink` | `#FFF1B0` / `#6B5200` | Money, warnings, slips, snapshot bar |
| Problem ply | `--ply-p` / `--ply-p-ink` | `#FFDCE4` / `#9B1437` | Absence, faults, late |
| Done ply | `--ply-g` / `--ply-g-ink` | `#D5F0DA` / `#17602F` | Present, paid, approved |
| Info ply | `--ply-b` / `--ply-b-ink` | `#DFE5FF` / `#2233B5` | Hints, neutral icons, leave |

Legacy names (`--navy`, `--gold`, `--t-*`, `--red`, `--green`) are mapped onto these in `world.css`; do not reintroduce navy.

## Type
- Alexandria (self-hosted `fonts/`, Arabic + Latin, variable 100–900) for all UI. Weights: 400 body, 500 labels, 600 buttons, 700 titles and figures.
- Pashto falls back to Noto Kufi Arabic (`Kufi`), which covers its letters; Urdu keeps its existing stack.
- Figures use tabular numerals.

## Shape and depth
- Radius 12px (controls) / 14px (cards) / 18px (sheet top). Crisp 1.5px borders (`--line`, `--line2`) instead of soft shadows.
- No one-sided bars; state shows as a full border tint or ply background.

## Signature
- **Perforation**: the yellow bar ends in a torn-edge row of notches (`.ahead::after`, `.ach::after`, `.whead::after`); every bottom sheet starts with a dotted tear line (`.sheet::before`). Use it only there.
- The app mark: ink square, yellow A, white crossbar, a row of yellow perforation dots (`brandMark` in `brand.js`, `icon-*.png`, `acc-icon-*.png` inverted on yellow).
- The company's own logo (`logoWord`) and letterhead stay in their original colours for printed documents.

## Components
- Primary button: ink, white text, 50px tall, press scales to .97. Secondary (`.ghost`): paper with `--line2` border. Gold button: canary with ink text.
- Bottom nav: floating ink bar, active item is a canary pill.
- KPI tiles tint by meaning: `b.green` → done ply, `b.amber` → money ply, `b.red` → problem ply.
- Tiles and quick actions rotate icon wells through the four plies.

## Motion
- Page enter: content rises 10px and fades in, 380ms, `cubic-bezier(.16,1,.3,1)`, children staggered 30ms. Sheets slide 56px with the same curve. Reduced motion turns it off.
