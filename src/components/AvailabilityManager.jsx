import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const today = new Date().toISOString().slice(0, 10)
const prettyDate = date => new Date(`${date}T12:00:00`).toLocaleDateString('en-NG', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const prettyTime = value => new Date(`2000-01-01T${value}`).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' })

export default function AvailabilityManager({ onMessage }) {
  const [dates, setDates] = useState([])
  const [slots, setSlots] = useState([])
  const [blockedDate, setBlockedDate] = useState('')
  const [blockedTimeDate, setBlockedTimeDate] = useState('')
  const [blockedTime, setBlockedTime] = useState('')
  const [reason, setReason] = useState('')
  const [timeReason, setTimeReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [dailyLimit, setDailyLimit] = useState(3)
  const [homeServiceFee, setHomeServiceFee] = useState(150000)

  const load = async () => {
    const [{ data, error }, { data: timeSlots, error: slotError }, settings] = await Promise.all([
      supabase.from('unavailable_dates').select('*').gte('unavailable_date', today).order('unavailable_date'),
      supabase.from('unavailable_time_slots').select('*').gte('unavailable_date', today).order('unavailable_date').order('unavailable_time'),
      supabase.from('business_settings').select('daily_booking_limit,home_service_fee').eq('id', true).maybeSingle(),
    ])
    if (error || slotError) { onMessage('Could not load availability. Run the updated SQL setup first.'); return }
    setDates(data || []); setSlots(timeSlots || [])
    if (settings.data?.daily_booking_limit) setDailyLimit(settings.data.daily_booking_limit)
    if (settings.data?.home_service_fee != null) setHomeServiceFee(settings.data.home_service_fee)
  }
  useEffect(() => { load() }, [])

  const blockDate = async event => {
    event.preventDefault(); if (!blockedDate) return; setBusy(true)
    const { error } = await supabase.from('unavailable_dates').insert({ unavailable_date: blockedDate, reason: reason.trim() || null })
    setBusy(false)
    if (error) return onMessage(error.code === '23505' ? 'That date is already blocked.' : `Could not block date: ${error.message}`)
    setBlockedDate(''); setReason(''); onMessage('Date blocked.'); load()
  }
  const blockTime = async event => {
    event.preventDefault(); if (!blockedTimeDate || !blockedTime) return; setBusy(true)
    const { error } = await supabase.from('unavailable_time_slots').insert({ unavailable_date: blockedTimeDate, unavailable_time: blockedTime, reason: timeReason.trim() || null })
    setBusy(false)
    if (error) return onMessage(error.code === '23505' ? 'That time is already blocked for this date.' : `Could not block time: ${error.message}`)
    setBlockedTimeDate(''); setBlockedTime(''); setTimeReason(''); onMessage('Time slot blocked.'); load()
  }
  const remove = async (table, id, message) => {
    setBusy(true); const { error } = await supabase.from(table).delete().eq('id', id); setBusy(false)
    if (error) return onMessage(`Could not reopen availability: ${error.message}`)
    onMessage(message); load()
  }
  const saveSettings = async event => {
    event.preventDefault(); setBusy(true)
    const { error } = await supabase.from('business_settings').update({ daily_booking_limit: Number(dailyLimit), home_service_fee: Number(homeServiceFee) }).eq('id', true)
    setBusy(false); onMessage(error ? `Could not save settings: ${error.message}` : 'Booking settings updated.')
  }
  const input = 'w-full rounded-xl border border-[#e4dbd7] px-3 py-2.5 text-sm outline-none focus:border-[#a96369]'
  return <div className="max-w-4xl"><div className="mb-7"><p className="text-sm text-[#817576]">Control unavailable days and individual appointment times. Clients will not be able to select blocked options.</p></div>
    <form onSubmit={saveSettings} className="mb-6 rounded-2xl border border-[#ede6e2] bg-white p-5 sm:p-6"><h2 className="font-serif text-xl">Booking & home-service settings</h2><div className="mt-4 flex flex-wrap items-end gap-3"><label><span className="mb-2 block text-xs font-bold text-[#776a6b]">Maximum bookings per day</span><input required min="1" max="100" type="number" value={dailyLimit} onChange={e => setDailyLimit(e.target.value)} className="w-48 rounded-xl border border-[#e4dbd7] px-3 py-2.5 text-sm"/></label><label><span className="mb-2 block text-xs font-bold text-[#776a6b]">Home-service add-on (₦)</span><input required min="0" step="1000" type="number" value={homeServiceFee} onChange={e => setHomeServiceFee(e.target.value)} className="w-52 rounded-xl border border-[#e4dbd7] px-3 py-2.5 text-sm"/></label><button disabled={busy} className="rounded-xl bg-[#382425] px-5 py-3 text-xs font-bold text-white">Save settings</button></div></form>
    <div className="grid gap-6 lg:grid-cols-2"><form onSubmit={blockDate} className="rounded-2xl border border-[#ede6e2] bg-white p-5"><h2 className="font-serif text-xl">Block a full date</h2><div className="mt-4 space-y-3"><input required min={today} type="date" value={blockedDate} onChange={e => setBlockedDate(e.target.value)} className={input}/><input value={reason} maxLength="120" onChange={e => setReason(e.target.value)} placeholder="Reason (optional)" className={input}/><button disabled={busy} className="rounded-xl bg-[#382425] px-5 py-3 text-xs font-bold text-white">Block date</button></div></form>
      <form onSubmit={blockTime} className="rounded-2xl border border-[#ede6e2] bg-white p-5"><h2 className="font-serif text-xl">Block a time slot</h2><div className="mt-4 grid gap-3"><input required min={today} type="date" value={blockedTimeDate} onChange={e => setBlockedTimeDate(e.target.value)} className={input}/><input required type="time" value={blockedTime} onChange={e => setBlockedTime(e.target.value)} className={input}/><input value={timeReason} maxLength="120" onChange={e => setTimeReason(e.target.value)} placeholder="Reason (optional)" className={input}/><button disabled={busy} className="w-fit rounded-xl bg-[#382425] px-5 py-3 text-xs font-bold text-white">Block time</button></div></form></div>
    <section className="mt-6 overflow-hidden rounded-2xl border border-[#ede6e2] bg-white"><div className="flex items-center justify-between border-b border-[#eee8e4] p-5"><h2 className="font-serif text-xl">Unavailable dates</h2><span className="text-xs text-[#938788]">{dates.length} blocked</span></div>{dates.length ? <div className="divide-y divide-[#f0ebe8]">{dates.map(item => <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-4"><div><p className="text-sm font-bold">{prettyDate(item.unavailable_date)}</p>{item.reason && <p className="text-xs text-[#8d8182]">{item.reason}</p>}</div><button onClick={() => remove('unavailable_dates', item.id, 'Date reopened.')} className="text-xs font-bold text-[#805258]">Reopen</button></div>)}</div> : <p className="p-8 text-center text-sm text-[#95898a]">No full dates are blocked.</p>}</section>
    <section className="mt-6 overflow-hidden rounded-2xl border border-[#ede6e2] bg-white"><div className="flex items-center justify-between border-b border-[#eee8e4] p-5"><h2 className="font-serif text-xl">Unavailable time slots</h2><span className="text-xs text-[#938788]">{slots.length} blocked</span></div>{slots.length ? <div className="divide-y divide-[#f0ebe8]">{slots.map(item => <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-4"><div><p className="text-sm font-bold">{prettyDate(item.unavailable_date)} · {prettyTime(item.unavailable_time)}</p>{item.reason && <p className="text-xs text-[#8d8182]">{item.reason}</p>}</div><button onClick={() => remove('unavailable_time_slots', item.id, 'Time slot reopened.')} className="text-xs font-bold text-[#805258]">Reopen</button></div>)}</div> : <p className="p-8 text-center text-sm text-[#95898a]">No individual times are blocked.</p>}</section>
  </div>
}
