# Motoline Showcase Release

Motoline is currently packaged as a polished local browser showcase: one continuous two-way motorcycle race with changing light, dense forest scenery, rivals, traffic, hazards, coins, checkpoints, nitro, gyro steering, garage customization, music, effects and a controlled finish/damage result flow.

## Run it

```powershell
cd "D:\Game\MotoLine"
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173/`.

For a production build check:

```powershell
npm run check
npm run assets
npm run build
npm run preview
```

## Showcase acceptance checklist

- Motoline branding appears in the title, logo, HUD, garage and settings.
- The landing screen has one race CTA and no mode selector.
- The race begins with a countdown and ends with a deceleration/result transition.
- Same-direction rival bikes affect position; opposite-direction traffic is cars only.
- Guardrails and road hazards damage the bike without allowing the rider to leave the road.
- The atmosphere transitions through clear, night and morning without changing acceleration or input response; no heavy weather particle pass runs during gameplay.
- Nitro audio stops with Shift release.
- The supplied music, impact, checkpoint, motorcycle and rider assets load from the organized library; rain references remain archived but are not enabled in the playable build.
- `npm run check`, `npm run assets` and `npm run build` pass before recording or posting.

## Public-launch work still requiring services

This local showcase intentionally does not pretend to be an online service. A public connected release still needs a server-authoritative API, account/session system, database-backed global leaderboard, anti-cheat validation, cloud saves, consent and privacy policy, moderation/reporting, deployment monitoring and a licensing review for every supplied asset.

Those are release-gate tasks, not missing browser-game polish. They should be completed before enabling real accounts or claiming a live global competition feature.
