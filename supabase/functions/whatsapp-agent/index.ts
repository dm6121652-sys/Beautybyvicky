import { createClient } from 'npm:@supabase/supabase-js@2'

type WhatsAppMessage = { from?: string; id?: string; timestamp?: string; text?: { body?: string }; type?: string }
type Conversation = { wa_id: string; mode: 'bot' | 'human' }

const encoder = new TextEncoder()

function cors(body: BodyInit | null, status = 200) {
  return new Response(body, { status, headers: { 'Content-Type': 'application/json' } })
}

function cleanText(value: string) {
  return value.trim().replace(/\s+/g, ' ').slice(0, 1500)
}

function equalConstantTime(left: string, right: string) {
  if (left.length !== right.length) return false
  let difference = 0
  for (let index = 0; index < left.length; index += 1) difference |= left.charCodeAt(index) ^ right.charCodeAt(index)
  return difference === 0
}

async function validSignature(body: string, signature: string, appSecret: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(appSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(body))
  const hex = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')
  return equalConstantTime(signature, `sha256=${hex}`)
}

async function sendText(phoneNumberId: string, accessToken: string, recipient: string, body: string) {
  const response = await fetch(`https://graph.facebook.com/v22.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to: recipient, type: 'text', text: { preview_url: false, body } }),
  })
  if (!response.ok) throw new Error(`WhatsApp send failed: ${await response.text()}`)
}

function basicReply(message: string, services: Array<{ title: string; price: string | null }>, homeServiceFee: number, websiteUrl: string) {
  const text = message.toLowerCase()
  const servicesLine = services.length
    ? services.map(service => `• ${service.title}${service.price ? ` — ${service.price}` : ''}`).join('\n')
    : 'Our current services are available on the booking page.'
  const bookingLink = `${websiteUrl.replace(/\/$/, '')}/#booking`

  if (/\b(human|person|vicky|agent|help)\b/.test(text)) {
    return { reply: 'No problem — I have passed your message to Vicky. She will reply personally as soon as she can.', human: true }
  }
  if (/\b(price|prices|cost|rate|service|services|glam|bridal)\b/.test(text)) {
    return { reply: `Here are Vicky’s current services:\n${servicesLine}\n\nTo request an appointment, please use: ${bookingLink}`, human: false }
  }
  if (/\b(home|house|location|come to me)\b/.test(text)) {
    return { reply: `Yes, Home Service is available. The current Home Service add-on is ₦${Number(homeServiceFee || 0).toLocaleString('en-NG')}. Your address is requested only after you select Home Service in the booking form: ${bookingLink}`, human: false }
  }
  if (/\b(book|booking|appointment|available|availability|date)\b/.test(text)) {
    return { reply: `You can request an appointment here: ${bookingLink}\n\nThe form shows unavailable dates. Vicky personally confirms every request before it is final.`, human: false }
  }
  if (/\b(payment|pay|deposit|transfer)\b/.test(text)) {
    return { reply: 'Vicky will personally confirm your appointment and send the correct payment instructions. Please do not send payment details or make a transfer until she replies.', human: true }
  }
  return { reply: `Hi! Welcome to Beauty by Vicky ✨\n\nI can help with services, prices, Home Service, or booking. Reply with what you need, or type “Vicky” to speak to her directly.\n\nBook here: ${bookingLink}`, human: false }
}

async function aiReply(apiKey: string | undefined, model: string | undefined, message: string, context: string) {
  if (!apiKey || !model) return null
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      input: [
        { role: 'developer', content: `You are Beauty by Vicky's WhatsApp assistant in Lagos. Be warm, concise, and professional. Use only the business facts below. Never confirm a booking or availability, accept payment, request card/bank details, invent prices, or share customer data. For payment, complex, or uncertain requests, ask the customer to type “Vicky” for a human handoff.\n\n${context}` },
        { role: 'user', content: message },
      ],
      max_output_tokens: 280,
    }),
  })
  if (!response.ok) return null
  const result = await response.json()
  return typeof result.output_text === 'string' ? cleanText(result.output_text) : null
}

Deno.serve(async request => {
  const verifyToken = Deno.env.get('WHATSAPP_VERIFY_TOKEN')
  const appSecret = Deno.env.get('WHATSAPP_APP_SECRET')
  const accessToken = Deno.env.get('WHATSAPP_ACCESS_TOKEN')
  const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
  const websiteUrl = Deno.env.get('WEBSITE_URL') || 'https://beautybyvicky.org'

  if (request.method === 'GET') {
    const url = new URL(request.url)
    const valid = url.searchParams.get('hub.mode') === 'subscribe'
      && url.searchParams.get('hub.challenge')
      && verifyToken
      && equalConstantTime(url.searchParams.get('hub.verify_token') || '', verifyToken)
    return valid ? new Response(url.searchParams.get('hub.challenge')!, { status: 200 }) : new Response('Webhook verification failed', { status: 403 })
  }
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  if (!appSecret || !accessToken || !phoneNumberId) return new Response('WhatsApp agent is not configured', { status: 500 })

  const rawBody = await request.text()
  if (!(await validSignature(rawBody, request.headers.get('x-hub-signature-256') || '', appSecret))) return new Response('Invalid signature', { status: 401 })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) return new Response('Database connection is not configured', { status: 500 })
  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } })
  const payload = JSON.parse(rawBody)
  const messages: WhatsAppMessage[] = payload.entry?.flatMap((entry: { changes?: Array<{ value?: { messages?: WhatsAppMessage[] } }> }) => entry.changes?.flatMap(change => change.value?.messages || []) || []) || []

  const [{ data: services }, { data: settings }] = await Promise.all([
    supabase.from('services').select('title, price').order('sort_order'),
    supabase.from('business_settings').select('home_service_fee').eq('id', true).maybeSingle(),
  ])

  for (const incoming of messages) {
    const waId = incoming.from || ''
    const customerText = cleanText(incoming.text?.body || '')
    if (!waId || !customerText) continue

    const { data: existing } = await supabase.from('whatsapp_conversations').select('wa_id, mode').eq('wa_id', waId).maybeSingle()
    const conversation = existing as Conversation | null
    await supabase.from('whatsapp_conversations').upsert({ wa_id: waId, mode: conversation?.mode || 'bot', last_message_at: new Date().toISOString() }, { onConflict: 'wa_id' })
    await supabase.from('whatsapp_messages').insert({ wa_id: waId, direction: 'inbound', body: customerText, whatsapp_message_id: incoming.id || null })

    if (conversation?.mode === 'human') continue

    const basic = basicReply(customerText, services || [], Number(settings?.home_service_fee || 0), websiteUrl)
    const context = `Live services:\n${(services || []).map(service => `${service.title}: ${service.price || 'Price on confirmation'}`).join('\n')}\nHome Service add-on: ₦${Number(settings?.home_service_fee || 0).toLocaleString('en-NG')}\nBooking link: ${websiteUrl.replace(/\/$/, '')}/#booking`
    const generated = await aiReply(Deno.env.get('OPENAI_API_KEY'), Deno.env.get('OPENAI_MODEL'), customerText, context)
    const reply = generated || basic.reply

    await sendText(phoneNumberId, accessToken, waId, reply)
    await supabase.from('whatsapp_messages').insert({ wa_id: waId, direction: 'outbound', body: reply })
    if (basic.human) await supabase.from('whatsapp_conversations').update({ mode: 'human', last_message_at: new Date().toISOString() }).eq('wa_id', waId)
  }
  return cors(JSON.stringify({ ok: true }))
})
