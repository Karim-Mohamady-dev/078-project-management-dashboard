import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  CalendarCheck,
  Flag,
  Kanban,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  SquaresFour,
  Trash,
  Translate,
  Users,
} from '@phosphor-icons/react'
import { Badge, EmptyState, Field, Modal, StatCard } from './components/ui.tsx'
import { formatDate, formatMoney, formatNumber, t, type Lang } from './lib/i18n.ts'
import {
  seedMilestones,
  seedProjects,
  seedTasks,
  seedTeam,
  taskFlow,
  todayISO,
  uid,
  type Milestone,
  type Priority,
  type Project,
  type ProjectStatus,
  type Task,
  type TaskStatus,
  type TeamMember,
} from './lib/data.ts'

type View = 'dashboard' | 'projects' | 'tasks' | 'team' | 'milestones'

function useStoredState<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage unavailable */
    }
  }, [key, value])
  return [value, setValue]
}

const projectTone: Record<ProjectStatus, 'gray' | 'accent' | 'amber' | 'green'> = {
  planning: 'gray',
  active: 'accent',
  onHold: 'amber',
  completed: 'green',
}

const taskTone: Record<TaskStatus, 'gray' | 'amber' | 'blue' | 'green'> = {
  todo: 'gray',
  inProgress: 'amber',
  review: 'blue',
  done: 'green',
}

const priorityTone: Record<Priority, 'green' | 'amber' | 'red'> = {
  low: 'green',
  medium: 'amber',
  high: 'red',
}

