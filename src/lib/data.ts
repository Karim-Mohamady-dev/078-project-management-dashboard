export type ProjectStatus = 'planning' | 'active' | 'onHold' | 'completed'

export interface Project {
  id: string
  name: string
  client: string
  status: ProjectStatus
  deadline: string
  budget: number
}

export type TaskStatus = 'todo' | 'inProgress' | 'review' | 'done'
export type Priority = 'low' | 'medium' | 'high'

export interface Task {
  id: string
  projectId: string
  title: string
  assigneeId: string
  priority: Priority
  status: TaskStatus
  dueDate: string
}

export interface Milestone {
  id: string
  projectId: string
  title: string
  date: string
  done: boolean
}

export interface TeamMember {
  id: string
  name: string
  role: string
  email: string
}

export const taskFlow: TaskStatus[] = ['todo', 'inProgress', 'review', 'done']

export const seedTeam: TeamMember[] = [
  { id: 'm1', name: 'Omar Hassan', role: 'Project manager', email: 'omar.hassan@projectwise.co' },
  { id: 'm2', name: 'Sara Adel', role: 'UI designer', email: 'sara.adel@projectwise.co' },
  { id: 'm3', name: 'Karim Nabil', role: 'Backend developer', email: 'karim.nabil@projectwise.co' },
  { id: 'm4', name: 'Laila Mostafa', role: 'Frontend developer', email: 'laila.mostafa@projectwise.co' },
  { id: 'm5', name: 'Ahmed Samir', role: 'QA engineer', email: 'ahmed.samir@projectwise.co' },
]

export const seedProjects: Project[] = [
  { id: 'p1', name: 'Storefront rebuild', client: 'Nile Retail Group', status: 'active', deadline: '2026-12-15', budget: 42000 },
  { id: 'p2', name: 'Mobile app launch', client: 'Delta Foods', status: 'active', deadline: '2027-01-20', budget: 68000 },
  { id: 'p3', name: 'Internal CRM', client: 'Orbit Logistics', status: 'planning', deadline: '2027-03-01', budget: 35000 },
  { id: 'p4', name: 'Brand website', client: 'Cairo Studio', status: 'completed', deadline: '2026-10-30', budget: 18000 },
]

export const seedTasks: Task[] = [
  { id: 't1', projectId: 'p1', title: 'Design homepage layout', assigneeId: 'm2', priority: 'high', status: 'done', dueDate: '2026-11-10' },
  { id: 't2', projectId: 'p1', title: 'Build product catalogue', assigneeId: 'm4', priority: 'high', status: 'inProgress', dueDate: '2026-11-28' },
  { id: 't3', projectId: 'p1', title: 'Checkout payment flow', assigneeId: 'm3', priority: 'medium', status: 'review', dueDate: '2026-12-02' },
  { id: 't4', projectId: 'p2', title: 'Set up push notifications', assigneeId: 'm3', priority: 'medium', status: 'todo', dueDate: '2026-12-10' },
  { id: 't5', projectId: 'p2', title: 'Onboarding screens', assigneeId: 'm2', priority: 'high', status: 'inProgress', dueDate: '2026-11-30' },
  { id: 't6', projectId: 'p2', title: 'App store listing', assigneeId: 'm1', priority: 'low', status: 'todo', dueDate: '2027-01-10' },
  { id: 't7', projectId: 'p3', title: 'Requirements workshop', assigneeId: 'm1', priority: 'high', status: 'todo', dueDate: '2026-12-05' },
  { id: 't8', projectId: 'p4', title: 'Final QA pass', assigneeId: 'm5', priority: 'medium', status: 'done', dueDate: '2026-10-25' },
]

export const seedMilestones: Milestone[] = [
  { id: 'ms1', projectId: 'p1', title: 'Design approved', date: '2026-11-12', done: true },
  { id: 'ms2', projectId: 'p1', title: 'Beta launch', date: '2026-12-01', done: false },
  { id: 'ms3', projectId: 'p2', title: 'First test build', date: '2026-12-18', done: false },
  { id: 'ms4', projectId: 'p2', title: 'App store submission', date: '2027-01-15', done: false },
  { id: 'ms5', projectId: 'p3', title: 'Scope sign off', date: '2026-12-20', done: false },
]

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}
