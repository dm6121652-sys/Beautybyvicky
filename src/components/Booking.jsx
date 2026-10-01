import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

const initialForm = { firstName: '', lastName: '', phone: '', email: '', service: 'Bridal Glam', preferredDate: '', details: '' }
const formatNaira = value => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(value || 0)
const priceNumber = label => Number(String(label || '').replace(/[^0-9]/g, '')) || 0

export default function Booking({ services = [], selectedService }) {
  const [form, setForm] = useState(initialForm)
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [unavailableDates, setUnavailableDates] = useState([])
  const [showReceipt, setShowReceipt] = useState(false)
  const [showAddress, setShowAddress] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [address, setAddress] = useState('')
  const [confirmedTotal, setConfirmedTotal] = useState(0)
  const [appointmentType, setAppointmentType] = useState('studio')
  const [homeServiceFee, setHomeServiceFee] = useState(150000)
  const update = field => event => setForm(current => ({ ...current, [field]: event.target.value }))
  const service = useMemo(() => services.find(item => item.title === form.service) || services[0], [services, form.service])
  const basePrice = priceNumber(service?.price)
  const homeFee = appointmentType === 'home' ? homeServiceFee : 0
  const total = basePrice + homeFee

  useEffect(() => { if (services.length && !services.some(item => item.title === form.service)) setForm(current => ({ ...current, service: services[0].title })) }, [services])
  useEffect(() => { if (!supabase) return; supabase.from('unavailable_dates').select('unavailable_date').then(({ data }) => setUnavailableDates((data || []).map(item => item.unavailable_date))) }, [])
  useEffect(() => { if (!supabase) return; supabase.from('business_settings').select('home_service_fee').eq('id', true).maybeSingle().then(({ data }) => { if (data?.home_service_fee != null) setHomeServiceFee(data.home_service_fee) }) }, [])
  useEffect(() => { if (selectedService) setForm(current => ({ ...current, service: selectedService })) }, [selectedService])

  function openReceipt(event) {
    event.preventDefault()
    setStatus('')
    if (!supabase) return setStatus('Booking is temporarily unavailable. Please contact us directly.')
    if (unavailableDates.includes(form.preferredDate)) return setStatus('Sorry, this date is unavailable. Please choose another date.')
    setAppointmentType('studio')
    setAddress('')
    setShowReceipt(true)
  }

  function proceedFromReceipt() {
    if (appointmentType === 'home') {
      setShowReceipt(false)
      setShowAddress(true)
      return
    }
    submitBooking('')
  }

  async function submitBooking(homeAddress) {
    setSubmitting(true)
    setStatus('')
    try {
      const { data, error } = await supabase.rpc('create_booking_request', {
        p_customer_name: `${form.firstName} ${form.lastName}`.trim(),
        p_phone: form.phone || null,
        p_email: form.email,
        p_service: form.service,
        p_preferred_date: form.preferredDate,
        p_notes: form.details || null,
        p_whatsapp_opt_in: false,
        p_amount: basePrice,
        p_appointment_type: appointmentType,
        p_home_address: homeAddress || null
      })
      if (error) throw error
      if (!data?.ok) {
        setShowReceipt(false)
        setShowAddress(false)
        setStatus(data?.message || 'This date is no longer available. Please choose another.')
        return
      }
      setConfirmedTotal(data.estimated_total ?? total)
      setShowReceipt(false)
      setShowAddress(false)
      setShowSuccess(true)
      setForm(initialForm)
      setAddress('')
    } catch {
      setShowReceipt(false)
      setShowAddress(false)
      setStatus('We could not submit your request right now. Please try again or contact us directly.')
    } finally {
      setSubmitting(false)
    }
  }

  return <div id="booking" className="min-h-screen w-full bg-[#FDFBF7] px-8 py-24 flex items-center justify-center"><div className="mx-auto flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-xl md:flex-row"><div className="flex w-full flex-col justify-between bg-[#3A2A20] p-10 text-[#FDFBF7] md:w-5/12"><div><h2 className="mb-4 text-3xl font-serif">Reserve Your Glam</h2><p className="mb-8 text-[13px] font-sans leading-relaxed opacity-80">Fill out the form, review your appointment receipt, then send your request. We will confirm availability within 24 hours.</p><div className="space-y-6 text-[13px] font-sans"><div><strong className="mb-1 block text-[10px] uppercase tracking-widest">Studio Location</strong><p className="opacity-80">16, Oreofe street<br/>Surulere</p></div><div><strong className="mb-1 block text-[10px] uppercase tracking-widest">Contact</strong><p className="opacity-80">beautybyvicky@gmail.com<br/>+234907493055</p></div></div></div></div><div className="w-full p-10 md:w-7/12 lg:p-14"><form className="space-y-6" onSubmit={openReceipt}><div className="grid grid-cols-1 gap-6 md:grid-cols-2"><Field label="First Name"><input required value={form.firstName} onChange={update('firstName')} type="text" className="booking-input" placeholder="Jane"/></Field><Field label="Last Name"><input required value={form.lastName} onChange={update('lastName')} type="text" className="booking-input" placeholder="Doe"/></Field></div><div className="grid grid-cols-1 gap-6 md:grid-cols-2"><Field label="Phone Number"><input required value={form.phone} onChange={update('phone')} type="tel" className="booking-input" placeholder="+234 900 000 0000"/></Field><Field label="Email Address"><input required value={form.email} onChange={update('email')} type="email" className="booking-input" placeholder="jane@example.com"/></Field></div><div className="grid grid-cols-1 gap-6 md:grid-cols-2"><Field label="Service Needed"><select value={form.service} onChange={update('service')} className="booking-input">{services.map(item => <option key={item.title} value={item.title}>{item.title}</option>)}</select></Field><Field label="Preferred Date"><input required value={form.preferredDate} onChange={update('preferredDate')} type="date" min={new Date().toISOString().split('T')[0]} className="booking-input text-gray-500"/>{form.preferredDate && unavailableDates.includes(form.preferredDate) && <p className="mt-2 text-xs text-red-700">This date is unavailable. Please select another.</p>}</Field></div><Field label="Additional Details"><textarea value={form.details} onChange={update('details')} rows="3" className="booking-input resize-none" placeholder="Tell us about your event..."/></Field><div className="pt-4"><label className="mb-2 block text-[10px] font-sans uppercase tracking-widest text-[#8C7A70]">Client Booking Policy</label><div className="mb-4 h-32 overflow-y-auto rounded-lg border border-gray-200 bg-gray-50 p-4 text-[11px] font-sans leading-relaxed text-gray-500"><p className="mb-2"><strong>PAYMENT POLICY</strong><br/>A 50% deposit is required to secure your appointment. Deposits are non-refundable once a booking is confirmed.</p><p className="mb-2"><strong>CANCELLATION & RESCHEDULING</strong><br/>Please give at least 48 hours notice for changes. Same-day cancellations and no-shows forfeit the deposit.</p><p><strong>APPOINTMENT PREPARATION</strong><br/>Please arrive with a clean face and communicate any allergies or skin sensitivities before your appointment.</p></div><label className="flex cursor-pointer items-start gap-2"><input required type="checkbox" className="mt-1"/><span className="text-[11px] font-sans text-[#8C7A70]">By checking this box, you confirm that you have read, understood and agreed to the booking policies above.</span></label></div><button className="mt-4 w-full rounded-full bg-[#3A2A20] py-4 text-[10px] font-sans uppercase tracking-widest text-white transition-colors hover:bg-black">Review request</button>{status && <p className={`text-center text-xs leading-5 ${status.startsWith('Request') ? 'text-green-700' : 'text-red-700'}`}>{status}</p>}</form></div></div>{showReceipt && <Receipt form={form} appointmentType={appointmentType} setAppointmentType={setAppointmentType} basePrice={basePrice} homeFee={homeFee} homeServiceFee={homeServiceFee} total={total} onDecline={() => setShowReceipt(false)} onConfirm={proceedFromReceipt} submitting={submitting}/>} {showAddress && <AddressModal address={address} setAddress={setAddress} submitting={submitting} onBack={() => { setShowAddress(false); setShowReceipt(true) }} onConfirm={() => submitBooking(address)}/>} {showSuccess && <SuccessModal total={confirmedTotal} hasPrice={Boolean(basePrice)} onClose={() => setShowSuccess(false)}/>}</div>
}

