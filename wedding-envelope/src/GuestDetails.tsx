import { useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'

const endpoint = import.meta.env.VITE_GUEST_SCRIPT_URL
const titles = ['Mr.', 'Mrs', 'Ms.', 'Miss', 'Mx.', 'Dr.', 'Prof.', 'Pundit.', 'Other', 'No Title']
const partnerTitles = titles.map(t => t === 'Mrs' || t === 'Miss' ? t + '.' : t)
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function names(partner = false) {
  const prefix = partner ? 'partner' : 'guest'
  return <>
    <label className="wide">Title
      <select name={prefix + 'Title'} autoComplete={'section-' + prefix + ' honorific-prefix'} required={!partner}>
        <option value="">Select a title</option>
        {(partner ? partnerTitles : titles).map(t => <option key={t}>{t}</option>)}
      </select>
    </label>
    {['First', 'Last'].map((part, i) => <label key={part}>{part} Name
      <input name={prefix + part} required={!partner} maxLength={150} pattern=".*\S.*"
        autoComplete={'section-' + prefix + (i ? ' family-name' : ' given-name')} />
    </label>)}
  </>
}

function field(name: string, label: string, autoComplete: string, type = 'text', wide = false) {
  return <label className={wide ? 'wide' : ''}>{label}
    <input name={name} type={type} autoComplete={autoComplete} required={name !== 'line2'}
      maxLength={250} pattern={type === 'tel' ? '(?=(?:[^0-9]*[0-9]){7,15}[^0-9]*$)[0-9+\\(\\). \\-]+' : '.*\\S.*'}
      title={type === 'tel' ? 'Enter 7 to 15 digits, including the area code.' : undefined} />
  </label>
}

export function GuestDetails() {
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(true)
  const [partner, setPartner] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sending' | 'error' | 'sent'>('idle')
  const sheet = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const busy = useRef(false)
  const host = document.getElementById('stationery')
  if (!endpoint || !host) return null

  function toggle() {
    const paper = sheet.current!
    const show = !open
    setOpen(show)
    setHidden(false)
    paper.hidden = false
    const duration = reduced() ? 0 : .55
    gsap.fromTo(paper, show ? {rotationX: -65, opacity: 0} : {}, {
      rotationX: show ? 0 : -65, opacity: show ? 1 : 0,
      transformPerspective: 1100, transformOrigin: 'top center', overwrite: true,
      duration, ease: 'power2.inOut',
      onComplete: () => { setHidden(!show) },
    })
    if (!show) trigger.current?.focus({preventScroll: true})
    window.scrollTo({top: show ? paper.offsetTop - 16 : 0, behavior: duration ? 'smooth' : 'instant'})
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current) return
    busy.current = true
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setStatus('sending')
    try {
      const id = crypto.randomUUID()
      // A simple POST avoids OPTIONS. Read the redirected JSON before confirming.
      const response = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', signal: AbortSignal.timeout(45000),
        body: JSON.stringify({id, values}),
      })
      const result = await response.json()
      if (!response.ok || result.ok !== true || result.id !== id) throw new Error()
      setStatus('sent')
      if (!sheet.current?.inert) sheet.current?.focus()
    } catch {
      busy.current = false
      setStatus('error')
    }
  }

  const sending = status === 'sending'
  return <>
    <button className="details-link" ref={trigger} aria-expanded={open} aria-controls="details"
      onClick={toggle}>A few details before the big day…</button>
    {createPortal(<section id="details" ref={sheet} hidden={hidden} data-status={status}
      inert={!open} tabIndex={-1} aria-label="Guest information">
      {status === 'sent' ? <div className="thank-you" role="status">
        <div className="love-letter" aria-hidden="true">
          <svg width="48" height="36" viewBox="0 0 48 36" fill="none" stroke="currentColor" strokeWidth="1.4">
            <rect x="2" y="3" width="44" height="30" rx="2" />
            <path d="M3 4 24 20 45 4M3 32 19 17M45 32 29 17" />
            <path fill="#773747" stroke="none" d="M24 25C9 15 21 10 24 16C27 10 39 15 24 25Z" />
          </svg>
        </div>
        <h2>Thank you!</h2>
        <p>A little more love is on its way.</p>
      </div> :
        <form onSubmit={submit} aria-busy={sending}>
          <fieldset disabled={sending}>
            <legend>Your details</legend>
            {names()}
            {field('email', 'Email Address', 'email', 'email', true)}
            {field('phone', 'Phone Number', 'tel', 'tel', true)}
          </fieldset>
          <fieldset disabled={sending}>
            <legend>Mailing address</legend>
            {field('line1', 'Address 1', 'address-line1', 'text', true)}
            {field('line2', 'Address 2 (optional)', 'address-line2', 'text', true)}
            {field('city', 'City', 'address-level2')}
            {field('region', 'State/Province', 'address-level1')}
            {field('zip', 'Postal/ZIP Code', 'postal-code')}
            {field('country', 'Country', 'country-name')}
          </fieldset>
          <label className="partner"><input type="checkbox" checked={partner} disabled={sending}
            onChange={e => setPartner(e.target.checked)} /> Add your spouse or partner</label>
          <fieldset hidden={!partner} disabled={!partner || sending}>
            <legend>Spouse/Partner <small>(optional)</small></legend>
            {names(true)}
          </fieldset>
          {status === 'error' && <p role="alert">We couldn’t confirm delivery. Please try again or email contact@ambikevin.ca.</p>}
          <button className="send" disabled={sending} aria-live="polite">
            {sending && <span className="spinner" aria-hidden="true" />}
            {sending ? 'Sending…' : 'Send with love'}
          </button>
        </form>}
      <button className="details-link" onClick={toggle}>Back to the invitation</button>
    </section>, host)}
  </>
}
