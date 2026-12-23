# Roadmap

Source brief: the "Master prompt – complete creator economy platform" (25 sections), built in the five phases it defines.

## Phase 1 – Core foundation (built)
Sign-up/sign-in (email, Google), password reset, onboarding with age check, profiles, bottom navigation,
vertical video feed (For You / Following / Trending), Explore and search, posts (text, photos), likes, comments
and replies, saves, follows, hashtags, reporting, basic admin (overview, members, content, reports, settings).

## Phase 2 – Creator economy (screens added; verification and payments waiting)
Wallet with separate purchased, bonus and earning balances and a permanent ledger; coin packs; Starter/Pro/Elite
memberships (bonus coins, extra uploads, badge, 2X For You ranking boost); gift store; Creator Studio (stats, charts,
per-video earnings); monetization applications; daily video earnings; earnings approval; withdrawals; admin Money section.

## Open
- Lovable Cloud is paused: the workspace has no Cloud credits left, so resume failed (23 Dec 2026). Every database change, sign-in and signed-in check waits on the owner adding Cloud credits. Phase 3 has not been started for this reason.
- Phase 2 signed-in screen checks — blocked by unavailable Lovable Cloud sign-in/testing connection.
- Phase 2 financial guard migration (require payout reference; serialize upload limits and gift wallet locking) — blocked by unavailable Lovable Cloud connection. Nothing from this guard migration was applied.
- Phase 2 draft values — coin pack, membership and gift prices, earned-coin payout value, minimum withdrawal and video earnings rate await owner confirmation before production money. Gift creator share is confirmed at 50%.
- Coin pack and membership checkout — waits on the owner connecting Razorpay (they skipped the connect card). Buy buttons
  show "Payments are not set up yet"; refunds need the same connection.
- Phone/OTP sign-in — waits on an SMS provider the owner chooses.
- Video hosting on Cloudflare Stream or Mux (adaptive streaming) — waits on the owner's account/keys; videos are stored in Lovable Cloud storage until then.
- Phase 3 – Calling: LiveKit audio/video calls, server-side per-minute billing (9 coins audio, 60 coins video by default), call history, calling packages. Waits on LiveKit keys.
- Phase 4 – Social engagement: chat/messaging, notifications, missions, streaks, leaderboards, collaboration marketplace, duet/remix, polls, Q&A, AMA.
- Phase 5 – Production hardening: security audit, video streaming optimisation, payment verification, fraud detection, push notifications (Firebase).