function Receipt({ form, appointmentType, setAppointmentType, basePrice, homeFee, homeServiceFee, total, onDecline, onConfirm, submitting }) { const date = form.preferredDate ? new Date(`${form.preferredDate}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '—'; return <Modal label="Booking receipt"><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#af7578]">Beauty by Vicky</p><h2 className="mt-2 font-serif text-3xl text-[#352223]">Review your request</h2></div><span className="rounded-full bg-[#f5e8e6] px-3 py-1 text-[10px] font-bold text-[#97545b]">Draft receipt</span></div><div className="mt-6 rounded-2xl bg-[#f8f2ef] p-4 text-sm text-[#5c4a4b]"><Row label="Client" value={`${form.firstName} ${form.lastName}`}/><Row label="Email" value={form.email}/><Row label="Phone" value={form.phone}/><Row label="Service" value={form.service}/><Row label="Preferred date" value={date}/>{form.details && <Row label="Notes" value={form.details}/>}</div><div className="mt-6"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#756667]">Appointment type</p><div className="mt-3 grid grid-cols-2 gap-3"><Choice active={appointmentType === 'studio'} title="Studio service" detail="16, Oreofe Street, Surulere" onClick={() => setAppointmentType('studio')}/><Choice active={appointmentType === 'home'} title="Home service" detail={`Adds ${formatNaira(homeServiceFee)}`} onClick={() => setAppointmentType('home')}/></div></div><div className="mt-6 border-t border-[#eadfda] pt-4 text-sm"><div className="flex justify-between py-1 text-[#716264]"><span>{form.service}</span><span>{basePrice ? formatNaira(basePrice) : 'Price on confirmation'}</span></div>{appointmentType === 'home' && <div className="flex justify-between py-1 text-[#716264]"><span>Home-service fee</span><span>{formatNaira(homeFee)}</span></div>}<div className="mt-3 flex justify-between font-serif text-xl text-[#352223]"><span>Estimated total</span><span>{basePrice ? formatNaira(total) : 'To be confirmed'}</span></div>{!basePrice && <p className="mt-2 text-xs text-[#8c7a70]">This service has a custom price. Vicky will confirm the final quote before payment.</p>}</div><div className="mt-7 grid grid-cols-2 gap-3"><button disabled={submitting} onClick={onDecline} className="rounded-full border border-[#cdbebb] px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-[#5e4b4c]">Go back</button><button disabled={submitting} onClick={onConfirm} className="rounded-full bg-[#3A2A20] px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-60">{appointmentType === 'home' ? 'Continue' : 'Confirm request'}</button></div></Modal> }
function AddressModal({ address, setAddress, onBack, onConfirm, submitting }) { return <Modal label="Home service address"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#af7578]">Home service</p><h2 className="mt-2 font-serif text-3xl text-[#352223]">Where should Vicky meet you?</h2><p className="mt-3 text-sm leading-6 text-[#78696a]">Enter your full address, including area, city, and a nearby landmark. Vicky will see this only with your booking request.</p><label className="mt-6 block text-xs font-bold uppercase tracking-[.14em] text-[#756667]">Full service address</label><textarea required autoFocus value={address} onChange={event => setAddress(event.target.value)} rows="4" className="booking-input mt-2 resize-none" placeholder="House number, street, area, city, and landmark"/><div className="mt-7 grid grid-cols-2 gap-3"><button disabled={submitting} onClick={onBack} className="rounded-full border border-[#cdbebb] px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-[#5e4b4c]">Back</button><button disabled={submitting || !address.trim()} onClick={onConfirm} className="rounded-full bg-[#3A2A20] px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-60">{submitting ? 'Submitting…' : 'Confirm booking'}</button></div></Modal> }
function SuccessModal({ total, hasPrice, onClose }) { return <Modal label="Booking successful"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e8f3ea] text-2xl text-[#47845c]">✓</div><p className="mt-5 text-center text-[10px] font-bold uppercase tracking-[.2em] text-[#af7578]">Request sent</p><h2 className="mt-2 text-center font-serif text-3xl text-[#352223]">Booking successful</h2><p className="mx-auto mt-4 max-w-sm text-center text-sm leading-6 text-[#78696a]">You will get a DM from Vicky within 24 hours to confirm availability and the next steps.</p>{hasPrice && <div className="mt-6 rounded-2xl bg-[#f8f2ef] p-4 text-center"><p className="text-xs text-[#877778]">Estimated total</p><p className="mt-1 font-serif text-2xl text-[#352223]">{formatNaira(total)}</p></div>}<button onClick={onClose} className="mt-7 w-full rounded-full bg-[#3A2A20] px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-white">Done</button></Modal> }
function Modal({ label, children }) { return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#211819]/65 p-4 backdrop-blur-sm"><div role="dialog" aria-modal="true" aria-label={label} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-[#fffdfb] p-6 shadow-2xl sm:p-8">{children}</div></div> }
function Choice({ active, title, detail, onClick }) { return <button type="button" onClick={onClick} className={`rounded-2xl border p-4 text-left transition ${active ? 'border-[#9d5e64] bg-[#fbefed]' : 'border-[#e5dcd8] bg-white'}`}><p className="text-sm font-bold text-[#422c2d]">{title}</p><p className="mt-1 text-xs leading-5 text-[#8c7a70]">{detail}</p></button> }
function Row({ label, value }) { return <div className="flex gap-4 py-1.5"><span className="w-28 shrink-0 text-xs font-bold text-[#987f80]">{label}</span><span className="min-w-0 break-words text-sm">{value}</span></div> }
function Field({ label, children }) { return <div className="flex flex-col"><label className="mb-2 text-[10px] font-sans uppercase tracking-widest text-[#8C7A70]">{label}</label>{children}</div> }
