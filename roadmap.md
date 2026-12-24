# Roadmap

Source brief: the "Master prompt – complete creator economy platform" (25 sections), built in the five phases it defines.

## Phase 1 – Core foundation (built)
Sign-up/sign-in (email, Google), password reset, onboarding with age check, profiles, bottom navigation,
vertical video feed (For You / Following / Trending), Explore and search, posts (text, photos), likes, comments
and replies, saves, follows, hashtags, reporting, basic admin (overview, members, content, reports, settings).

## Phase 2 – Creator economy (screens checked; payments waiting)
Wallet with separate purchased, bonus and earning balances and a permanent ledger; coin packs; Starter/Pro/Elite
memberships (bonus coins, extra uploads, badge, 2X For You ranking boost); gift store; Creator Studio (stats, charts,
per-video earnings); monetization applications; daily video earnings; earnings approval; withdrawals; admin Money section.

## Phase 3 – Calling (implemented; real calls waiting on LiveKit)
Calls page, creator availability and minimum caller balance, call history and receipts, independent calling packs,
audio/video call screen, incoming call alert, creator call earnings and admin Calls section. Server-verified
connection and per-minute ledger billing: audio 9, video 60 coins; creator share confirmed at 50%.
No ringing charges; short-call refunds; duplicate-charge prevention and paid-time cutoff tested locally.
Calling service credentials are absent: real media calls and production room cleanup have not been exercised.

## Open
- Phase 2 draft values — coin pack, membership and gift prices, earned-coin payout value, minimum withdrawal and video earnings rate await owner confirmation before production money. Gift creator share is confirmed at 50%.
- Coin pack and membership checkout — waits on the owner connecting Razorpay (they skipped the connect card). Buy buttons
  show "Payments are not set up yet"; refunds need the same connection.
- Phone/OTP sign-in — waits on an SMS provider the owner chooses.
- Video hosting on Cloudflare Stream or Mux (adaptive streaming) — waits on the owner's account/keys; videos are stored in Lovable Cloud storage until then.
- Phase 3 real audio/video calls, automatic room termination and two-person end-to-end checks — wait on LiveKit credentials. Calling packs also wait on Razorpay. Draft calling pack prices, minimum age 18 and refund window 10 seconds await owner confirmation.
- Phase 4 – Social engagement: screens only, on sample content (owner asked for UI without backend). Chat with requests,
  Notifications, Rewards (missions, streak, badges), Leaderboard, Collabs, Community (polls, Q&A, AMA), More hub and the
  Duet/remix sheet are built and labelled "Sample preview". Still to do: saved data, real-time delivery, real mission
  progress and coin rewards (through `_ledger()`), real rankings, duet/remix recording, admin controls for these.
- Screens added on sample content (owner asked for the remaining UI, no backend): Poll / Q&A / Collab video forms in
  Create, chat photo, voice note, typing, read receipts and menu, Settings notifications / privacy / blocked people /
  help, monthly challenges and reward history, community challenges, My collabs (requests, deliverables, disputes),
  Studio audience insights, phone sign-in screens, admin Growth and Collabs tabs and extra admin settings groups. All
  need saved data before they do anything real. Followers / Following lists are real.
- Terms, Privacy and Community guidelines pages hold draft text that the owner (or a lawyer) must review before launch.
- Phase 5 – Production hardening: security audit, video streaming optimisation, payment verification, fraud detection, push notifications (Firebase).
