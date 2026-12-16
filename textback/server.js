// Thornless AI missed-call text-back bot
// Flow: call to Thornless number -> ring Brandon's cell 20s -> no answer?
//       -> auto-text the caller + text Brandon a heads-up.
// Incoming texts to the Thornless number get an AI reply (OpenRouter)
// and are forwarded to Brandon's cell so he can jump in anytime.
const express = require('express');
const twilio = require('twilio');
const app = express();
app.use(express.urlencoded({ extended: false }));

const {
  TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN,
  THORNLESS_NUMBER,        // +13235775914 (after port) or new Twilio number
  BRANDON_CELL,            // Brandon's personal cell, E.164 — set in Railway vars, never in code
  OPENROUTER_API_KEY,      // optional; without it, bot uses canned reply
  RING_SECONDS = '20',
} = process.env;
const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
const seen = new Map(); // caller -> last text-back time (spam guard)

app.get('/', (req, res) => res.send('Thornless text-back bot 🌹'));

// 1) Incoming call: ring Brandon, then fall through to /missed
app.post('/voice', (req, res) => {
  const twiml = new twilio.twiml.VoiceResponse();
  const dial = twiml.dial({ timeout: Number(RING_SECONDS), action: '/missed', method: 'POST' });
  dial.number(BRANDON_CELL);
  res.type('text/xml').send(twiml.toString());
});

// 2) Call ended: if Brandon didn't pick up, text the caller back
app.post('/missed', async (req, res) => {
  const { From, DialCallStatus } = req.body;
  const twiml = new twilio.twiml.VoiceResponse();
  if (DialCallStatus !== 'completed' && From && !From.startsWith('client:')) {
    const last = seen.get(From) || 0;
    if (Date.now() - last > 6 * 60 * 60 * 1000) { // max 1 auto-text per caller per 6h
      seen.set(From, Date.now());
      try {
        await client.messages.create({
          from: THORNLESS_NUMBER, to: From,
          body: "Hey! This is Brandon at Thornless AI 🌹 Sorry I missed your call — I'm with a client. " +
                "Text me here and I'll get right back to you. Want to book a free AI audit? " +
                "Grab a time: calendly.com/ai-brandon-rose/free-ai-audit Reply STOP to end.",
        });
        await client.messages.create({
          from: THORNLESS_NUMBER, to: BRANDON_CELL,
          body: `📞 Missed Thornless call from ${From} — auto text-back sent. Reply in that thread to take over.`,
        });
      } catch (e) { console.error('text-back failed', e.message); }
    }
    twiml.say({ voice: 'Polly.Joanna' },
      "Thanks for calling Thornless AI. We just texted you — reply there and we'll get right back to you.");
  }
  twiml.hangup();
  res.type('text/xml').send(twiml.toString());
});

// 3) Incoming text: AI reply + forward to Brandon
app.post('/sms', async (req, res) => {
  const { From, Body } = req.body;
  // Opt-out/help keywords: never AI-reply. Twilio Advanced Opt-Out (enabled on
  // the Messaging Service) sends the compliance reply and blocks further texts.
  const kw = (Body || '').trim().toUpperCase();
  if (['STOP', 'STOPALL', 'UNSUBSCRIBE', 'CANCEL', 'END', 'QUIT', 'HELP', 'INFO', 'START', 'UNSTOP'].includes(kw)) {
    return res.type('text/xml').send(new twilio.twiml.MessagingResponse().toString());
  }
  let reply = "Thanks for texting Thornless AI 🌹 Brandon will reply personally shortly. " +
              "Want to book a free AI audit? calendly.com/ai-brandon-rose/free-ai-audit";
  if (OPENROUTER_API_KEY) {
    try {
      const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${OPENROUTER_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'google/gemini-3.8-flash',
          messages: [
            { role: 'system', content:
              "You are the text assistant for Thornless AI (tagline: Taking the thorns out of your business), " +
              "an AI automation company for local businesses run by Brandon Rose in Sherman Oaks. " +
              "Offer: missed-call text-back and booking bots, $299/mo one bot, $499/mo two, $750-$1,500 setup, free AI audit " +
              "at calendly.com/ai-brandon-rose/free-ai-audit. Reply in under 60 words, friendly, one question at a time. " +
              "Never invent prices or promises. If they want Brandon personally, say he'll reply shortly." },
            { role: 'user', content: Body || '' },
          ],
        }),
      });
      const j = await r.json();
      const text = j.choices?.[0]?.message?.content?.trim();
      if (text) reply = text;
    } catch (e) { console.error('AI reply failed', e.message); }
  }
  try {
    await client.messages.create({ from: THORNLESS_NUMBER, to: BRANDON_CELL,
      body: `💬 Thornless text from ${From}: "${Body}"\nBot replied: "${reply}"` });
  } catch (e) { console.error('forward failed', e.message); }
  const twiml = new twilio.twiml.MessagingResponse();
  twiml.message(reply);
  res.type('text/xml').send(twiml.toString());
});

app.listen(process.env.PORT || 3000, () => console.log('text-back bot up'));
