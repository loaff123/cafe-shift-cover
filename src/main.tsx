import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Clock3,
  CodeXml,
  Database,
  Download,
  FileSpreadsheet,
  MapPin,
  Pause,
  Play,
  PhoneCall,
  RotateCcw,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { Mascot, PeriodIcon } from './Artwork'
import { type CsvKind, downloadCsv } from './csv'
import {
  affectedDay,
  data,
  days,
  delta,
  money,
  people,
  type Person,
  type Phase,
  sick,
  skillFor,
  skills,
  sub,
} from './data'
import { TechnicalDetails } from './TechnicalDetails'
import './styles.css'

const source = 'https://github.com/loaff123/cafe-shift-cover'
type Lang = 'en' | 'zh'
type Props = { lang: Lang }
type View = Props & { phase: Phase; original: boolean }
const { normal, cover, gap, noCover, sickSlot } = data

function Header({ lang, setLang }: Props & { setLang: (lang: Lang) => void }) {
  const zh = lang === 'zh'
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const motion = paused ? (zh ? '开启动画' : 'Play motion') : zh ? '暂停动画' : 'Pause motion'
  useEffect(() => {
    document.documentElement.dataset.motion = paused ? 'off' : 'on'
  }, [paused])
  return (
    <header className="top">
      <div className="wrap top-inner">
        <div className="brand">
          <img src="./cup.svg" alt="" width="44" height="44" />
          Café shifts
        </div>
        <span className="location">
          <MapPin size={17} />
          {zh ? '澳大利亚 · 墨尔本' : 'Melbourne, VIC'}
        </span>
        <div className="tools">
          <a
            className="source"
            href={source}
            target="_blank"
            rel="noreferrer"
            aria-label={zh ? '在 GitHub 查看源代码' : 'View source on GitHub'}
          >
            <CodeXml size={20} />
            <span>{zh ? '源代码' : 'View source'}</span>
            <ArrowUpRight size={15} />
          </a>
          <button className="motion" title={motion} aria-label={motion} onClick={() => setPaused(!paused)}>
            {paused ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}
          </button>
          <div className="segment language" aria-label={zh ? '界面语言' : 'Language'} role="group">
            <button lang="en" aria-pressed={!zh} onClick={() => setLang('en')}>
              EN
            </button>
            <button lang="zh-Hans" aria-pressed={zh} onClick={() => setLang('zh')}>
              中文
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}

function ExportMenu({ lang }: Props) {
  const zh = lang === 'zh'
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => {
      if (!panel.current?.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  const options: Record<CsvKind, string> = {
    original: zh ? '原始排班表' : 'Original roster',
    updated: zh ? '替班后排班表' : 'Updated roster',
    changes: zh ? '变更记录' : 'Change log',
  }
  return (
    <div className="export" ref={panel}>
      <button
        className="outline"
        ref={trigger}
        aria-label={zh ? '导出 CSV' : 'Export CSV'}
        aria-expanded={open}
        aria-controls="exports"
        onClick={() => setOpen(!open)}
      >
        <Download size={17} />
        <span>{zh ? '导出 CSV' : 'Export CSV'}</span>
        <ChevronDown size={15} />
      </button>
      <div id="exports" className="export-menu" hidden={!open}>
        <strong>{zh ? '有替班人 · 已验证' : 'Cover available · Validated'}</strong>
        {(Object.keys(options) as CsvKind[]).map((kind) => (
          <button
            key={kind}
            onClick={() => {
              downloadCsv(kind)
              setOpen(false)
              trigger.current?.focus()
            }}
          >
            <FileSpreadsheet size={17} />
            {options[kind]}
          </button>
        ))}
      </div>
    </div>
  )
}

function Scenario({ lang, phase, change }: Props & { phase: Phase; change: (next: Phase) => void }) {
  const zh = lang === 'zh'
  const { changedShifts, affectedPeople } = cover.changes
  const crew = gap.roster[sickSlot].length
  const needed = data.demand[sickSlot]
  const absent = noCover.absences.length
  const copy = {
    normal: {
      title: zh ? `谁能替 ${sick.name} 上班？` : `Who can cover for ${sick.name}?`,
      text: zh
        ? `${sick.name} 是周六早班（7:00 至 11:00）唯一的咖啡师。`
        : `${sick.name} is the only barista on Saturday morning, 7–11 am.`,
      label: zh ? '请病假' : 'Call in sick',
      icon: PhoneCall,
      next: 'gap',
    },
    gap: {
      title: zh ? `${sick.name} 请假了，${sub.name} 可以替班` : `${sick.name} is out. ${sub.name} can cover.`,
      text: zh
        ? `周六早班现有 ${crew} 人，需 ${needed} 人。还缺 1 名咖啡师。`
        : `Saturday morning needs 1 barista. Only ${crew} of ${needed} spots are filled.`,
      label: zh ? '寻找替班' : 'Find cover',
      icon: Search,
      next: 'cover',
    },
    cover: {
      title: zh ? (
        `${sub.name} 替 ${sick.name} 上周六早班`
      ) : (
        <>
          {sub.name} takes {sick.name}’s <span className="full-day">Saturday morning </span>shift.
        </>
      ),
      text: zh
        ? `变更 ${changedShifts.length} 个班次 · 涉及 ${affectedPeople.length} 人 · 工资 +${money(delta)}`
        : `${changedShifts.length} shift changed · ${affectedPeople.length} people affected · +${money(delta)} in wages`,
      label: zh ? '再试一次' : 'Start over',
      icon: RotateCcw,
      next: 'normal',
    },
    noCover: {
      title: zh ? '周六早班还缺 1 名咖啡师' : 'Saturday morning is short 1 barista.',
      text: zh
        ? `所有 ${absent} 名咖啡师均无法上班。需要 ${needed} 人，目前只有 ${crew} 人。`
        : `All ${absent} baristas are unavailable. Only ${crew} of ${needed} spots are filled.`,
      label: zh ? '再试一次' : 'Start over',
      icon: RotateCcw,
      next: 'normal',
    },
  } as const
  const { title, text, label, icon: Icon, next } = copy[phase]
  return (
    <section className={'scenario ' + phase} aria-label={zh ? '病假模拟' : 'Sick leave simulation'}>
      <Mascot />
      <div className="prompt" role="status" aria-atomic="true">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <div className="actions">
        <div className="select-wrap" title={zh ? '预先计算的情景' : 'Precomputed scenarios'}>
          <select
            aria-label={zh ? '替班情景' : 'Scenario'}
            value={phase === 'noCover' ? 'noCover' : 'available'}
            onChange={(e) => change(e.target.value === 'noCover' ? 'noCover' : 'gap')}
          >
            <option value="available">{zh ? '有人可替班' : 'Cover available'}</option>
            <option value="noCover">{zh ? '无人可替班' : 'No cover'}</option>
          </select>
          <ChevronDown size={17} />
        </div>
        <button className="primary" onClick={() => change(next)}>
          <Icon size={19} />
          {label}
        </button>
      </div>
    </section>
  )
}

function PersonDialog({
  person,
  close,
  lang,
  phase,
  original,
}: View & { person: Person; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  const zh = lang === 'zh'
  const skill = skillFor(person)
  const view = original ? normal : phase === 'noCover' ? gap : data[phase]
  const absences = original ? [] : (data[phase].absences as { id: string; slot: number }[])
  const count = view.roster.filter((row) => row.includes(person.id)).length
  return (
    <dialog
      ref={dialog}
      onClose={close}
      aria-labelledby="person-name"
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close()
      }}
    >
      <div className="dialog-body">
        <button className="close" aria-label={zh ? '关闭' : 'Close'} onClick={() => dialog.current?.close()}>
          <X size={21} />
        </button>
        <div className="person-header">
          <span className={'swatch ' + person.skills[0]}>
            <skill.icon size={24} />
          </span>
          <h2 id="person-name">{person.name}</h2>
          <span>{skill[lang]}</span>
        </div>
        <dl className="facts">
          <div>
            <dt>{zh ? '假设时薪' : 'Assumed rate'}</dt>
            <dd>
              {money(person.rate)}/{zh ? '时' : 'hr'}
            </dd>
          </div>
          <div>
            <dt>{zh ? '本周班次' : 'Assigned'}</dt>
            <dd>{count}</dd>
          </div>
          <div>
            <dt>{zh ? '目标班次' : 'Target'}</dt>
            <dd>{person.target}</dd>
          </div>
          <div>
            <dt>{zh ? '每周上限' : 'Weekly cap'}</dt>
            <dd>{person.cap}</dd>
          </div>
        </dl>
        <h3>{zh ? '本周可用时间' : 'Weekly availability'}</h3>
        <table className="availability">
          <thead>
            <tr>
              <th />
              {days.map((day) => (
                <th key={day.en}>{day[lang]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[0, 1].map((period) => (
              <tr key={period}>
                <th>{period ? (zh ? '晚' : 'PM') : zh ? '早' : 'AM'}</th>
                {days.map((day, i) => {
                  const slot = 2 * i + period
                  const absent = absences.some((row) => row.id === person.id && row.slot === slot)
                  return (
                    <td key={day.en}>
                      {view.roster[slot].includes(person.id)
                        ? '●'
                        : person.available.includes(slot) && !absent
                          ? '○'
                          : '–'}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p>{zh ? '● 已排班　○ 有空　– 不可用' : '● Assigned　○ Available　– Unavailable'}</p>
      </div>
    </dialog>
  )
}

function Schedule({
  lang,
  phase,
  original,
  day,
  setDay,
}: View & { day: number; setDay: (day: number) => void }) {
  const zh = lang === 'zh'
  const [person, show] = useState<Person | null>(null)
  const isGap = !original && (phase === 'gap' || phase === 'noCover')
  const view = original || phase === 'normal' ? normal : isGap ? gap : cover
  const periods = zh ? ['早班', '晚班'] : ['Morning', 'Evening']
  const ranges = zh ? ['07:00–11:00', '16:00–20:00'] : ['7–11 am', '4–8 pm']
  function cell(i: number, period: number) {
    const slot = i * 2 + period
    const changed = !original && phase !== 'normal' && cover.changes.changedShifts.includes(slot)
    const highlight = changed ? (isGap ? 'vacant' : 'filled') : ''
    return (
      <td key={i} className={`${day === i ? 'selected' : ''} ${highlight}`} data-slot={slot}>
        <div className="crew">
          {changed && isGap && (
            <div className="seat" aria-label={zh ? '缺少一名咖啡师' : 'Barista needed'}>
              <CircleAlert size={16} />
              {zh ? '缺咖啡师' : 'Barista'}
            </div>
          )}
          {view.roster[slot].map((id) => {
            const p = people[id],
              skill = skillFor(p)
            const added = changed && cover.changes.additions.some((a) => a.slot === slot && a.id === id)
            return (
              <button
                key={id}
                className={`employee ${p.skills[0]} ${added ? 'added' : ''}`}
                aria-label={`${p.name}, ${skill[lang]}${added ? (zh ? '，替班' : ', cover') : ''}`}
                aria-haspopup="dialog"
                onClick={() => show(p)}
              >
                <skill.icon size={17} />
                {p.name}
                {added && <Check className="tick" size={16} />}
              </button>
            )
          })}
        </div>
      </td>
    )
  }
  return (
    <>
      <div role="group" className="day-nav" aria-label={zh ? '选择日期' : 'Select day'}>
        {days.map((d, i) => (
          <button key={i} onClick={() => setDay(i)} aria-pressed={day === i}>
            {d[lang]} <strong>{d.date}</strong>
          </button>
        ))}
      </div>
      <div className="board">
        <table className="roster" aria-label={zh ? '排班表' : 'Roster'}>
          <thead>
            <tr>
              <th scope="col">{zh ? '班次' : 'Shift'}</th>
              {days.map((d, i) => (
                <th key={d.en} scope="col" className={i === day ? 'selected' : ''}>
                  {d[lang]} <span>{d.date}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periods.map((label, period) => (
              <tr key={label}>
                <th scope="row">
                  <PeriodIcon morning={period === 0} />
                  <div>{label}</div>
                  <span>{ranges[period]}</span>
                </th>
                {days.map((_, i) => cell(i, period))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {person && <PersonDialog {...{ lang, phase, original, person }} close={() => show(null)} />}
    </>
  )
}

function App() {
  const [lang, setLang] = useState<Lang>('en')
  const [phase, setPhase] = useState<Phase>('normal')
  const [original, compare] = useState(false)
  const [day, setDay] = useState(affectedDay)
  const zh = lang === 'zh'
  useEffect(() => {
    document.documentElement.lang = zh ? 'zh-Hans' : 'en-AU'
    document.title = zh ? 'Café shifts · 每周排班' : 'Café shifts · Weekly roster'
  }, [zh])
  function change(next: Phase) {
    setPhase(next)
    compare(false)
    setDay(affectedDay)
  }
  const current = original ? normal : phase === 'noCover' ? gap : data[phase]
  return (
    <>
      <Header {...{ lang, setLang }} />
      <main className="wrap">
        <div className="intro">
          <div className="title">
            <h1>{zh ? '每周排班' : 'Weekly roster'}</h1>
            <span className={'badge ' + (current.valid ? 'good' : 'bad')}>
              {current.valid ? <CircleCheck size={15} /> : <CircleAlert size={15} />}
              {current.valid ? (zh ? '满员' : 'Fully staffed') : zh ? '1 个空缺' : '1 vacancy'}
            </span>
          </div>
          <div className="summary">
            <span>
              <CalendarDays />
              {zh ? '2026年7月13–19日' : '13–19 July 2026'}
            </span>
            <span>
              <Users />
              {data.staff.length}
              {zh ? ' 名员工' : ' staff'}
            </span>
            <span>
              <Clock3 />
              {current.hours}
              {zh ? ' 小时' : ' hours'}
            </span>
            <span>
              <Wallet />
              {current.wages !== null ? money(current.wages) : zh ? '待定' : 'Pending'}
            </span>
          </div>
          <div className="commands">
            <button className="reset" onClick={() => change('normal')} aria-label={zh ? '重置' : 'Reset'}>
              <RotateCcw size={17} />
              <span>{zh ? '重置' : 'Reset'}</span>
            </button>
            <ExportMenu lang={lang} />
          </div>
        </div>
        <Scenario {...{ lang, phase, change }} />
        <div className="above-board">
          <div className="legend">
            {Object.entries(skills).map(([role, skill]) => (
              <span key={role}>
                <span className={'swatch ' + role}>
                  <skill.icon size={16} />
                </span>
                {skill[lang]}
              </span>
            ))}
          </div>
          {phase !== 'normal' ? (
            <div className="segment compare" role="group" aria-label={zh ? '排班对比' : 'Compare rosters'}>
              <button aria-pressed={original} onClick={() => compare(true)}>
                {zh ? '原始排班' : 'Original'}
              </button>
              <button aria-pressed={!original} onClick={() => compare(false)}>
                {phase === 'cover' ? (zh ? '替班后' : 'Updated') : zh ? '请假后' : 'After sick call'}
              </button>
            </div>
          ) : (
            <span className="hint">{zh ? '点击姓名查看可用时间' : 'Select a name to see availability'}</span>
          )}
        </div>
        <Schedule {...{ lang, phase, day, setDay, original }} />
        <TechnicalDetails lang={lang} />
        <footer>
          <span>
            <Database size={15} />
            {zh ? '模拟情景 · 虚构的墨尔本咖啡馆' : 'Simulation · Fictional Melbourne café'}
          </span>
          <span>{zh ? '时薪为假设值，金额均为澳元' : 'Illustrative rates in AUD'}</span>
        </footer>
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
