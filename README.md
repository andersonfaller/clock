# Clock

A clock that fills the whole window, in twenty-two styles drawn in detail: analog
watches and clocks with their movements on show, digital displays from several eras,
and artistic styles. It always shows the system time.

It also keeps a **stopwatch** (with laps), a **countdown timer** and an **alarm**.
They work from a small panel in any style, and the styles that have controls of their
own — the mechanical chronograph, the liquid-crystal watch — run them on their own
pushers and buttons.

There is no build and no dependencies: plain HTML, CSS and JavaScript (ES modules),
drawn with Canvas 2D and ready for high-density screens.

## Running it

The modules have to be served over HTTP (opening the file directly will not work):

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Any static server will do (GitHub Pages, Netlify, `npx serve`…).

## Controls

The controls stay out of the way: the three buttons in the bottom-right corner appear
only when the mouse moves or the screen is touched, and fade out again after a few
seconds (so does the cursor).

| Action | How |
| --- | --- |
| Choose a style | the clock-face button, or **S** (or **E**) |
| Next / previous style | **→** / **←** (or **↓** / **↑**), or swipe |
| Stopwatch, timer and alarm | the stopwatch button, or **T** |
| Start / stop the stopwatch | **Space** |
| Lap / reset the stopwatch | **R** (or **L**): a lap while running, reset when stopped |
| Full screen | the corner button, or **F** |
| Close a panel / silence the alarm | **Esc** (a panel also closes on a click outside it) |
| 12-hour / 24-hour | the “24-hour” option in the style panel (digital styles) |

The chosen style is saved in the browser and in the address (`#nixie`,
`#astrolabe`…), so a favourite can be bookmarked or shared as a direct link. Links
with the earlier style names still work. In full screen the display is kept awake
(where the browser allows it).

### Stopwatch, timer and alarm

- **Stopwatch** — start, stop, laps (up to 99, with the best and worst marked) and
  reset. It keeps counting while another style is showing, and even when the page is
  closed and opened again.
- **Timer** — presets from 1 minute to 1 hour, −1 min / +10 s / +1 min nudges, pause
  and resume. When it reaches zero it beeps and shows a banner.
- **Alarm** — rings every day at the time shown on the clock, with a 5-minute snooze.
  Sound needs one click or key press on the page first (a browser rule).

While a function is running and the panel is closed, a small readout sits in the
bottom-left corner — unless the style already shows it on its own dial or screen.

## Styles

**Analog**

- **Skeleton** — an openworked mechanical movement: mainspring barrel, gear train with
  the real ratios, Swiss lever escapement and a balance beating 18,000 times an hour,
  bridges with Côtes de Genève, perlage, jewels and blued screws.
- **Chronograph** — a steel racing chronograph with a tachymeter bezel, three subdials
  and a split-seconds hand, and **working pushers**: the one at 2 o’clock starts and
  stops, the one at 4 resets (with a flyback), and the one at 10 splits a lap and
  then catches up. It runs the same stopwatch as the panel.
- **Regulator** — a wall clock in a walnut case with a regulator dial and, through a
  window, the Graham escapement: the escape wheel advances half a tooth with each
  swing of the gridiron pendulum, which crosses the centre once a second. The weight
  drops over the week.
- **Guilloché** — a classic wristwatch: rose-engine guilloché dial, blued Breguet
  hands, date and the real moon phase.
- **Astrolabe** — an astronomical clock: the sky projected for your latitude
  (estimated from the time zone), with daylight, twilights and unequal hours; the
  rete with the ecliptic and the stars turns with sidereal time; the golden hand
  carries the Sun and the silver one the Moon, in its phase. In portrait it gains a
  calendar disc.
- **Station** — a railway clock hanging under the iron roof of a station at dusk,
  with 13–24 figures, a jumping minute hand and a seconds hand that sweeps round and
  waits at the top of each minute. The name board shows your time zone’s city.
- **Bauhaus** — a wall clock reduced to essentials.

**Digital**

- **Nixie** — cold-cathode neon tubes, with stacked cathodes and mesh.
- **Split-flap** — a board of flaps that turn one by one, with day and month.
- **Fluorescent** — a VFD display with annunciators (the bell lights when the alarm is
  set), filaments and smoked acrylic.
- **Liquid crystal** — a resin digital watch with **working buttons**: MODE cycles
  through time, chronograph (with split times), timer and alarm; START·STOP and
  LAP·RESET do what they say in each mode; LIGHT (or a click on the face) turns on
  the backlight.
- **LED matrix** — an LED sign with the date scrolling by.
- **Terminal** — a green-phosphor CRT running a shell: the time in big block
  characters, and the status of the stopwatch, timer and alarm.
- **Binary** — blue LEDs on a circuit board, each digit in binary-coded decimal.
- **Word clock** — the time spelled out on a grid of letters.

**Art**

- **Dada** — a collage of cut-outs, tickets, stamps and gears; ransom-note numbers;
  the arrangement reshuffles every hour (or on a click).
- **Surreal** — a melting pocket watch on a stone block, on a plain at dusk, with the
  Moon in the day’s phase.
- **Neoplastic** — a De Stijl composition that re-divides every hour and recolours
  every minute; the seconds grow in a blue bar.
- **Constructivist** — a poster in red, black and cream: a black disc for the dial,
  a red wedge for the hour, the time in ruler-built figures across a diagonal band.
- **Art Deco** — an onyx and gold mantel clock with a sunburst dial.
- **Pop** — a comic-book alarm clock in halftone; “TICK!” and “TOCK!” every second,
  the time spelled out in a speech balloon and the bells ringing on the hour.
- **Op art** — black and white concentric rings, warped by a lens that orbits with
  the seconds.

## Testing

Two parameters in the address help to see a style at another time:

- `?t=10:09:30` sets the clock to that time (an ISO date works too, as in
  `?t=2026-12-24T23:59:50`) and keeps counting from there;
- `?speed=60` speeds time up (60× here: one minute per second).

Example: `http://localhost:8000/?t=11:59:55#pop`.

## Credits

The Dada collage reuses and adapts the painting code and cut-outs from the game
[dada-chess](https://github.com/andersonfaller/dada-chess) (`js/lib/paint.js`,
`js/lib/rng.js` and `js/lib/collage.js`).
