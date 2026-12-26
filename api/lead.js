// Vercel serverless function — receives a website lead, forwards every submitted
// field to the Flyra inbound webhook, and creates the lead in Rotor CRM.
//
// SETUP (one time):
//   1. In Rotor: Integrations → create an API key with the "Create Leads" scope
//      (looks like rotor_<keyId>_<keySecret>).
//   2. In Vercel: Project → Settings → Environment Variables → add
//      ROTOR_API_KEY = the full key above (Production + Preview) → redeploy.
//
// The Rotor API must be called server-side only (the key must never reach the
// browser), which is exactly what this function is for. All website lead forms
// POST here; this forwards them into Rotor.

const ROTOR_ENDPOINT = 'https://api.getrotor.com/open-api/leads';
const FLYRA_WEBHOOK = 'https://app.flyra.io/api/public/hooks/7d89c0ec9a8d479ab20977ad64b2379e';

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  // Vercel parses JSON bodies automatically; guard just in case.
  const raw = (req.body && typeof req.body === 'object') ? req.body : safeParse(req.body);

  // Honeypot: real visitors never see or fill the "website" field. Bots do.
  // Answer as if it worked so the bot moves on, but deliver nothing.
  if (raw.website) {
    res.status(200).json({ ok: true });
    return;
  }

  // Cap every field so a junk submission can't flood the CRM.
  const data = {};
  for (const [k, v] of Object.entries(raw).slice(0, 40)) {
    data[k] = Array.isArray(v) ? v.slice(0, 10).map(x => String(x).slice(0, 100)) : String(v ?? '').slice(0, 2000);
  }
  const name = String(data.name || '').trim();
  if (!name) {
    res.status(400).json({ ok: false, error: 'Name is required' });
    return;
  }

  // Send both in parallel so a failure in one never blocks the other.
  const [flyra, rotor] = await Promise.all([sendToFlyra(data, req), sendToRotor(data, name)]);

  if (flyra.ok || rotor.ok) {
    res.status(200).json({ ok: true, flyra, rotor });
    return;
  }
  res.status(502).json({ ok: false, error: 'Lead was not delivered', flyra, rotor });
};

// Forwards every submitted field, untouched, to the Flyra inbound webhook.
async function sendToFlyra(data, req) {
  const payload = Object.assign({}, data, {
    submitted_at: new Date().toISOString(),
    page_url: req.headers.referer || undefined,
  });

  try {
    const r = await fetch(FLYRA_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (r.ok) return { ok: true, status: r.status };
    return { ok: false, status: r.status, detail: (await r.text()).slice(0, 500) };
  } catch (err) {
    return { ok: false, error: 'Flyra request failed', detail: String(err).slice(0, 300) };
  }
}

async function sendToRotor(data, name) {
  const ROTOR_KEY = process.env.ROTOR_API_KEY;
  if (!ROTOR_KEY) return { ok: false, error: 'ROTOR_API_KEY is not configured' };


  const lead = {
    name,
    phone: data.phone || undefined,
    email: data.email || undefined,
    address_street1: data.address || undefined,
    address_city: data.city || undefined,
    address_state: 'BC',
    address_country: 'Canada',
    source: data.source || 'Website',
    service_type: data.service_type || 'Exterior Cleaning',
    priority: 'medium',
    tags: ['website'].concat(Array.isArray(data.tags) ? data.tags : []),
    notes: [
      data.property && `Property: ${data.property}`,
      data.frequency && `Frequency: ${data.frequency}`,
      data.home_size && `Home: ${data.home_size}`,
      data.services && `Services: ${data.services}`,
      data.areas && `Areas: ${data.areas}`,
      data.usage && `Usage: ${data.usage}`,
      data.goals && `Goals: ${data.goals}`,
      data.timing && `Timing: ${data.timing}`,
      data.estimate_range && `Estimate: ${data.estimate_range}`,
      data.model_home_eligible && `Model home: ${data.model_home_eligible}`,
      data.message && `Message: ${data.message}`,
      data.request_type && `Request: ${data.request_type}`,
    ].filter(Boolean).join('\n') || undefined,
  };

  try {
    const r = await fetch(ROTOR_ENDPOINT, {
      method: 'POST',
      headers: {
        'x-api-key': ROTOR_KEY,
        'rotor-api-version': '1.1.0',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(lead),
    });

    if (r.ok) return { ok: true, status: r.status };
    return { ok: false, error: 'Rotor rejected the lead', status: r.status, detail: (await r.text()).slice(0, 500) };
  } catch (err) {
    return { ok: false, error: 'Rotor request failed', detail: String(err).slice(0, 300) };
  }
}

function safeParse(body) {
  try { return JSON.parse(body || '{}'); } catch { return {}; }
}