export default function App() {
  const [lang, setLang] = useStoredState<Lang>('078-project-lang', 'en')
  const [projects, setProjects] = useStoredState<Project[]>('078-project-projects', seedProjects)
  const [tasks, setTasks] = useStoredState<Task[]>('078-project-tasks', seedTasks)
  const [milestones, setMilestones] = useStoredState<Milestone[]>('078-project-milestones', seedMilestones)
  const [team, setTeam] = useStoredState<TeamMember[]>('078-project-team', seedTeam)
  const [view, setView] = useState<View>('dashboard')
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [projectOpen, setProjectOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [projectForm, setProjectForm] = useState({ name: '', client: '', status: 'active' as ProjectStatus, deadline: todayISO(), budget: '' })
  const [projectError, setProjectError] = useState('')
  const [taskOpen, setTaskOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [taskForm, setTaskForm] = useState({ projectId: '', title: '', assigneeId: '', priority: 'medium' as Priority, status: 'todo' as TaskStatus, dueDate: todayISO() })
  const [taskError, setTaskError] = useState('')
  const [memberOpen, setMemberOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null)
  const [memberForm, setMemberForm] = useState({ name: '', role: '', email: '' })
  const [memberError, setMemberError] = useState('')
  const [msOpen, setMsOpen] = useState(false)
  const [editingMs, setEditingMs] = useState<Milestone | null>(null)
  const [msForm, setMsForm] = useState({ projectId: '', title: '', date: todayISO() })
  const [msError, setMsError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'project' | 'task' | 'member' | 'milestone'; id: string } | null>(null)
  const [toast, setToast] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 350)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const tr = (key: string) => t(lang, key)
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects])
  const memberById = useMemo(() => new Map(team.map((m) => [m.id, m])), [team])

  const projectProgress = (id: string) => {
    const list = tasks.filter((x) => x.projectId === id)
    if (list.length === 0) return 0
    return Math.round((list.filter((x) => x.status === 'done').length / list.length) * 100)
  }

  const activeProjects = projects.filter((p) => p.status === 'active').length
  const doneTasks = tasks.filter((x) => x.status === 'done').length
  const overdueTasks = tasks.filter((x) => x.status !== 'done' && x.dueDate < todayISO()).length
  const totalBudget = projects.reduce((s, p) => s + p.budget, 0)
  const upcoming = [...milestones]
    .filter((m) => !m.done && m.date >= todayISO())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4)

  const filteredProjects = projects.filter((p) => {
    const q = search.trim().toLowerCase()
    return (!q || p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q)) && (statusFilter === 'all' || p.status === statusFilter)
  })

  const filteredTasks = tasks.filter((x) => {
    const q = search.trim().toLowerCase()
    return (!q || x.title.toLowerCase().includes(q)) && (projectFilter === 'all' || x.projectId === projectFilter)
  })

  function nextStatus(status: TaskStatus): TaskStatus | null {
    const idx = taskFlow.indexOf(status)
    return idx >= 0 && idx < taskFlow.length - 1 ? taskFlow[idx + 1] : null
  }

  function saveProject() {
    const budget = Number(projectForm.budget)
    if (!projectForm.name.trim() || !projectForm.client.trim()) {
      setProjectError(tr('common.required'))
      return
    }
    if (projectForm.budget.trim() !== '' && (Number.isNaN(budget) || budget < 0)) {
      setProjectError(tr('common.mustBeZeroOrMore'))
      return
    }
    const project: Project = {
      id: editingProject?.id ?? uid(),
      name: projectForm.name.trim(),
      client: projectForm.client.trim(),
      status: projectForm.status,
      deadline: projectForm.deadline,
      budget: Number.isNaN(budget) ? 0 : budget,
    }
    setProjects((prev) => (editingProject ? prev.map((p) => (p.id === editingProject.id ? project : p)) : [project, ...prev]))
    setProjectOpen(false)
    setToast(tr('common.saved'))
  }

  function saveTask() {
    if (!taskForm.title.trim() || !taskForm.projectId || !taskForm.assigneeId) {
      setTaskError(tr('common.required'))
      return
    }
    const task: Task = {
      id: editingTask?.id ?? uid(),
      projectId: taskForm.projectId,
      title: taskForm.title.trim(),
      assigneeId: taskForm.assigneeId,
      priority: taskForm.priority,
      status: taskForm.status,
      dueDate: taskForm.dueDate,
    }
    setTasks((prev) => (editingTask ? prev.map((x) => (x.id === editingTask.id ? task : x)) : [task, ...prev]))
    setTaskOpen(false)
    setToast(tr('common.saved'))
  }

  function saveMember() {
    if (!memberForm.name.trim() || !memberForm.role.trim()) {
      setMemberError(tr('common.required'))
      return
    }
    const member: TeamMember = {
      id: editingMember?.id ?? uid(),
      name: memberForm.name.trim(),
      role: memberForm.role.trim(),
      email: memberForm.email.trim(),
    }
    setTeam((prev) => (editingMember ? prev.map((m) => (m.id === editingMember.id ? member : m)) : [member, ...prev]))
    setMemberOpen(false)
    setToast(tr('common.saved'))
  }

  function saveMilestone() {
    if (!msForm.title.trim() || !msForm.projectId) {
      setMsError(tr('common.required'))
      return
    }
    const ms: Milestone = {
      id: editingMs?.id ?? uid(),
      projectId: msForm.projectId,
      title: msForm.title.trim(),
      date: msForm.date,
      done: editingMs?.done ?? false,
    }
    setMilestones((prev) => (editingMs ? prev.map((m) => (m.id === editingMs.id ? ms : m)) : [ms, ...prev]))
    setMsOpen(false)
    setToast(tr('common.saved'))
  }

  function confirmDelete() {
    if (!deleteTarget) return
    if (deleteTarget.kind === 'project') {
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id))
      setTasks((prev) => prev.filter((x) => x.projectId !== deleteTarget.id))
      setMilestones((prev) => prev.filter((m) => m.projectId !== deleteTarget.id))
    }
    if (deleteTarget.kind === 'task') setTasks((prev) => prev.filter((x) => x.id !== deleteTarget.id))
    if (deleteTarget.kind === 'member') setTeam((prev) => prev.filter((m) => m.id !== deleteTarget.id))
    if (deleteTarget.kind === 'milestone') setMilestones((prev) => prev.filter((m) => m.id !== deleteTarget.id))
    setDeleteTarget(null)
    setToast(tr('common.deleted'))
  }

  const navItems: { id: View; icon: ReactNode }[] = [
    { id: 'dashboard', icon: <SquaresFour size={20} /> },
    { id: 'projects', icon: <Kanban size={20} /> },
    { id: 'tasks', icon: <Flag size={20} /> },
    { id: 'team', icon: <Users size={20} /> },
    { id: 'milestones', icon: <CalendarCheck size={20} /> },
  ]

  const taskCard = (x: Task) => (
    <article key={x.id} className="card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={taskTone[x.status]}>{tr(`tasks.${x.status}`)}</Badge>
        <Badge tone={priorityTone[x.priority]}>{tr(`tasks.${x.priority}`)}</Badge>
        {x.status !== 'done' && x.dueDate < todayISO() ? <Badge tone="red">{tr('tasks.overdue')}</Badge> : null}
      </div>
      <p className="text-base font-semibold mt-2">{x.title}</p>
      <p className="text-sm font-normal text-neutral-500 mt-1">{projectById.get(x.projectId)?.name ?? ''}</p>
      <p className="text-sm font-normal text-neutral-500">{tr('tasks.assignee')}: {memberById.get(x.assigneeId)?.name ?? '—'}</p>
      <p className="text-xs font-normal text-neutral-500 mt-1">{tr('tasks.dueDate')}: {formatDate(lang, x.dueDate)}</p>
      <div className="flex gap-2 mt-4">
        {nextStatus(x.status) && (
          <button type="button" className="btn-accent !py-1" onClick={() => { const n = nextStatus(x.status); if (n) setTasks((prev) => prev.map((y) => (y.id === x.id ? { ...y, status: n } : y))) }}>
            {tr('tasks.advance')}
          </button>
        )}
        <button type="button" className="btn-ghost !p-2" onClick={() => { setEditingTask(x); setTaskForm({ projectId: x.projectId, title: x.title, assigneeId: x.assigneeId, priority: x.priority, status: x.status, dueDate: x.dueDate }); setTaskError(''); setTaskOpen(true) }} aria-label={tr('common.edit')}><PencilSimple size={16} /></button>
        <button type="button" className="btn-ghost !p-2" onClick={() => setDeleteTarget({ kind: 'task', id: x.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
      </div>
    </article>
  )

  return (
    <div className="min-h-screen flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:rounded-lg">{tr('common.search')}</a>
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-[#181818] text-white p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-2 py-4">
          <span className="accent-bg rounded-xl p-2 inline-flex"><Kanban size={22} /></span>
          <div>
            <p className="text-lg font-semibold">{tr('app.name')}</p>
            <p className="text-xs font-normal text-neutral-400">{tr('app.tagline')}</p>
          </div>
        </div>
        <nav className="flex flex-col gap-2 mt-4" aria-label="Main">
          {navItems.map((item) => (
            <button key={item.id} type="button" className={`nav-item ${view === item.id ? 'nav-item-active' : ''}`} onClick={() => setView(item.id)} aria-current={view === item.id ? 'page' : undefined}>
              {item.icon}
              {tr(`nav.${item.id}`)}
              {item.id === 'tasks' && overdueTasks > 0 ? (
                <span className="ms-auto bg-red-500 text-white text-xs font-semibold rounded-full px-2 py-0.5">{overdueTasks}</span>
              ) : null}
            </button>
          ))}
        </nav>
        <p className="mt-auto text-xs font-normal text-neutral-400 px-2">{tr('app.demo')}</p>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#F5F5F5]/90 backdrop-blur border-b border-neutral-200 px-4 py-4">
          <div className="flex items-center gap-4 max-w-7xl mx-auto">
            <span className="md:hidden accent-bg text-white rounded-xl p-2 inline-flex"><Kanban size={20} /></span>
            <h1 className="text-2xl font-semibold hidden sm:block">{tr(`nav.${view}`)}</h1>
            <div className="flex-1" />
            <div className="relative hidden sm:block w-64">
              <MagnifyingGlass size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-neutral-400" />
              <input className="input !ps-8" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tr('app.searchPlaceholder')} aria-label={tr('common.search')} />
            </div>
            <button type="button" className="btn-ghost" onClick={() => setLang(lang === 'en' ? 'ar' : 'en')} aria-label={tr('app.language')}>
              <Translate size={18} />
              {lang === 'en' ? 'العربية' : 'English'}
            </button>
          </div>
          <nav className="md:hidden flex gap-2 overflow-x-auto mt-4 pb-1" aria-label="Main">
            {navItems.map((item) => (
              <button key={item.id} type="button" className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${view === item.id ? 'accent-bg text-white' : 'bg-white border border-neutral-200'}`} onClick={() => setView(item.id)}>
                {tr(`nav.${item.id}`)}
              </button>
            ))}
          </nav>
        </header>

        <main id="main" className="flex-1 px-4 py-8">
          <div className="max-w-7xl mx-auto">
            {!loaded ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true">
                {[0, 1, 2, 3].map((i) => <div key={i} className="card p-4 h-24 animate-pulse bg-neutral-100" />)}
              </div>
            ) : view === 'dashboard' ? (
              <div className="flex flex-col gap-4">
                <p className="text-base font-normal text-neutral-500">{tr('dashboard.subtitle')}</p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard label={tr('dashboard.activeProjects')} value={formatNumber(lang, activeProjects)} icon={<Kanban size={20} />} />
                  <StatCard label={tr('dashboard.completedTasks')} value={`${formatNumber(lang, doneTasks)} / ${formatNumber(lang, tasks.length)}`} icon={<Flag size={20} />} />
                  <StatCard label={tr('dashboard.overdue')} value={formatNumber(lang, overdueTasks)} icon={<CalendarCheck size={20} />} />
                  <StatCard label={tr('dashboard.totalBudget')} value={formatMoney(lang, totalBudget)} icon={<Users size={20} />} />
                </div>
                <div className="grid lg:grid-cols-2 gap-4">
                  <section className="card p-4" aria-label={tr('dashboard.projectProgress')}>
                    <h2 className="text-xl font-semibold mb-4">{tr('dashboard.projectProgress')}</h2>
                    <ul className="flex flex-col gap-4">
                      {projects.map((p) => (
                        <li key={p.id}>
                          <div className="flex justify-between text-sm font-medium mb-2">
                            <span>{p.name}</span>
                            <span>{formatNumber(lang, projectProgress(p.id))}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-neutral-100 overflow-hidden"><div className="h-full accent-bg rounded-full" style={{ width: `${projectProgress(p.id)}%` }} /></div>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section className="card p-4" aria-label={tr('dashboard.tasksByStatus')}>
                    <h2 className="text-xl font-semibold mb-4">{tr('dashboard.tasksByStatus')}</h2>
                    <ul className="flex flex-col gap-4">
                      {taskFlow.map((s) => {
                        const count = tasks.filter((x) => x.status === s).length
                        const pct = tasks.length ? Math.round((count / tasks.length) * 100) : 0
                        return (
                          <li key={s}>
                            <div className="flex justify-between text-sm font-medium mb-2"><span>{tr(`tasks.${s}`)}</span><span>{formatNumber(lang, count)}</span></div>
                            <div className="h-2 rounded-full bg-neutral-100 overflow-hidden"><div className="h-full accent-bg rounded-full" style={{ width: `${pct}%` }} /></div>
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                </div>
                <section className="card p-4" aria-label={tr('dashboard.upcomingMilestones')}>
                  <h2 className="text-xl font-semibold mb-4">{tr('dashboard.upcomingMilestones')}</h2>
                  {upcoming.length === 0 ? (
                    <EmptyState title={tr('milestones.emptyTitle')} body={tr('milestones.emptyBody')} />
                  ) : (
                    <ul className="flex flex-col divide-y divide-neutral-100">
                      {upcoming.map((m) => (
                        <li key={m.id} className="flex flex-wrap items-center gap-4 py-3">
                          <span className="text-sm font-medium flex-1">{m.title} · {projectById.get(m.projectId)?.name ?? ''}</span>
                          <span className="text-sm font-normal text-neutral-500">{formatDate(lang, m.date)}</span>
                          <button type="button" className="btn-ghost" onClick={() => setMilestones((prev) => prev.map((x) => (x.id === m.id ? { ...x, done: true } : x)))}>{tr('milestones.markDone')}</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            ) : view === 'projects' ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('projects.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setEditingProject(null); setProjectForm({ name: '', client: '', status: 'active', deadline: todayISO(), budget: '' }); setProjectError(''); setProjectOpen(true) }}><Plus size={18} />{tr('projects.addProject')}</button>
                </div>
                <div className="flex flex-wrap gap-4">
                  <select className="input !w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label={tr('projects.status')}>
                    <option value="all">{tr('common.all')}</option>
                    <option value="planning">{tr('projects.planning')}</option>
                    <option value="active">{tr('projects.active')}</option>
                    <option value="onHold">{tr('projects.onHold')}</option>
                    <option value="completed">{tr('projects.completed')}</option>
                  </select>
                  {(search || statusFilter !== 'all') && (
                    <button type="button" className="btn-ghost" onClick={() => { setSearch(''); setStatusFilter('all') }}>{tr('common.clearFilters')}</button>
                  )}
                </div>
                {filteredProjects.length === 0 ? (
                  <EmptyState title={search || statusFilter !== 'all' ? tr('common.noResults') : tr('projects.emptyTitle')} body={search || statusFilter !== 'all' ? tr('common.noResultsBody') : tr('projects.emptyBody')} actionLabel={tr('projects.addProject')} onAction={() => { setEditingProject(null); setProjectForm({ name: '', client: '', status: 'active', deadline: todayISO(), budget: '' }); setProjectError(''); setProjectOpen(true) }} />
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {filteredProjects.map((p) => (
                      <article key={p.id} className="card p-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <p className="text-lg font-semibold flex-1">{p.name}</p>
                          <Badge tone={projectTone[p.status]}>{tr(`projects.${p.status}`)}</Badge>
                        </div>
                        <p className="text-sm font-normal text-neutral-500 mt-1">{tr('projects.client')}: {p.client}</p>
                        <p className="text-sm font-normal text-neutral-500">{tr('projects.deadline')}: {formatDate(lang, p.deadline)} · {tr('projects.budget')}: {formatMoney(lang, p.budget)}</p>
                        <div className="mt-4">
                          <div className="flex justify-between text-sm font-medium mb-2"><span>{tr('projects.progress')}</span><span>{formatNumber(lang, projectProgress(p.id))}%</span></div>
                          <div className="h-2 rounded-full bg-neutral-100 overflow-hidden"><div className="h-full accent-bg rounded-full" style={{ width: `${projectProgress(p.id)}%` }} /></div>
                        </div>
                        <div className="flex gap-2 mt-4">
                          <button type="button" className="btn-ghost" onClick={() => { setProjectFilter(p.id); setView('tasks') }}>{tr('tasks.title')}</button>
                          <span className="flex-1" />
                          <button type="button" className="btn-ghost !p-2" onClick={() => { setEditingProject(p); setProjectForm({ name: p.name, client: p.client, status: p.status, deadline: p.deadline, budget: String(p.budget) }); setProjectError(''); setProjectOpen(true) }} aria-label={tr('common.edit')}><PencilSimple size={16} /></button>
                          <button type="button" className="btn-ghost !p-2" onClick={() => setDeleteTarget({ kind: 'project', id: p.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : view === 'tasks' ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('tasks.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setEditingTask(null); setTaskForm({ projectId: projects[0]?.id ?? '', title: '', assigneeId: team[0]?.id ?? '', priority: 'medium', status: 'todo', dueDate: todayISO() }); setTaskError(''); setTaskOpen(true) }}><Plus size={18} />{tr('tasks.addTask')}</button>
                </div>
                <div className="flex flex-wrap gap-4">
                  <select className="input !w-auto" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label={tr('tasks.project')}>
                    <option value="all">{tr('common.all')}</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  {(search || projectFilter !== 'all') && (
                    <button type="button" className="btn-ghost" onClick={() => { setSearch(''); setProjectFilter('all') }}>{tr('common.clearFilters')}</button>
                  )}
                </div>
                {filteredTasks.length === 0 ? (
                  <EmptyState title={search || projectFilter !== 'all' ? tr('common.noResults') : tr('tasks.emptyTitle')} body={search || projectFilter !== 'all' ? tr('common.noResultsBody') : tr('tasks.emptyBody')} actionLabel={tr('tasks.addTask')} onAction={() => { setEditingTask(null); setTaskForm({ projectId: projects[0]?.id ?? '', title: '', assigneeId: team[0]?.id ?? '', priority: 'medium', status: 'todo', dueDate: todayISO() }); setTaskError(''); setTaskOpen(true) }} />
                ) : (
                  <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
                    {taskFlow.map((s) => (
                      <section key={s} className="flex flex-col gap-4" aria-label={tr(`tasks.${s}`)}>
                        <h2 className="text-base font-semibold flex items-center gap-2">
                          {tr(`tasks.${s}`)}
                          <span className="bg-neutral-200 text-neutral-700 text-xs font-semibold rounded-full px-2 py-0.5">{formatNumber(lang, filteredTasks.filter((x) => x.status === s).length)}</span>
                        </h2>
                        {filteredTasks.filter((x) => x.status === s).map((x) => taskCard(x))}
                      </section>
                    ))}
                  </div>
                )}
              </div>
            ) : view === 'team' ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('team.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setEditingMember(null); setMemberForm({ name: '', role: '', email: '' }); setMemberError(''); setMemberOpen(true) }}><Plus size={18} />{tr('team.addMember')}</button>
                </div>
                {team.length === 0 ? (
                  <EmptyState title={tr('team.emptyTitle')} body={tr('team.emptyBody')} actionLabel={tr('team.addMember')} onAction={() => { setEditingMember(null); setMemberForm({ name: '', role: '', email: '' }); setMemberError(''); setMemberOpen(true) }} />
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {team.map((m) => (
                      <article key={m.id} className="card p-4">
                        <p className="text-base font-semibold">{m.name}</p>
                        <p className="text-sm font-normal text-neutral-500 mt-1">{m.role}</p>
                        <p className="text-sm font-normal text-neutral-500">{m.email}</p>
                        <p className="text-sm font-semibold mt-2">{formatNumber(lang, tasks.filter((x) => x.assigneeId === m.id && x.status !== 'done').length)} {tr('tasks.title')}</p>
                        <div className="flex gap-2 mt-4">
                          <button type="button" className="btn-ghost !p-2" onClick={() => { setEditingMember(m); setMemberForm({ name: m.name, role: m.role, email: m.email }); setMemberError(''); setMemberOpen(true) }} aria-label={tr('common.edit')}><PencilSimple size={16} /></button>
                          <button type="button" className="btn-ghost !p-2" onClick={() => setDeleteTarget({ kind: 'member', id: m.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-base font-normal text-neutral-500 flex-1">{tr('milestones.subtitle')}</p>
                  <button type="button" className="btn-accent" onClick={() => { setEditingMs(null); setMsForm({ projectId: projects[0]?.id ?? '', title: '', date: todayISO() }); setMsError(''); setMsOpen(true) }}><Plus size={18} />{tr('milestones.addMilestone')}</button>
                </div>
                {milestones.length === 0 ? (
                  <EmptyState title={tr('milestones.emptyTitle')} body={tr('milestones.emptyBody')} actionLabel={tr('milestones.addMilestone')} onAction={() => { setEditingMs(null); setMsForm({ projectId: projects[0]?.id ?? '', title: '', date: todayISO() }); setMsError(''); setMsOpen(true) }} />
                ) : (
                  <div className="flex flex-col gap-4">
                    {[...milestones].sort((a, b) => a.date.localeCompare(b.date)).map((m) => (
                      <article key={m.id} className="card p-4 flex flex-wrap items-center gap-4">
                        <span className="accent-soft-bg accent-text rounded-lg p-2 inline-flex"><CalendarCheck size={20} /></span>
                        <div className="flex-1 min-w-32">
                          <p className="text-base font-semibold">{m.title}</p>
                          <p className="text-sm font-normal text-neutral-500">{projectById.get(m.projectId)?.name ?? ''} · {formatDate(lang, m.date)}</p>
                        </div>
                        <Badge tone={m.done ? 'green' : 'amber'}>{m.done ? tr('milestones.done') : tr('tasks.todo')}</Badge>
                        <button type="button" className="btn-ghost" onClick={() => setMilestones((prev) => prev.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)))}>{m.done ? tr('milestones.markOpen') : tr('milestones.markDone')}</button>
                        <button type="button" className="btn-ghost !p-2" onClick={() => { setEditingMs(m); setMsForm({ projectId: m.projectId, title: m.title, date: m.date }); setMsError(''); setMsOpen(true) }} aria-label={tr('common.edit')}><PencilSimple size={16} /></button>
                        <button type="button" className="btn-ghost !p-2" onClick={() => setDeleteTarget({ kind: 'milestone', id: m.id })} aria-label={tr('common.delete')}><Trash size={16} /></button>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
        <footer className="px-4 py-4 text-center text-xs font-normal text-neutral-500">{tr('app.name')} · {tr('app.demo')}</footer>
      </div>

      {projectOpen && (
        <Modal title={editingProject ? tr('projects.editProject') : tr('projects.addProject')} onClose={() => setProjectOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveProject() }}>
            <Field label={tr('projects.name')} error={projectError}>
              <input className={`input ${projectError ? 'input-error' : ''}`} value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} />
            </Field>
            <Field label={tr('projects.client')}>
              <input className="input" value={projectForm.client} onChange={(e) => setProjectForm({ ...projectForm, client: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr('projects.status')}>
                <select className="input" value={projectForm.status} onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value as ProjectStatus })}>
                  <option value="planning">{tr('projects.planning')}</option>
                  <option value="active">{tr('projects.active')}</option>
                  <option value="onHold">{tr('projects.onHold')}</option>
                  <option value="completed">{tr('projects.completed')}</option>
                </select>
              </Field>
              <Field label={tr('projects.deadline')}>
                <input className="input" type="date" value={projectForm.deadline} onChange={(e) => setProjectForm({ ...projectForm, deadline: e.target.value })} />
              </Field>
            </div>
            <Field label={tr('projects.budget')}>
              <input className="input" type="number" min="0" step="1" value={projectForm.budget} onChange={(e) => setProjectForm({ ...projectForm, budget: e.target.value })} />
            </Field>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setProjectOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {taskOpen && (
        <Modal title={editingTask ? tr('tasks.editTask') : tr('tasks.addTask')} onClose={() => setTaskOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveTask() }}>
            <Field label={tr('tasks.addTask')} error={taskError}>
              <input className={`input ${taskError ? 'input-error' : ''}`} value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
            </Field>
            <Field label={tr('tasks.project')}>
              <select className="input" value={taskForm.projectId} onChange={(e) => setTaskForm({ ...taskForm, projectId: e.target.value })}>
                <option value="">{tr('common.all')}</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr('tasks.assignee')}>
                <select className="input" value={taskForm.assigneeId} onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })}>
                  <option value="">{tr('common.all')}</option>
                  {team.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </Field>
              <Field label={tr('tasks.priority')}>
                <select className="input" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as Priority })}>
                  <option value="low">{tr('tasks.low')}</option>
                  <option value="medium">{tr('tasks.medium')}</option>
                  <option value="high">{tr('tasks.high')}</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label={tr('tasks.status')}>
                <select className="input" value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })}>
                  {taskFlow.map((s) => <option key={s} value={s}>{tr(`tasks.${s}`)}</option>)}
                </select>
              </Field>
              <Field label={tr('tasks.dueDate')}>
                <input className="input" type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
              </Field>
            </div>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setTaskOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {memberOpen && (
        <Modal title={editingMember ? tr('team.editMember') : tr('team.addMember')} onClose={() => setMemberOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveMember() }}>
            <Field label={tr('team.name')} error={memberError}>
              <input className={`input ${memberError ? 'input-error' : ''}`} value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} />
            </Field>
            <Field label={tr('team.role')}>
              <input className="input" value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })} />
            </Field>
            <Field label={tr('team.email')}>
              <input className="input" type="email" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} />
            </Field>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setMemberOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {msOpen && (
        <Modal title={editingMs ? tr('milestones.editMilestone') : tr('milestones.addMilestone')} onClose={() => setMsOpen(false)}>
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); saveMilestone() }}>
            <Field label={tr('milestones.addMilestone')} error={msError}>
              <input className={`input ${msError ? 'input-error' : ''}`} value={msForm.title} onChange={(e) => setMsForm({ ...msForm, title: e.target.value })} />
            </Field>
            <Field label={tr('milestones.project')}>
              <select className="input" value={msForm.projectId} onChange={(e) => setMsForm({ ...msForm, projectId: e.target.value })}>
                <option value="">{tr('common.all')}</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label={tr('milestones.date')}>
              <input className="input" type="date" value={msForm.date} onChange={(e) => setMsForm({ ...msForm, date: e.target.value })} />
            </Field>
            <div className="flex gap-4 justify-end">
              <button type="button" className="btn-ghost" onClick={() => setMsOpen(false)}>{tr('common.cancel')}</button>
              <button type="submit" className="btn-accent">{tr('common.save')}</button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <Modal title={tr('common.confirmDelete')} onClose={() => setDeleteTarget(null)}>
          <p className="text-sm font-normal text-neutral-500 mb-4">{tr('common.confirmDeleteBody')}</p>
          <div className="flex gap-4 justify-end">
            <button type="button" className="btn-ghost" onClick={() => setDeleteTarget(null)}>{tr('common.cancel')}</button>
            <button type="button" className="btn-danger" onClick={confirmDelete}>{tr('common.yesDelete')}</button>
          </div>
        </Modal>
      )}

      {toast && (
        <div className="fixed bottom-4 start-1/2 -translate-x-1/2 z-50 bg-[#181818] text-white text-sm font-medium px-4 py-2 rounded-full" role="status">{toast}</div>
      )}
    </div>
  )
}
