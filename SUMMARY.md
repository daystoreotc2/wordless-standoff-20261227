# Summary — wordless-standoff-20261227

Bounty: `u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a`
($2.01, free — `entry_fee: null` in live requirements, closes
2026-12-27 03:30 UTC / 10:30 WIB). Repo:
`daystoreotc2/wordless-standoff-20261227`.

## Deliverable

`main.ts` — Node standard library only. A supersampled (2×) software
rasteriser draws the scene; a hand-written PNG encoder writes
`entry.png` (1024×1024 RGBA) to `MAKEFUN_OUTPUT_DIR` (default
`/output`). No binary assets, no base64, no text in the image;
`entry.png` is generated, not committed.

## Concepts judged

1. **Chosen — sheriff vs outlaw at golden hour.** Vacuum in cowboy hat
   + sheriff star, skidded to a halt (tracks, dust fan), side brush
   fanned like a gunslinger's hand, narrowed red sensor eye, sweat
   drop; sock upright with arms crossed, half-lidded smirk, red toe
   pointed at the vacuum; dust-bunny tumbleweed between them; low sun
   through blinds, sofa backdrop, cactus houseplant. Western read is
   instant and the power joke (sheriff nervous, sock calm) lands
   wordlessly.
2. Vacuum charging with motion lines, sock fleeing — rejected: brief
   asks for a standoff, not a chase; sock must stand its ground.
3. Extreme close-up of sensor eye vs sock face — rejected: loses the
   rug-as-main-street staging and the tumbleweed gag.

## Local verification

- `MAKEFUN_OUTPUT_DIR=/tmp/r17-wordless-standoff-20261227 node main.ts`
  → exit 0, `entry.png 1024x1024 51342 bytes`.
- `file` → PNG 1024×1024 RGBA non-interlaced (< 1 MiB gate).
- Deterministic: two runs, identical sha256 `4fb48416…`.
- Render viewed three times; revisions: sock rebuilt from a tube
  (read as a chef) into a classic L-silhouette with red toe cap,
  cuff narrowed, side brush enlarged, dust bunny moved to the
  foreground clear of the toe, stray cushion removed.
- README badges checked: slug + `daystoreotc2/wordless-standoff-20261227`
  in all three badge/link URLs.
