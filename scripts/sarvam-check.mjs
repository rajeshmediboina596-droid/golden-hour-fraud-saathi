// One Sarvam chat-completion call to confirm SARVAM_API_KEY works.
// Run: npm run sarvam:check   (reads .env; the key is never printed)
const key = process.env.SARVAM_API_KEY?.trim();
if (!key) {
  console.error('SARVAM_API_KEY is not set. Paste your key into .env and run again.');
  process.exit(1);
}
const res = await fetch(`${process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai'}/v1/chat/completions`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'api-subscription-key': key },
  body: JSON.stringify({
    model: process.env.SARVAM_LLM_MODEL || 'sarvam-105b-conversations',
    max_tokens: 200,
    messages: [{ role: 'user', content: 'Say hello in Hindi, Telugu and Kannada, one short line each.' }],
  }),
});
const body = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error(`Sarvam returned HTTP ${res.status}:`, body.error?.message ?? body);
  process.exit(1);
}
console.log(body.choices?.[0]?.message?.content ?? body);
