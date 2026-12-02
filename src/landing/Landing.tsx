import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Boxes, Check, Gauge, Layers, Mail, MapPin, Phone, Ruler, ShieldCheck, Wrench } from 'lucide-react'
import { TapeRoll, VendorMark } from '@/components/brand'
import { Button, Field, Input, Select, Textarea } from '@/components/ui'
import { CATEGORIES } from '@/data/seed'
import { cx } from '@/lib/format'
import { Link } from '@/lib/router'
import { useStore } from '@/lib/store'
import TapeFall from './TapeFall'
import { consumePendingSection, goToSection, SiteFooter, SiteHeader } from './Chrome'

export default function Landing() {
  useEffect(() => consumePendingSection(), [])
  return (
    <div className="bg-ink text-white">
      <SiteHeader />
      <main>
        <Hero />
        <TapeFall />
        <Products />
        <About />
        <Industries />
        <Capabilities />
        <Partners />
        <Contact />
      </main>
      <SiteFooter />
    </div>
  )
}

function Eyebrow({ children, dark = true }: { children: string; dark?: boolean }) {
  return (
    <p className={cx('flex items-center gap-3 text-[15px] font-semibold', dark ? 'text-silver' : 'text-graphite-500')}>
      <span className="h-px w-10 bg-red" />
      {children}
    </p>
  )
}

function Hero() {
  return (
    <section id="home" className="relative min-h-[100svh] overflow-hidden">
      <img src="/images/hero.jpg" alt="Automotive assembly line with industrial adhesive tape rolls on a steel workbench" className="absolute inset-0 h-full w-full object-cover object-[70%_center]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(17,19,21,0.96)_0%,rgba(17,19,21,0.82)_38%,rgba(17,19,21,0.25)_75%,rgba(17,19,21,0.4)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-ink to-transparent" />
      {/* metallic detailing */}
      <div className="absolute top-0 bottom-0 left-[max(20px,calc((100vw-1440px)/2+40px))] hidden w-px bg-gradient-to-b from-transparent via-white/15 to-transparent md:block" />

      <div className="relative mx-auto flex min-h-[100svh] max-w-[1440px] flex-col justify-end px-5 pt-32 pb-14 md:px-10 md:pb-20 lg:justify-center">
        <div className="max-w-[860px] md:pl-10">
          <Eyebrow>Automotive adhesive tape solutions</Eyebrow>
          <h1 className="font-display mt-7 text-[46px] leading-[0.98] font-black sm:text-[64px] lg:text-[88px]">
            Precision That Sticks.
            <br />
            <span className="text-metal">Performance That Lasts.</span>
          </h1>
          <p className="mt-7 max-w-[600px] text-[17px] leading-relaxed text-silver-200/90 md:text-[19px]">
            Motobond supplies double-sided, foam, masking, PVC, PET and specialty tapes to automotive OEMs, their supply chains and branding studios. We stock about 200 formats and cut each one to the length your line needs.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => goToSection('products')}>
              Explore Products <ArrowRight size={19} />
            </Button>
            <Button size="lg" variant="metal" onClick={() => goToSection('capabilities')}>
              Discover Our Capabilities
            </Button>
          </div>
        </div>

        <dl className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:ml-10 md:max-w-[860px] md:grid-cols-4">
          {[
            ['200+', 'Tape formats in stock'],
            ['20', 'Partner mills and vendors'],
            ['±0.5 mm', 'Cutting tolerance'],
            ['Roll-level', 'Inventory tracking'],
          ].map(([v, l]) => (
            <div key={l} className="bg-ink/70 px-5 py-5 backdrop-blur-sm">
              <dt className="font-display text-[26px] font-bold text-white md:text-[30px]">{v}</dt>
              <dd className="mt-1 text-[14.5px] text-silver">{l}</dd>
            </div>
          ))}
        </dl>
      </div>
      <button onClick={() => window.scrollBy({ top: window.innerHeight * 0.9, behavior: 'smooth' })} className="absolute right-8 bottom-10 hidden items-center gap-3 text-[14px] text-silver transition-colors hover:text-white lg:flex">
        Scroll to unroll <span className="grid size-10 place-items-center rounded-full border border-white/20"><ArrowDown size={16} /></span>
      </button>
    </section>
  )
}

