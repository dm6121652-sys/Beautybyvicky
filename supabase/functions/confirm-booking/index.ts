import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const escapeHtml = (value: unknown) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;')

const formatMoney = (amount: unknown) => new Intl.NumberFormat('en-NG', {
  style: 'currency', currency: 'NGN', maximumFractionDigits: 0,
}).format(Number(amount) || 0)

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders })

  const url = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const resendKey = Deno.env.get('EMAIL')
  const adminEmail = Deno.env.get('ADMIN_EMAIL')?.trim().toLowerCase() || 'matthewvic217@gmail.com'
  const sender = Deno.env.get('EMAIL_FROM') || 'Vicky’s Beauty <onboarding@resend.dev>'
  const authorization = request.headers.get('Authorization')

  if (!url || !anonKey || !serviceRoleKey || !resendKey) {
    return Response.json({ error: 'Email confirmation is not configured yet.' }, { status: 500, headers: corsHeaders })
  }
  if (!authorization) return Response.json({ error: 'Sign in is required.' }, { status: 401, headers: corsHeaders })

  const caller = createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: authorization } },
  })
  const { data: { user }, error: userError } = await caller.auth.getUser()
  if (userError || !user || user.email?.toLowerCase() !== adminEmail) {
    return Response.json({ error: 'You are not authorised to confirm bookings.' }, { status: 403, headers: corsHeaders })
  }

  let body: { bookingId?: number; subject?: string; message?: string }
  try { body = await request.json() } catch { return Response.json({ error: 'Invalid request body.' }, { status: 400, headers: corsHeaders }) }
  const bookingId = Number(body.bookingId)
  if (!Number.isInteger(bookingId) || bookingId < 1) {
    return Response.json({ error: 'A valid booking ID is required.' }, { status: 400, headers: corsHeaders })
  }

  const admin = createClient(url, serviceRoleKey, { auth: { persistSession: false } })
  const { data: booking, error: bookingError } = await admin
    .from('bookings')
    .select('id, status, customer_name, email, amount, currency, details, email_confirmation_sent_at')
    .eq('id', bookingId)
    .maybeSingle()
  if (bookingError || !booking) return Response.json({ error: 'Booking not found.' }, { status: 404, headers: corsHeaders })
  if (!booking.email) return Response.json({ error: 'This booking has no email address.' }, { status: 400, headers: corsHeaders })
  if (booking.status !== 'pending' && booking.status !== 'confirmed') {
    return Response.json({ error: 'Only pending bookings can be confirmed.' }, { status: 409, headers: corsHeaders })
  }
  if (booking.email_confirmation_sent_at) {
    return Response.json({ ok: true, alreadyConfirmed: true }, { headers: corsHeaders })
  }

  if (booking.status === 'pending') {
    const { error: updateError } = await admin.from('bookings').update({ status: 'confirmed' }).eq('id', bookingId).eq('status', 'pending')
    if (updateError) return Response.json({ error: 'Could not confirm this booking.' }, { status: 409, headers: corsHeaders })
  }

  const details = booking.details || {}
  const service = escapeHtml(details.service || 'makeup appointment')
  const appointmentDate = escapeHtml(details.preferred_date || 'your requested date')
  const appointmentTime = escapeHtml(details.preferred_time || 'to be confirmed')
  const appointmentType = details.appointment_type === 'home' ? 'Home Service' : 'Studio Service'
  const total = formatMoney(booking.amount)
  const subject = String(body.subject || 'Your Beauty by Vicky booking is confirmed').trim().slice(0, 180)
  const message = String(body.message || 'Vicky will contact you shortly with payment and appointment details.').trim().slice(0, 5000)
  const emailResponse = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: sender,
      to: [booking.email],
      subject,
      html: `<main style="font-family:Arial,sans-serif;color:#352223;line-height:1.6"><h1>Your booking is confirmed</h1><p>Hi ${escapeHtml(booking.customer_name || 'there')},</p><p>Your booking request has been confirmed by Vicky.</p><p><strong>Service:</strong> ${service}<br/><strong>Date:</strong> ${appointmentDate}<br/><strong>Time:</strong> ${appointmentTime}<br/><strong>Appointment type:</strong> ${appointmentType}<br/><strong>Estimated total:</strong> ${total}</p><p style="white-space:pre-line">${escapeHtml(message)}</p><p>Beauty by Vicky</p></main>`,
    }),
  })
  if (!emailResponse.ok) {
    console.error('Resend failed:', await emailResponse.text())
    return Response.json({ error: 'Booking was confirmed, but the email could not be sent.' }, { status: 502, headers: corsHeaders })
  }

  const { error: sentUpdateError } = await admin
    .from('bookings')
    .update({ email_confirmation_sent_at: new Date().toISOString() })
    .eq('id', bookingId)
  if (sentUpdateError) console.error('Could not record confirmation email:', sentUpdateError.message)

  return Response.json({ ok: true, emailSent: true }, { headers: corsHeaders })
})
