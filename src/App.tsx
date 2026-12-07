import { useEffect, useState } from 'react'
import { Clock } from '@phosphor-icons/react'
import { dicts, getList, getText, loadLang, saveLang, type Lang } from './i18n'
import { CookieBar, Faq, FinalCta, Header, LegalDialog, LeadForm, Pricing, SiteFooter, useLead } from './Shared'

type Person = { name: string; role: string; load: number; tasks: string[] }
type Late = { name: string; owner: string; days: number }
type Item = { title: string; text: string }
type Quote = { quote: string; name: string; role: string; avatar: string }
type Stat = { value: string; label: string }

const KEY = '078-lang'
const COOKIE = '078-cookie'

export default function App() {
  const [lang, setLang] = useState<Lang>(() => loadLang(KEY))
  const dict = dicts[lang]
  const t = (k: string) => getText(dict, k)
  const list = <T,>(k: string) => getList<T>(dict, k)
  const lead = useLead(t)
  const [legal, setLegal] = useState<'' | 'privacy' | 'terms'>('')
  const [cookieOpen, setCookieOpen] = useState(() => { try { return !localStorage.getItem(COOKIE) } catch { return true } })
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    saveLang(KEY, lang)
  }, [lang])
  function closeCookie(c: string) { try { localStorage.setItem(COOKIE, c) } catch { /* ignore */ } setCookieOpen(false) }

  const people = list<Person>('week.columns')
  const late = list<Late>('week.lateItems')
  const problems = list<Item>('problem.items')
  const features = list<Item>('features.items')
  const steps = list<Item>('steps.items')
  const stats = list<Stat>('stats.items')
  const quotes = list<Quote>('social.items')
  const nav = [
    { href: '#week', label: t('nav.product') },
    { href: '#features', label: t('nav.features') },
    { href: '#how', label: t('nav.how') },
    { href: '#pricing', label: t('nav.pricing') },
    { href: '#faq', label: t('nav.faq') },
  ]

  return (
    <div id="top" className="min-h-screen bg-paper text-ink">
      <Header t={t} list={list} lang={lang} setLang={setLang} brand="Tandem" nav={nav} />
      <main>
        <section className="mx-auto grid max-w-6xl gap-12 px-5 py-14 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-20">
          <div>
            <p className="mono text-accent">{t('hero.eyebrow')}</p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.05] sm:text-5xl">{t('hero.title')}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{t('hero.subtitle')}</p>
            <div className="mt-7"><LeadForm t={t} list={list} email={lead.email} setEmail={lead.setEmail} error={lead.error} sent={lead.sent} submit={lead.submit} id="email-hero" label={t('form.button')} /></div>
            <p className="mono mt-3 text-muted">{t('hero.proof')}</p>
            <p className="mt-6 border-t border-line pt-4 text-xs text-muted">{t('hero.trust')} · {t('hero.caption')}</p>
          </div>
          <div className="rounded-[var(--radius)] border border-line bg-panel p-5 shadow-[0_24px_60px_-45px_rgba(15,23,42,0.5)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="mono text-accent">{t('week.label')}</p>
              <p className="mono text-muted">{t('week.meta')}</p>
            </div>
            <div className="mt-4 flex gap-6 border-y border-line py-3">
              <div>
                <p className="mono text-muted">{t('week.capacity')}</p>
                <p className="text-xl font-semibold text-accent">{t('week.capacityValue')}</p>
              </div>
              <div>
                <p className="mono text-muted">{t('week.late')}</p>
                <p className="text-xl font-semibold text-rose-600">{t('week.lateValue')}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {people.map((p) => (
                <div key={p.name} className="rounded-[var(--radius)] border border-line bg-paper p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{p.name}</p>
                    <span className={`mono ${p.load > 85 ? 'text-rose-600' : 'text-muted'}`}>{p.load}%</span>
                  </div>
                  <p className="mono text-muted">{p.role}</p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
                    <div className={`h-1.5 rounded-full ${p.load > 85 ? 'bg-rose-500' : 'bg-accent'}`} style={{ width: `${p.load}%` }} />
                  </div>
                  <ul className="mt-2 space-y-1">
                    {p.tasks.map((task) => <li key={task} className="truncate text-xs text-ink/70">· {task}</li>)}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-[var(--radius)] border border-rose-200 bg-rose-50 p-3">
              <p className="mono flex items-center gap-1.5 text-rose-700"><Clock size={13} /> {t('week.lateTitle')}</p>
              <ul className="mt-1.5 space-y-1">
                {late.map((l) => (
                  <li key={l.name} className="flex items-center justify-between gap-2 text-xs text-rose-900">
                    <span className="truncate">{l.name}</span>
                    <span className="mono shrink-0">{l.owner} · {l.days}d</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mono mt-3 text-muted">{t('week.note')}</p>
          </div>
        </section>

        <section id="week" className="border-y border-line bg-panel py-16">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-[1fr_1fr] lg:items-center">
            <div>
              <p className="mono text-accent">{t('problem.eyebrow')}</p>
              <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">{t('problem.title')}</h2>
              <p className="mt-3 text-muted">{t('problem.text')}</p>
              <img src="/photos/planning.jpg" alt="" className="mt-6 h-52 w-full rounded-[var(--radius)] object-cover" loading="lazy" />
            </div>
            <ul className="space-y-4">
              {problems.map((p) => (
                <li key={p.title} className="rounded-[var(--radius)] border border-line bg-paper p-4">
                  <h3 className="font-semibold">{p.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section id="features" className="mx-auto max-w-6xl px-5 py-16">
          <p className="mono text-accent">{t('features.eyebrow')}</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-semibold sm:text-4xl">{t('features.title')}</h2>
          <div className="mt-9 grid gap-5 sm:grid-cols-2">
            {features.map((f) => (
              <article key={f.title} className="rounded-[var(--radius)] border border-line p-6">
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-8 grid grid-cols-3 gap-3">
            <img src="/photos/hero-team.jpg" alt="" className="h-36 w-full rounded-[var(--radius)] object-cover" loading="lazy" />
            <img src="/photos/sticky.jpg" alt="" className="h-36 w-full rounded-[var(--radius)] object-cover" loading="lazy" />
            <img src="/photos/desk.jpg" alt="" className="h-36 w-full rounded-[var(--radius)] object-cover" loading="lazy" />
          </div>
        </section>

        <section id="how" className="border-y border-line bg-panel py-16">
          <div className="mx-auto max-w-6xl px-5">
            <p className="mono text-accent">{t('steps.eyebrow')}</p>
            <h2 className="mt-3 max-w-xl text-3xl font-semibold sm:text-4xl">{t('steps.title')}</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="rounded-[var(--radius)] bg-paper p-5">
                  <span className="mono text-accent">0{i + 1}</span>
                  <h3 className="mt-2 font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {stats.map((s) => (
                <div key={s.label}>
                  <p className="text-3xl font-semibold text-accent">{s.value}</p>
                  <p className="mt-1 text-sm text-muted">{s.label}</p>
                </div>
              ))}
            </div>
            <p className="mono mt-3 text-muted">{t('stats.note')}</p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <p className="mono text-accent">{t('social.eyebrow')}</p>
          <h2 className="mt-3 max-w-xl text-3xl font-semibold sm:text-4xl">{t('social.title')}</h2>
          <div className="mt-9 grid gap-5 md:grid-cols-2">
            {quotes.map((q) => (
              <figure key={q.name} className="rounded-[var(--radius)] border border-line p-6">
                <blockquote className="text-base leading-relaxed">“{q.quote}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-3 border-t border-line pt-4">
                  <img src={`/photos/${q.avatar}`} alt="" className="size-10 rounded-full object-cover" loading="lazy" />
                  <div>
                    <p className="text-sm font-semibold">{q.name}</p>
                    <p className="text-xs text-muted">{q.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
        <Pricing t={t} list={list} />
        <Faq t={t} list={list} />
        <FinalCta t={t} list={list} lead={lead} photo="cta-week.jpg" />
      </main>
      <SiteFooter t={t} list={list} brand="Tandem" onLegal={setLegal} />
      <LegalDialog t={t} list={list} legal={legal} onClose={() => setLegal('')} />
      {cookieOpen && <CookieBar t={t} list={list} onClose={closeCookie} />}
    </div>
  )
}
