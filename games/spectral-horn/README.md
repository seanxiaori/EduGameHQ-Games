# Spectral Horn

Created by Filip Paulů. Source revision `dc14d414a576cf4e59c410b509b87771107cd3f2`
from [ingSlonik/spectral-horn](https://github.com/ingSlonik/spectral-horn).
The original MIT license is included in `LICENSE`.

This build keeps the upstream 17 optics puzzles and procedurally generated
graphics and audio. It adds desktop keyboard controls, automatic resume at the
first unfinished experiment, and events for the site's play history.

Build the hosting files from this directory with
`npx vite@5.4.19 build source --base ./ --outDir ../.build`.
Copy the generated HTML and referenced assets into this directory before
publishing. The build includes the shared EduGameHQ game progress bridge.