function Products() {
  const { stock } = useStore()
  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    for (const s of stock) if (s.product.active) m[s.product.category] = (m[s.product.category] ?? 0) + 1
    return m
  }, [stock])
  const spans = ['lg:col-span-7', 'lg:col-span-5', 'lg:col-span-4', 'lg:col-span-4', 'lg:col-span-4', 'lg:col-span-4', 'lg:col-span-4', 'lg:col-span-4']
  return (
    <section id="products" className="relative bg-ink pt-10 pb-28 md:pb-36">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid items-end gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Eyebrow>Product range</Eyebrow>
            <h2 className="font-display mt-6 text-[40px] leading-[1.02] font-extrabold md:text-[64px]">
              Eight tape families.
              <br />
              <span className="text-silver">About two hundred formats.</span>
            </h2>
          </div>
          <p className="max-w-[520px] text-[17px] leading-relaxed text-silver-200/85 lg:justify-self-end">
            From fine-line masking to 3 mm acrylic foam, every family is stocked in several widths and thicknesses. We cut any of them to length the same day.
          </p>
        </div>

        <div className="relative mt-14 overflow-hidden rounded-3xl">
          <img src="/images/assortment.jpg" alt="Assortment of foam, PET, masking, aluminium and double-sided tape rolls" className="h-[340px] w-full object-cover md:h-[520px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
          <div className="absolute right-6 bottom-6 left-6 flex flex-wrap items-end justify-between gap-6 md:right-10 md:bottom-10 md:left-10">
            <p className="font-display max-w-[560px] text-[26px] leading-tight font-bold md:text-[36px]">Tapes engineered for automotive surfaces, tolerances and timelines.</p>
            <Button variant="metal" onClick={() => goToSection('contact')}>
              Request a sample <ArrowUpRight size={17} />
            </Button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-12">
          {CATEGORIES.map((c, i) => (
            <Link
              key={c.id}
              to={`/products/${c.id}`}
              className={cx(
                'group relative flex min-h-[380px] flex-col overflow-hidden rounded-3xl border border-white/8 p-7 transition-[border,transform] duration-500 hover:-translate-y-1 hover:border-white/25 md:p-9',
                spans[i],
                i === 1 ? 'metal text-ink' : 'metal-dark',
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <span className={cx('font-mono text-[14px]', i === 1 ? 'text-graphite-500' : 'text-silver')}>{String(i + 1).padStart(2, '0')}</span>
                <span className={cx('rounded-full px-3 py-1 text-[13px] font-semibold', i === 1 ? 'bg-ink/8 text-graphite' : 'bg-white/6 text-silver-200')}>{counts[c.id] ?? 0} formats</span>
              </div>
              <div className={cx('relative my-4 flex flex-1 items-center', i < 2 ? 'justify-end' : 'justify-center')}>
                <div className="transition-transform duration-700 ease-out group-hover:-rotate-6 group-hover:scale-[1.04]">
                  <TapeRoll tone={c.tone} size={i < 2 ? 300 : 220} depth={c.id === 'protective-film' ? 0.9 : c.id === 'foam' ? 0.5 : 0.3} />
                </div>
              </div>
              <div className={cx(i < 2 && 'lg:max-w-[70%]')}>
                <h3 className={cx('font-display text-[26px] leading-tight font-bold md:text-[30px]', i === 1 ? 'text-ink' : 'text-white')}>{c.name}</h3>
                <p className={cx('mt-3 text-[16px] leading-relaxed', i === 1 ? 'text-graphite' : 'text-silver-200/80')}>{c.description}</p>
                <span className={cx('mt-6 inline-flex items-center gap-2 text-[15.5px] font-semibold', i === 1 ? 'text-red-700' : 'text-white')}>
                  Explore Products
                  <span className="grid size-8 place-items-center rounded-full bg-red text-white transition-transform duration-300 group-hover:translate-x-1">
                    <ArrowRight size={16} />
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function About() {
  return (
    <section id="about" className="brushed-light text-ink">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <Eyebrow dark={false}>About Motobond</Eyebrow>
          <h2 className="font-display mt-6 text-[38px] leading-[1.04] font-extrabold md:text-[56px]">
            The bond between material science and the production line.
          </h2>
        </div>
        <div className="flex flex-col justify-end gap-8">
          <p className="text-[18px] leading-relaxed text-graphite md:text-[20px]">
            We buy tape in master rolls from specialist mills and keep it ready on our racks. We cut it to the exact length a job needs, then track the remaining roll metre by metre so nothing is wasted or lost.
          </p>
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-silver-200 bg-silver-200 sm:grid-cols-3">
            {[
              ['Stock depth', 'Most formats ship from our own racks, not from a mill backorder.'],
              ['Cut accuracy', 'Calibrated cutting stations, recorded for every job.'],
              ['Traceability', 'Each roll carries a unique ID, vendor and invoice reference.'],
            ].map(([t, d]) => (
              <div key={t} className="bg-paper-50 p-6">
                <p className="text-[17px] font-bold">{t}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-graphite-500">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const INDUSTRIES = [
  { id: 'oem', name: 'Automotive OEMs', img: '/images/oem.jpg', d: 'Line-side supply of emblem, trim and moulding tapes, qualified against OEM bonding specifications and delivered on schedule.', uses: ['Exterior emblems', 'Body side mouldings', 'Paint shop masking'] },
  { id: 't1', name: 'Tier 1 Suppliers', img: '/images/tier1.jpg', d: 'High-volume foam and double-sided formats for door panels, instrument clusters and interior modules.', uses: ['Door panel assembly', 'NVH damping', 'Harness wrapping'] },
  { id: 't2', name: 'Tier 2 Suppliers', img: '/images/tier2.jpg', d: 'Rolls cut to width and length for die-cutters and component makers who need consistent feedstock.', uses: ['Die-cut gaskets', 'Foam pads', 'Liner-ready parts'] },
  { id: 'branding', name: 'Automotive Branding', img: '/images/branding.jpg', d: 'Application and masking tapes for fleet wraps, dealership graphics and showroom branding projects.', uses: ['Vehicle wraps', 'Dealer graphics', 'Fleet livery'] },
  { id: 'sticker', name: 'Stickering', img: '/images/sticker.jpg', d: 'Clean-release and transfer tapes for decals and stripes on two-wheelers and passenger cars.', uses: ['Decal transfer', 'Stripe kits', 'Fine-line work'] },
  { id: 'industrial', name: 'Industrial Manufacturing', img: '/images/warehouse.jpg', d: 'Specialty aluminium, PET and conductive tapes for electrical, appliance and general manufacturing.', uses: ['Heat shielding', 'Electrical insulation', 'Surface protection'] },
]

function Industries() {
  const [active, setActive] = useState(0)
  const ind = INDUSTRIES[active]
  return (
    <section id="industries" className="relative bg-ink py-24 md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <Eyebrow>Industries we serve</Eyebrow>
            <h2 className="font-display mt-6 max-w-[760px] text-[38px] leading-[1.04] font-extrabold md:text-[56px]">From the OEM line to the branding studio.</h2>
          </div>
        </div>
        <div className="mt-14 grid gap-6 lg:grid-cols-[400px_1fr]">
          <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0" role="tablist" aria-label="Industries">
            {INDUSTRIES.map((x, i) => (
              <button
                key={x.id}
                role="tab"
                aria-selected={active === i}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                className={cx(
                  'group flex shrink-0 items-center justify-between gap-6 rounded-2xl border px-5 py-4 text-left transition-colors lg:py-5',
                  active === i ? 'border-white/20 bg-white/6' : 'border-white/6 hover:border-white/15',
                )}
              >
                <span className="flex items-center gap-4">
                  <span className={cx('font-mono text-[13px]', active === i ? 'text-red' : 'text-silver/60')}>0{i + 1}</span>
                  <span className={cx('text-[17px] font-semibold whitespace-nowrap md:text-[19px]', active === i ? 'text-white' : 'text-silver-200/80')}>{x.name}</span>
                </span>
                <ArrowRight size={18} className={cx('hidden transition-all lg:block', active === i ? 'translate-x-0 text-red opacity-100' : '-translate-x-2 opacity-0')} />
              </button>
            ))}
          </div>
          <div className="relative min-h-[460px] overflow-hidden rounded-3xl md:min-h-[600px]">
            {INDUSTRIES.map((x, i) => (
              <img
                key={x.id}
                src={x.img}
                alt={x.name}
                className={cx('absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1200ms] ease-out', i === active ? 'scale-100 opacity-100' : 'scale-105 opacity-0')}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
            <div key={ind.id} className="absolute right-0 bottom-0 left-0 p-7 md:p-12">
              <h3 className="font-display text-[32px] font-extrabold md:text-[46px]">{ind.name}</h3>
              <p className="mt-4 max-w-[620px] text-[17px] leading-relaxed text-silver-200">{ind.d}</p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {ind.uses.map((u) => (
                  <li key={u} className="rounded-full border border-white/20 bg-ink/40 px-4 py-2 text-[14.5px] font-medium backdrop-blur-sm">
                    {u}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const CAPS = [
  { icon: Ruler, t: 'Precision cutting', d: 'Length and width cutting to ±0.5 mm on calibrated stations. Every cut is logged against the roll it came from.', m: '±0.5 mm' },
  { icon: Layers, t: 'Adhesive solutions', d: 'We match acrylic, rubber and silicone systems to the substrate, temperature and service life the job requires.', m: '8 families' },
  { icon: ShieldCheck, t: 'Product quality', d: 'Incoming rolls are inspected and damaged stock is quarantined, so it never reaches your line.', m: 'Batch checked' },
  { icon: Wrench, t: 'Customised requirements', d: 'Non-standard widths, kitting and short runs for prototypes, launches and aftermarket programmes.', m: 'Short runs' },
  { icon: Boxes, t: 'Inventory capabilities', d: 'Live roll-level stock lets us confirm availability straight away and reserve material for your schedule.', m: 'Roll-level' },
]

function Capabilities() {
  return (
    <section id="capabilities" className="metal-dark relative overflow-hidden py-24 md:py-32">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 md:px-10 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>Capabilities</Eyebrow>
          <h2 className="font-display mt-6 text-[38px] leading-[1.04] font-extrabold md:text-[56px]">Engineered process, end to end.</h2>
          <div className="relative mt-10 overflow-hidden rounded-3xl">
            <img src="/images/slitting.jpg" alt="Precision tape slitting machine cutting a master roll" className="h-[320px] w-full object-cover md:h-[440px]" />
            <div className="absolute inset-0 bg-gradient-to-tr from-ink/70 to-transparent" />
            <div className="absolute bottom-5 left-5 flex items-center gap-3 rounded-xl bg-ink/70 px-4 py-3 backdrop-blur-sm">
              <Gauge size={20} className="text-red" />
              <span className="text-[15px] font-semibold">Calibrated slitting and rewinding</span>
            </div>
          </div>
        </div>
        <ol className="flex flex-col">
          {CAPS.map((c, i) => (
            <li key={c.t} className="group grid grid-cols-[auto_1fr] gap-6 border-b border-white/8 py-8 first:pt-0 md:grid-cols-[auto_1fr_auto] md:gap-8">
              <span className="grid size-14 place-items-center rounded-2xl border border-white/10 bg-ink text-silver-200 transition-colors group-hover:border-red group-hover:text-white">
                <c.icon size={24} />
              </span>
              <div>
                <p className="font-mono text-[13px] text-silver/60">0{i + 1}</p>
                <h3 className="mt-1 text-[22px] font-bold md:text-[24px]">{c.t}</h3>
                <p className="mt-2 max-w-[520px] text-[16px] leading-relaxed text-silver-200/80">{c.d}</p>
              </div>
              <span className="font-display col-start-2 text-[20px] font-bold text-red md:col-start-3 md:text-right">{c.m}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Partners() {
  const { vendors } = useStore()
  const top = vendors.slice(0, 10)
  const bottom = vendors.slice(10, 20)
  const Row = ({ list, dir }: { list: typeof vendors; dir: 'l' | 'r' }) => (
    <div className="marquee-track relative overflow-hidden py-2 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
      <div className={cx('marquee-row flex w-max gap-5', dir === 'l' ? 'animate-marquee-l' : 'animate-marquee-r')}>
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex gap-5" aria-hidden={copy === 1}>
            {list.map((v) => (
              <li key={v.id} className="flex h-[96px] w-[300px] shrink-0 items-center justify-center rounded-2xl border border-silver-200 bg-white px-6 transition-[border,box-shadow] duration-300 hover:border-silver hover:shadow-[0_8px_30px_-12px_rgba(17,19,21,0.25)]">
                <VendorMark vendor={v} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
  return (
    <section id="partners" className="brushed-light overflow-hidden py-24 text-ink md:py-32">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <Eyebrow dark={false}>Partner vendors</Eyebrow>
            <h2 className="font-display mt-6 max-w-[780px] text-[38px] leading-[1.04] font-extrabold md:text-[56px]">Sourced from twenty specialist mills and converters.</h2>
          </div>
          <p className="max-w-[420px] text-[16px] leading-relaxed text-graphite-500">Each supplier is qualified for the tape families it provides. Every roll we hold can be traced back to its vendor and invoice.</p>
        </div>
      </div>
      <div className="mt-14 flex flex-col gap-4">
        <Row list={top} dir="l" />
        <Row list={bottom} dir="r" />
      </div>
      <p className="mx-auto mt-8 max-w-[1440px] px-5 text-[14px] text-graphite-500 md:px-10">Logos shown are placeholders and will be replaced with approved partner artwork. Hover a row to pause it.</p>
    </section>
  )
}

function Contact() {
  const [form, setForm] = useState({ name: '', company: '', email: '', phone: '', type: 'Product enquiry', message: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sent, setSent] = useState(false)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const err: Record<string, string> = {}
    if (!form.name.trim()) err.name = 'Please enter your name.'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = 'Enter a valid email address.'
    if (form.message.trim().length < 10) err.message = 'Tell us a little more (at least 10 characters).'
    setErrors(err)
    if (Object.keys(err).length === 0) setSent(true) // TODO: POST /api/enquiries once the backend is live
  }
  return (
    <section id="contact" className="bg-paper text-ink">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 py-24 md:px-10 md:py-32 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
        <div>
          <Eyebrow dark={false}>Contact</Eyebrow>
          <h2 className="font-display mt-6 text-[38px] leading-[1.04] font-extrabold md:text-[56px]">Tell us what needs to stick.</h2>
          <p className="mt-6 max-w-[460px] text-[17px] leading-relaxed text-graphite">Send us the substrate, size and quantity. Our applications team replies within one working day with a recommendation and a quote.</p>
          <ul className="mt-10 flex flex-col gap-5">
            {[
              [MapPin, 'Address', 'Plot 42, MIDC Chakan Industrial Area, Pune, Maharashtra 410501'],
              [Mail, 'Email', 'sales@motobond.example'],
              [Phone, 'Phone', '+91 20 0000 0000'],
            ].map(([Icon, l, v]) => {
              const I = Icon as typeof MapPin
              return (
                <li key={l as string} className="flex gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-ink text-white">
                    <I size={20} />
                  </span>
                  <span>
                    <span className="block text-[14px] text-graphite-500">{l as string}</span>
                    <span className="text-[16.5px] font-semibold">{v as string}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
        <div className="rounded-3xl border border-silver-200 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(17,19,21,0.35)] md:p-10">
          {sent ? (
            <div className="flex min-h-[420px] flex-col items-start justify-center">
              <span className="grid size-14 place-items-center rounded-full bg-ok/10 text-ok">
                <Check size={28} />
              </span>
              <h3 className="font-display mt-6 text-[32px] font-bold">Thank you, {form.name.split(' ')[0]}.</h3>
              <p className="mt-3 max-w-md text-[16.5px] text-graphite">Your enquiry has been noted. In this prototype nothing is sent yet; once the backend is connected, enquiries will go to the sales team.</p>
              <Button className="mt-8" variant="secondary" onClick={() => { setSent(false); setForm({ name: '', company: '', email: '', phone: '', type: 'Product enquiry', message: '' }) }}>
                Send another enquiry
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-5 md:grid-cols-2">
              <Field label="Full name" htmlFor="c-name" error={errors.name}>
                <Input id="c-name" value={form.name} onChange={set('name')} invalid={!!errors.name} placeholder="Your name" />
              </Field>
              <Field label="Company" htmlFor="c-co">
                <Input id="c-co" value={form.company} onChange={set('company')} placeholder="Company name" />
              </Field>
              <Field label="Work email" htmlFor="c-em" error={errors.email}>
                <Input id="c-em" type="email" value={form.email} onChange={set('email')} invalid={!!errors.email} placeholder="name@company.com" />
              </Field>
              <Field label="Phone" htmlFor="c-ph">
                <Input id="c-ph" type="tel" value={form.phone} onChange={set('phone')} placeholder="+91" />
              </Field>
              <Field label="Enquiry type" htmlFor="c-ty" className="md:col-span-2">
                <Select id="c-ty" value={form.type} onChange={set('type')}>
                  {['Product enquiry', 'Custom cutting requirement', 'Bulk / OEM supply', 'Become a vendor partner', 'Other'].map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Requirement details" htmlFor="c-msg" error={errors.message} className="md:col-span-2">
                <Textarea id="c-msg" value={form.message} onChange={set('message')} placeholder="Tape type, width, length per piece, monthly volume, substrate" rows={5} />
              </Field>
              <div className="flex flex-wrap items-center justify-between gap-4 md:col-span-2">
                <p className="text-[14px] text-graphite-500">We reply within one working day.</p>
                <Button type="submit" size="lg">
                  Send enquiry <ArrowRight size={18} />
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
