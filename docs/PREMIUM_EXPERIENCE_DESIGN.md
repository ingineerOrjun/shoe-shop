# Premium experience: design

Sport-luxury, minimal premium. Builds on Design System V1 and the approved Homepage V2; it does not replace them.

## Visual direction

- **The shoe leads.** Large stage, quiet stone background, no decoration competing with it.
- **Midnight means "chosen".** Selected tab, size, switch and confirmed action all turn midnight. Orange stays for the main action, the saved heart and small markers.
- **Pills only for controls that move or choose** (tabs, search, switches, quick view). Cards, buttons and fields keep the 6px corner.
- **Shadows only for things that float**: menus, the search panel, a tilted card, the toast.

## Refinements by area

| Area | Change |
|---|---|
| Header | Search opens in place and the navigation fades behind it; round icon hover; centred counts |
| Homepage | Layout unchanged. Gliding collection tabs, magnetic campaign buttons |
| Product card | Smaller heart, compact quick view, clearer sale price, button fills on hover |
| Product page | Views cross-fade; larger size buttons; colour, size and view share one selected style |
| Bag | 44px quantity buttons (were 26px), stronger total, a proper empty state |
| Checkout | Clearer field borders (3:1 or better), framed error message, real progress on the button |
| Owner area | Skeleton lists, switches, save feedback, hold to delete |

## Interaction principles

1. **Nothing is faked.** A skeleton, spinner or tick appears only when something is really loading or really finished.
2. **Feedback stays where the hand is.** The button pressed is the one that reports back.
3. **Pointer effects are extras.** Magnetic and tilt need a mouse, and carry no information.
4. **Destructive actions take effort. Shopping never does.**

## Motion tokens (`src/tokens.css`)

| Token | Value | Use |
|---|---|---|
| `--t-icon` | 160ms | Icons, small hovers |
| `--t-press` | 180ms | Button and size press |
| `--t-toggle` | 200ms | Switches |
| `--t-menu` | 220ms | Sort menu, search panel |
| `--t-search` | 300ms | Search field, phone sheet, toast |
| `--t-tab` | 320ms | Tab pill |
| `--t-tilt` | 380ms | Card returning flat |
| `--t-enter` | 400ms | Content and photos arriving |
| `--ease-out` | existing | Default |
| `--ease-spring` | small overshoot | Pill, switch thumb, magnetic return, heart |

Two things fall outside the suggested ranges on purpose: the heart's fill takes 600ms so the liquid movement can be seen, and the magnetic button settles back over 550ms.

**Reduced motion:** the site's global rule turns off all transitions and animations. Magnetic and tilt never start. Entrances animate *from* hidden, so without animation the content is simply there.

## Responsive behaviour

| | Desktop | Phone |
|---|---|---|
| Search | Expands to 440px; results in two columns | Fills the header, bag stays visible; one column |
| Sort | Opens from its button, flips up if there is no room | Bottom sheet |
| Tabs | All visible | Swipe sideways |
| Magnetic, tilt | On | Off |
