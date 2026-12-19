# Road Fury — Combat & Career (v3.2.0)

Original browser-based arcade motorcycle combat racer. No downloads, external dependencies, accounts, or server required.

## Play
Open `index.html` in a browser, or serve the repository using any static server. The GitHub Pages demo is [Road Fury](https://maneeshnandan.github.io/road-fury/).

| Action | Keyboard | Touch |
|---|---|---|
| Throttle | W / ↑ | Gas |
| Brake | S / ↓ | Brake |
| Steer | A D / ← → | Left / right |
| Punch | Q / E | PUNCH mode: L / R |
| Kick | Z / C | KICK mode: L / R |
| Boost | Shift / Space | Boost |
| Pause | Escape | Pause |

Hold throttle. Match a rival's speed, move beside them, and strike toward their side. Watch oncoming traffic and damage. Boost consumes nitro, which gradually refills. High speed and strikes build police heat.

## Version 3.2 — Road radar and challenges

- A road-relative radar shows cars, oncoming traffic, racers and police within 100 m ahead and 42 m behind. A white arrow represents your bike. Collision/closing alerts use relative position, lateral gap and speed; the radar is an approximate race aid, not a guarantee of a clear path.
- One bonus challenge rotates each race attempt: reach 170 km/h (120 CR), land three strikes (160 CR), or finish without a major crash (180 CR). The objective and live progress appear under the race position; bonus credits are paid only after a completed race with a satisfied objective.
- Career tracks completed challenges; existing saves, race records, healing and garage upgrades are preserved.

## Version 3.1 — Automatic recovery

- After three seconds without new damage, the rider heals at 8 percentage points per second and the bike repairs at 6 percentage points per second, up to 100%.
- Healing and repair require no consumables or input; they work while racing or stopped. New damage, including shoulder wear, restarts the delay. Recovery does not advance during countdowns, pauses or crash animations.
- The HUD shows the recovery countdown and active healing/repair, and the finish report shows restored points.
- Critical damage reaching 0% still ends the race; recovery does not provide invincibility. Existing career saves remain compatible.

## Version 3 — Combat and rivals

- Punches are faster; kicks have longer lateral reach and more damage, but a longer cooldown. On touch screens, tap the PUNCH/KICK switch above the strike controls.
- Target-direction hints, cooldown bar, combo counter and separate arm and leg animations. Chain successful strikes within three seconds; a miss or taking damage resets the chain.
- A successful race earns an extra 40 credits for each combo hit above two, capped at 200 credits. The career records your best combo.
- Seven named rivals have different speeds, handling, aggression and lane preferences. They scan for traffic, avoid nearby riders and telegraph close-range attacks.
- Severe crashes trigger a brief recovery animation and temporarily disable rider inputs. Minor contact still slows and damages the bike. Non-graphic impact sparks and post-race combat statistics add feedback.
- Compatible with the existing V2 career save; purchases and route records are kept.

Run automated regression tests with `node tests/smoke.cjs`.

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
