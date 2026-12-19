# Road Fury — Career (v2.0.2)

Original browser-based arcade motorcycle combat racer. No downloads, external dependencies, accounts, or server required.

## Play
Open `index.html` in a browser, or serve the repository using any static server. The GitHub Pages demo is [Road Fury](https://maneeshnandan.github.io/road-fury/).

| Action | Keyboard | Touch |
|---|---|---|
| Throttle | W / ↑ | Gas |
| Brake | S / ↓ | Brake |
| Steer | A D / ← → | Left / right |
| Strike | Q / E | L / R strike |
| Boost | Shift / Space | Boost |
| Pause | Escape | Pause |

Hold throttle. Match a rival's speed, move beside them, and strike toward their side. Watch oncoming traffic and damage. Boost consumes nitro, which gradually refills. High speed and strikes build police heat.

## Version 2 — Career and garage

- Four motorcycles, each with different speed, acceleration, handling, durability and visual styling.
- Earn credits by finishing races, placing well, taking down rivals, keeping your bike intact and qualifying for the first time.
- Buy motorcycles and equip your chosen ride. Upgrade the engine, tyres and frame up to three times per bike.
- Three different stages: Redline Pass (3 km), Copper Ridge (4.2 km) and Nightfall Highway (5.5 km). Qualify on one route to unlock the next.
- Starting balance: 750 credits. Your purchases, upgrades, race records, stage unlocks and selected bike are saved locally in browser storage.
- Failed races award no credits. Qualification bonuses are one-time per route, but regular race rewards may be earned repeatedly.
- Updated scenery, visible finish line, bike silhouettes and performance-based physics.
- Centered rear chase camera follows the road tangent in both race and menu, with rear-view helmet artwork.

This is a dependency-free canvas-based pseudo-3D **single-player** arcade game; career data is local to your browser, not a shared leaderboard or account. iOS may not support the browser fullscreen API. The game has original artwork and synthesized audio.
Mobile update: iOS HUD text selection and touch callouts are suppressed during play; multi-touch inputs release when a finger lifts, cancels or slides away. Roadside scenery is kept clear of the rideable shoulder and the rider is always rendered above foreground props.
