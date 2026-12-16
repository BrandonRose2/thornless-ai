# Thornless AI — Missed-Call Text-Back Bot: Setup

Practice what we preach 🌹 Same bot we sell, running on our own line.

## How it works
1. Someone calls the Thornless number → your cell rings for 20 seconds.
2. You don't answer (spam, busy, unknown number) → caller instantly gets a text:
   "Hey! This is Brandon at Thornless AI 🌹 Sorry I missed your call… Text me here… book a free AI audit: calendly.com/ai-brandon-rose/free-ai-audit"
3. You get a heads-up text with the caller's number.
4. If they text back, the AI assistant answers (prices, audit booking) and forwards every message to your cell so you can jump in.
5. Spam guard: max 1 auto-text per caller per 6 hours.

## The one catch: Google Voice can't do this
(323) 577-5914 is a Google Voice number. GV has no missed-call auto-text and no webhooks.
Two ways to fix it:

**Option A (recommended): port the number to Twilio**
- Keeps (323) 577-5914 everywhere it's already printed (emails, site, cards).
- Twilio: ~$1.15/mo for the number + ~$0.0083/text + ~$0.0085/min. Real cost at our volume: under $5/mo.
- Porting a GV number out: unlock it in Google Voice settings ($3 Google fee), Twilio port request takes a few days.
- US texting requires A2P 10DLC registration (brand + campaign) — Twilio walks you through it; sole-proprietor registration is fine for Thornless. Budget ~$4 one-time + ~$1.50/mo campaign fee. Approval can take a few days, so start it first.

**Option B (fastest, today): new Twilio number, forward GV to it**
- Buy a new Twilio number (~$1.15/mo), point Google Voice forwarding at it instead of your cell.
- Downside: the text-back comes from the new number, not the one they called. Slightly confusing, still works.
- Good as a same-day test, then port later.

## Brandon's steps (~15 min)
1. Create Twilio account (twilio.com) — your name/card, I never see credentials.
2. Register A2P 10DLC brand + campaign (sole proprietor).
3. Either start the GV port (Option A) or buy a number (Option B).
4. In Railway: new service from this folder (thornless-textback), set variables:
   - TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN (from Twilio console)
   - THORNLESS_NUMBER=+13235775914 (or the new number)
   - BRANDON_CELL=+1<your personal cell>
   - OPENROUTER_API_KEY=<same key as Life Planner OCR, optional but recommended>
5. In Twilio console, on the number set:
   - Voice webhook: https://<railway-domain>/voice (POST)
   - Messaging webhook: https://<railway-domain>/sms (POST)
6. Test: call the Thornless number from another phone, don't answer, watch the text arrive.

## Then we sell it with proof
"I don't answer unknown numbers either — so my own business line texts you back. You just experienced it."
That line goes in Email 2 / the audit call.
