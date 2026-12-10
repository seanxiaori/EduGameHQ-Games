# ONOFF

Created by Daniel Marino and Brad Dunbar for js13kGames 2018.

Upstream source: https://github.com/starzonmyarmz/js13k-2018

Vendored revision: `cb1e2e4615af6195aeb0dade06c08738511dd3b6`

The original game, artwork, and sounds are included under the MIT license in
`LICENSE`. The adapted TinyMusic implementation in `src/tinymusic.js` carries
Kevin Ennis's separate MIT notice in `LICENSE-TinyMusic`.

The EduGameHQ build saves the next campaign level in the browser, supports
clicking Start, and reports campaign starts and finishes to the parent page.
The original level data is retained. Gameplay runs at a fixed 60 Hz to keep
jump distances consistent on high-refresh displays. The custom level editor
uses a separate play state and leaves campaign progress intact.
