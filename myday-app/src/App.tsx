import { useEffect, useState, type FormEvent } from 'react'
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
  completedAt?: string | null
}

type CalendarStatus = 'loading' | 'connected' | 'not_connected' | 'error'
type Screen = 'today' | 'assistant' | 'progress' | 'connections' | 'settings'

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
          completedAt: task.completedAt ?? null,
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
  const [laterTaskId, setLaterTaskId] = useState<string | null>(null)
  const [laterDate, setLaterDate] = useState(getNextLocalDateKey())
  const [undoTask, setUndoTask] = useState<Task | null>(null)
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
      taskDate: today, carryForwardDecision: null, keepForLaterUntil: null, completedAt: null,
    }, ...previous])
    setNewTaskTitle('')
  }

  const markTaskDone = (taskId: string) => {
    const task = tasks.find(item => item.id === taskId)
    if (!task) return
    setUndoTask(task)
    setTasks(previous => previous.map(item => item.id === taskId
      ? { ...item, completed: true, completedAt: new Date().toISOString() }
      : item
    ))
    window.setTimeout(() => setUndoTask(current => current?.id === taskId ? null : current), 5000)
  }

  const undoTaskDone = () => {
    if (!undoTask) return
    setTasks(previous => previous.map(item => item.id === undoTask.id ? undoTask : item))
    setUndoTask(null)
  }

  const saveDoItLater = (taskId: string, date: string) => {
    if (!date || date <= today) return
    setTasks(previous => previous.map(task => task.id === taskId
      ? { ...task, keepForLaterUntil: date }
      : task
    ))
    setLaterTaskId(null)
    setLaterDate(getNextLocalDateKey())
  }

  const connectGoogleCalendar = () => { window.location.href = 'http://localhost:8001/auth/google/login' }
  const now = new Date()
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening'
  const formattedDate = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const todaysTasks = tasks.filter(task => task.taskDate === today)
  const actionRequiredTasks = tasks.filter(task => !task.completed && task.taskDate <= today &&
    (!task.keepForLaterUntil || task.keepForLaterUntil <= today))
  const completedTasks = tasks.filter(task => task.completed).sort((a, b) =>
    (b.completedAt || '').localeCompare(a.completedAt || '')
  )
  const pendingTasks = actionRequiredTasks.length
  const todaysEvents = calendarEvents.filter(event => getEventDateKey(event.start) === today)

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
            <div className="plan-group">
              <div className="plan-group-heading"><h3>Scheduled</h3><span className="muted">{todaysEvents.length}</span></div>
              {calendarStatus === 'loading' && <p className="muted">Loading your appointments...</p>}
              {calendarStatus === 'error' && <p className="connection-message">{calendarError}</p>}
              {calendarStatus === 'not_connected' && <div className="inline-connect"><p>Connect Google Calendar to include your appointments here.</p><button onClick={connectGoogleCalendar}>Connect calendar</button></div>}
              {calendarStatus !== 'loading' && calendarStatus !== 'error' && calendarStatus !== 'not_connected' && todaysEvents.length === 0 && <p className="empty-tasks">No appointments scheduled for today.</p>}
              {todaysEvents.map(event => <div className="scheduled-item" key={event.id}>
                <span className="scheduled-time">{formatEventTime(event)}</span>
                <strong>{event.summary}</strong>
              </div>)}
            </div>

            <div className="plan-group unscheduled-group">
              <div className="plan-group-heading"><h3>Action Required</h3><span className="muted">{actionRequiredTasks.length}</span></div>
              {actionRequiredTasks.length === 0 && <p className="empty-tasks">No tasks requiring action.</p>}
              {actionRequiredTasks.map(task => <div className="action-task-item" key={task.id}>
                <div className="action-task-main">
                  <div className="action-task-copy">
                    <strong>{task.title}</strong>
                    {task.taskDate < today && <small>Carried forward from {formatTaskDate(task.taskDate)}</small>}
                  </div>
                  <div className="action-task-buttons">
                    <button className="task-done-button" onClick={() => markTaskDone(task.id)}>Done</button>
                    <button className="task-later-button" onClick={() => { setLaterTaskId(laterTaskId === task.id ? null : task.id); setLaterDate(getNextLocalDateKey()) }} aria-expanded={laterTaskId === task.id}>Do It Later</button>
                  </div>
                </div>
                {laterTaskId === task.id && <div className="later-picker">
                  <p>When would you like this task to come back?</p>
                  <button className="later-tomorrow-button" onClick={() => saveDoItLater(task.id, getNextLocalDateKey())}>Tomorrow</button>
                  <label>Choose a date<input type="date" min={getNextLocalDateKey()} value={laterDate} onChange={event => setLaterDate(event.target.value)} /></label>
                  <button className="later-save-button" onClick={() => saveDoItLater(task.id, laterDate)} disabled={!laterDate || laterDate <= today}>Save date</button>
                </div>}
              </div>)}
            </div>
          </section>

          <section className="card">
            <div className="section-heading"><h3>Add a task</h3></div>
            <form className="task-form" onSubmit={addTask}>
              <input className="task-input" type="text" value={newTaskTitle} onChange={event => setNewTaskTitle(event.target.value)} placeholder="What would you like to get done?" aria-label="New task" maxLength={120} />
              <button className="add-task-button" type="submit" disabled={!newTaskTitle.trim()}>Add task</button>
            </form>
          </section>

          {undoTask && <div className="undo-toast" role="status"><span>“{undoTask.title}” marked done.</span><button onClick={undoTaskDone}>Undo</button></div>}
        </>}

        {screen === 'assistant' && <section className="page-intro"><p className="eyebrow">YOUR PERSONAL COMPANION</p><h2>Assistant</h2><p>Ask MyDay AI about your appointments, tasks or wellness goals.</p><div className="card"><h3>What would you like help with?</h3><div className="suggestion-list">{['What does my day look like?','Help me prioritise my tasks','When am I free today?','Help me make time for wellness'].map(prompt => <button key={prompt} onClick={() => setScreen('today')}>{prompt} <span>→</span></button>)}</div><p className="muted">Conversational AI actions will be connected to your daily plan in a later phase.</p></div></section>}

        {screen === 'progress' && <section className="page-intro"><p className="eyebrow">SMALL STEPS, MEANINGFUL PROGRESS</p><h2>My Progress</h2><p>A gentle view of your routines and wellbeing.</p><div className="card"><h3>Wellness check-in</h3><p className="muted">These are planning prompts, not connected health measurements.</p><div className="wellness-grid"><div><span>💧</span><strong>Water</strong><small>Make time to hydrate</small></div><div><span>🚶</span><strong>Movement</strong><small>Find time to move</small></div><div><span>🥗</span><strong>Nutrition</strong><small>Plan your next meal</small></div></div></div><div className="card"><h3>Productivity</h3><div className="progress-summary"><strong>{completedTasks.filter(task => task.completedAt && getLocalDateKey(new Date(task.completedAt)) === today).length}</strong><span>Tasks completed today</span></div></div>
          <div className="card"><h3>Completed tasks</h3>{completedTasks.length === 0 ? <p className="muted">Completed tasks will appear here.</p> : completedTasks.map(task => <div className="completed-history-item" key={task.id}><strong>{task.title}</strong><small>Completed {task.completedAt ? new Date(task.completedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'previously'}</small></div>)}</div></section>}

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
