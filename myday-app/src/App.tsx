import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './App.css'

interface CalendarEvent {
  id: string
  summary: string
  start: string | null
  end: string | null
}

interface Task {
  id: string
  title: string
  completed: boolean
  createdAt: string
  taskDate: string
  carryForwardDecision?: 'accepted' | 'rejected' | null
  keepForLaterUntil?: string | null
}

type CalendarStatus = 'loading' | 'connected' | 'not_connected' | 'error'
type Screen = 'today' | 'assistant' | 'progress' | 'connections' | 'settings'

type DailyPlanItem =
  | { id: string; kind: 'appointment'; title: string; start: string | null; end: string | null; source: 'Google Calendar'; completed: false }
  | { id: string; kind: 'task'; title: string; start: null; end: null; source: 'MyDay AI'; completed: boolean }

const starterTaskTitles = ['Review today’s tasks', 'Spend time learning', 'Make time for a walk']

function getLocalDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function getNextLocalDateKey(date = new Date()) {
  return getLocalDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1))
}

function createTaskId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `task-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function loadTasks(): Task[] {
  const today = getLocalDateKey()
  try {
    const savedTasks = localStorage.getItem('myday-tasks')
    if (savedTasks) {
      const parsedTasks: unknown = JSON.parse(savedTasks)
      if (Array.isArray(parsedTasks)) {
        return parsedTasks.map((task: any) => ({
          ...task,
          taskDate: task.taskDate || today,
          carryForwardDecision: task.carryForwardDecision ?? null,
          keepForLaterUntil: task.keepForLaterUntil ?? (task.carryForwardDecision === 'rejected' ? today : null),
        }))
      }
    }
    const savedCompletedTasks = localStorage.getItem('myday-completed-tasks')
    const completedTitles: string[] = savedCompletedTasks ? JSON.parse(savedCompletedTasks) : []
    return starterTaskTitles.map((title, index) => ({
      id: `starter-${index + 1}`, title, completed: completedTitles.includes(title),
      createdAt: new Date().toISOString(), taskDate: today, carryForwardDecision: null,
    }))
  } catch {
    return starterTaskTitles.map((title, index) => ({
      id: `starter-${index + 1}`, title, completed: false,
      createdAt: new Date().toISOString(), taskDate: today, carryForwardDecision: null,
    }))
  }
}

function getEventDateKey(value: string | null) {
  if (!value) return ''
  // Google Calendar all-day dates are date-only strings. Do not parse them as UTC.
  return value.includes('T') ? getLocalDateKey(new Date(value)) : value
}

function formatEventTime(event: CalendarEvent) {
  if (!event.start) return 'Time unavailable'
  if (!event.start.includes('T')) return 'All day'
  const start = new Date(event.start).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  if (!event.end) return start
  const end = new Date(event.end).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  return `${start} – ${end}`
}

function App() {
  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const today = getLocalDateKey()
  const [screen, setScreen] = useState<Screen>('today')
  const [tasks, setTasks] = useState<Task[]>(loadTasks)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [rescheduleTaskId, setRescheduleTaskId] = useState<string | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState(getNextLocalDateKey())
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([])
  const [calendarStatus, setCalendarStatus] = useState<CalendarStatus>('loading')
  const [calendarError, setCalendarError] = useState('')

  useEffect(() => {
    let cancelled = false
    const loadCalendarEvents = async () => {
      try {
        const response = await fetch(`http://localhost:8001/calendar/events?timezone=${encodeURIComponent(deviceTimezone)}`)
        if (cancelled) return
        if (response.status === 401) {
          setCalendarStatus('not_connected')
          setCalendarEvents([])
          return
        }
        if (!response.ok) throw new Error('Unable to retrieve calendar events.')
        const data = await response.json()
        if (cancelled) return
        setCalendarEvents(data.events || [])
        setCalendarStatus('connected')
        setCalendarError('')
      } catch (error) {
        if (cancelled) return
        console.error('Calendar connection error:', error)
        setCalendarStatus('error')
        setCalendarError('Unable to reach Google Calendar. Please check your connection.')
      }
    }
    loadCalendarEvents()
    return () => { cancelled = true }
  }, [deviceTimezone])

  useEffect(() => {
    localStorage.setItem('myday-tasks', JSON.stringify(tasks))
  }, [tasks])

  const addTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const title = newTaskTitle.trim()
    if (!title) return
    setTasks(previous => [{
      id: createTaskId(), title, completed: false, createdAt: new Date().toISOString(),
      taskDate: today, carryForwardDecision: null, keepForLaterUntil: null,
    }, ...previous])
    setNewTaskTitle('')
  }

  const toggleTask = (taskId: string) => setTasks(previous => previous.map(task =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  ))

  const markTaskDone = (taskId: string) => setTasks(previous => previous.map(task =>
    task.id === taskId ? { ...task, completed: true } : task
  ))

  const acceptCarryForward = (taskId: string) => setTasks(previous => previous.map(task =>
    task.id === taskId ? { ...task, taskDate: today, carryForwardDecision: 'accepted', keepForLaterUntil: null } : task
  ))

  const saveReschedule = (taskId: string) => {
    if (!rescheduleDate || rescheduleDate <= today) return
    setTasks(previous => previous.map(task => task.id === taskId
      ? { ...task, taskDate: rescheduleDate, carryForwardDecision: null, keepForLaterUntil: null }
      : task
    ))
    setRescheduleTaskId(null)
    setRescheduleDate(getNextLocalDateKey())
  }

  const keepForLater = (taskId: string) => {
    const remindAgainOn = getNextLocalDateKey()
    setTasks(previous => previous.map(task => task.id === taskId
      ? { ...task, carryForwardDecision: 'rejected', keepForLaterUntil: remindAgainOn }
      : task
    ))
  }

  const connectGoogleCalendar = () => { window.location.href = 'http://localhost:8001/auth/google/login' }
  const now = new Date()
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'
  const formattedDate = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const todaysTasks = tasks.filter(task => task.taskDate === today)
  const pendingTasks = todaysTasks.filter(task => !task.completed).length
  const reviewTasks = tasks.filter(task => task.taskDate < today && !task.completed &&
    (!task.keepForLaterUntil || task.keepForLaterUntil <= today))
  const deferredTasks = tasks.filter(task => !task.completed && Boolean(task.keepForLaterUntil) && task.keepForLaterUntil! > today)
  const todaysEvents = calendarEvents.filter(event => getEventDateKey(event.start) === today)

  const dailyPlan = useMemo<DailyPlanItem[]>(() => {
    const appointments: DailyPlanItem[] = todaysEvents.map(event => ({
      id: `calendar:${event.id}`, kind: 'appointment', title: event.summary,
      start: event.start, end: event.end, source: 'Google Calendar', completed: false,
    }))
    const taskItems: DailyPlanItem[] = todaysTasks.map(task => ({
      id: `task:${task.id}`, kind: 'task', title: task.title,
      start: null, end: null, source: 'MyDay AI', completed: task.completed,
    }))
    return [...appointments, ...taskItems].sort((a, b) => {
      if (!a.start && !b.start) return 0
      if (!a.start) return 1
      if (!b.start) return -1
      return new Date(a.start).getTime() - new Date(b.start).getTime()
    })
  }, [todaysEvents, todaysTasks])

  const formatTaskDate = (dateKey: string) => {
    const [year, month, day] = dateKey.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  const navigation: { id: Screen; label: string; symbol: string }[] = [
    { id: 'today', label: 'Today', symbol: '⌂' },
    { id: 'assistant', label: 'Assistant', symbol: '✦' },
    { id: 'progress', label: 'Progress', symbol: '↗' },
    { id: 'connections', label: 'Connections', symbol: '⌘' },
    { id: 'settings', label: 'Settings', symbol: '⚙' },
  ]

  return (
    <div className="app">
      <header className="header">
        <button className="brand-button" onClick={() => setScreen('today')}><strong>MyDay AI</strong><span>Your day, thoughtfully organised.</span></button>
        <span className="header-date">{formattedDate}</span>
      </header>

      <main className="dashboard">
        {screen === 'today' && <>
          <section className="greeting">
            <p className="eyebrow">{formattedDate}</p>
            <h2>{greeting}!</h2>
            <p>Here's your day at a glance.</p>
          </section>

          <section className="card briefing">
            <div className="section-heading"><h3>Your day at a glance</h3><span className="tag">TODAY</span></div>
            <div className="briefing-stats">
              <div><strong>{todaysEvents.length}</strong><span>Appointments</span></div>
              <div><strong>{pendingTasks}</strong><span>Tasks to do</span></div>
              <div><strong>—</strong><span>Wellness goals</span></div>
            </div>
            <p className="briefing-note">Your appointments and tasks, brought together in one plan.</p>
          </section>

          <section className="card daily-plan-card">
            <div className="section-heading"><h3>Your day</h3><span className="muted">{dailyPlan.length} items</span></div>
            {calendarStatus === 'loading' && <p className="muted">Loading your appointments...</p>}
            {calendarStatus === 'error' && <p className="connection-message">{calendarError}</p>}
            {calendarStatus === 'not_connected' && <div className="inline-connect"><p>Connect Google Calendar to include your appointments in today's plan.</p><button onClick={connectGoogleCalendar}>Connect calendar</button></div>}
            {dailyPlan.length === 0 && calendarStatus !== 'loading' && <p className="empty-tasks">Nothing planned yet. Add a task or connect your calendar.</p>}
            {dailyPlan.map(item => <div className={`plan-item ${item.kind}`} key={item.id}>
              <div className="plan-time">{item.kind === 'appointment' ? formatEventTime({ id: item.id, summary: item.title, start: item.start, end: item.end }) : 'Any time'}</div>
              <div className="plan-item-main">
                {item.kind === 'task' ? <label className="plan-task-label">
                  <input type="checkbox" checked={item.completed} onChange={() => toggleTask(item.id.replace('task:', ''))} />
                  <span className={item.completed ? 'completed' : ''}>{item.title}</span>
                </label> : <strong>{item.title}</strong>}
                <span className="plan-source">{item.kind === 'appointment' ? 'Appointment · ' : 'Task · '}{item.source}</span>
              </div>
              <span className={`plan-kind ${item.kind}`}>{item.kind === 'appointment' ? 'Appointment' : 'Task'}</span>
            </div>)}
          </section>

          <section className="card">
            <div className="section-heading"><h3>Add a task</h3></div>
            <form className="task-form" onSubmit={addTask}>
              <input className="task-input" type="text" value={newTaskTitle} onChange={event => setNewTaskTitle(event.target.value)} placeholder="What would you like to get done?" aria-label="New task" maxLength={120} />
              <button className="add-task-button" type="submit" disabled={!newTaskTitle.trim()}>Add task</button>
            </form>
          </section>

          {reviewTasks.length > 0 && <section className="card carry-forward-card">
            <div className="section-heading"><h3>Needs your attention</h3><span className="tag">{reviewTasks.length} TO REVIEW</span></div>
            <p className="muted">These tasks are from earlier days. Decide what you'd like to do with them.</p>
            {reviewTasks.map(task => <div className="carry-forward-item" key={task.id}>
              <div className="carry-forward-details"><strong>{task.title}</strong><span>From {formatTaskDate(task.taskDate)}</span></div>
              <div className="carry-forward-actions">
                <button className="carry-forward-done" onClick={() => markTaskDone(task.id)}>Done</button>
                <button className="carry-forward-accept" onClick={() => acceptCarryForward(task.id)}>Proceed</button>
                <button className="carry-forward-reschedule" onClick={() => { setRescheduleTaskId(rescheduleTaskId === task.id ? null : task.id); setRescheduleDate(getNextLocalDateKey()) }} aria-expanded={rescheduleTaskId === task.id}>Reschedule</button>
                <button className="carry-forward-reject" onClick={() => keepForLater(task.id)}>Do it later</button>
              </div>
              {rescheduleTaskId === task.id && <div className="reschedule-editor">
                <label>Choose a new date<input type="date" min={getNextLocalDateKey()} value={rescheduleDate} onChange={event => setRescheduleDate(event.target.value)} /></label>
                <div className="reschedule-editor-actions">
                  <button className="reschedule-save" onClick={() => saveReschedule(task.id)} disabled={!rescheduleDate || rescheduleDate <= today}>Save date</button>
                  <button className="reschedule-cancel" onClick={() => setRescheduleTaskId(null)}>Cancel</button>
                </div>
                <small>This changes the date in MyDay AI only. Google Calendar events are not changed.</small>
              </div>}
            </div>)}
          </section>}

          {deferredTasks.length > 0 && <section className="card keep-later-card">
            <div className="section-heading"><h3>Do it later</h3><span className="muted">{deferredTasks.length} saved</span></div>
            <p className="muted">These tasks will return for review on the next day.</p>
            {deferredTasks.map(task => <div className="keep-later-item" key={task.id}><span>{task.title}</span><small>Back on {formatTaskDate(task.keepForLaterUntil!)}</small></div>)}
          </section>}
        </>}

        {screen === 'assistant' && <section className="page-intro"><p className="eyebrow">YOUR PERSONAL COMPANION</p><h2>Assistant</h2><p>Ask MyDay AI about your appointments, tasks or wellness goals.</p><div className="card"><h3>What would you like help with?</h3><div className="suggestion-list">{['What does my day look like?','Help me prioritise my tasks','When am I free today?','Help me make time for wellness'].map(prompt => <button key={prompt} onClick={() => setScreen('today')}>{prompt} <span>→</span></button>)}</div><p className="muted">Conversational AI actions will be connected to your daily plan in a later phase.</p></div></section>}

        {screen === 'progress' && <section className="page-intro"><p className="eyebrow">SMALL STEPS, MEANINGFUL PROGRESS</p><h2>My Progress</h2><p>A gentle view of your routines and wellbeing.</p><div className="card"><h3>Wellness check-in</h3><p className="muted">These are planning prompts, not connected health measurements.</p><div className="wellness-grid"><div><span>💧</span><strong>Water</strong><small>Make time to hydrate</small></div><div><span>🚶</span><strong>Movement</strong><small>Find time to move</small></div><div><span>🥗</span><strong>Nutrition</strong><small>Plan your next meal</small></div></div></div><div className="card"><h3>Productivity</h3><div className="progress-summary"><strong>{todaysTasks.filter(task => task.completed).length} / {todaysTasks.length}</strong><span>Tasks completed today</span></div></div></section>}

        {screen === 'connections' && <section className="page-intro"><p className="eyebrow">BRING YOUR EVERYDAY APPS TOGETHER</p><h2>Connections</h2><p>Choose which services MyDay AI can use to organise your day.</p>
          <div className="connection-card"><div><strong>Google Calendar</strong><p>Appointments and events</p></div><span className={`status ${calendarStatus}`}>{calendarStatus === 'connected' ? 'Connected' : calendarStatus === 'loading' ? 'Checking' : calendarStatus === 'error' ? 'Connection issue' : 'Not connected'}</span>{calendarStatus !== 'connected' && <button onClick={connectGoogleCalendar}>Connect</button>}</div>
          {['Health Connect','Weather','Google Maps','BigBasket'].map((name,index)=><div className="connection-card" key={name}><div><strong>{name}</strong><p>{['Activity and wellness information','Local weather and forecasts','Travel time and commute planning','Grocery suggestions based on meal plans'][index]}</p></div><span className="status planned">Planned</span></div>)}
          <p className="muted">You choose what to connect. Other services are labelled planned until their integrations are built and tested.</p>
        </section>}

        {screen === 'settings' && <section className="page-intro"><p className="eyebrow">MAKE MYDAY AI WORK THE WAY YOU WANT</p><h2>Settings</h2><p>Your preferences and daily routine.</p>
          {[['My profile','Manage your profile information'],['Daily routine','Set your usual start, work and rest times'],['Planning preferences','Choose how your day is organised'],['Wellness goals','Manage personal goals and routines'],['Reminders','Choose what you want to be reminded about'],['Privacy and permissions','Review your data and connected-app access']].map(([title,description])=><div className="settings-row" key={title}><div><strong>{title}</strong><p>{description}</p></div><span>›</span></div>)}
          <p className="muted">These settings are design placeholders. Preference editing will be implemented in a later phase.</p>
        </section>}
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        {navigation.map(item => <button key={item.id} className={screen === item.id ? 'active' : ''} onClick={() => setScreen(item.id)}><span className="nav-symbol">{item.symbol}</span><span>{item.label}</span></button>)}
      </nav>
    </div>
  )
}

export default App
