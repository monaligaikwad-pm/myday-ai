import { useState, useEffect, type FormEvent } from 'react'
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

type CalendarStatus =
  | 'loading'
  | 'connected'
  | 'not_connected'
  | 'error'

const starterTaskTitles = [
  'Review today’s tasks',
  'Spend time learning',
  'Make time for a walk',
]

function getLocalDateKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function getNextLocalDateKey(date = new Date()) {
  const nextDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + 1
  )
  return getLocalDateKey(nextDate)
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
        // Add taskDate to tasks created by the earlier task-management version.
        return parsedTasks.map((task: any) => ({
          ...task,
          taskDate: task.taskDate || today,
          carryForwardDecision: task.carryForwardDecision ?? null,
          // Older "Not today" decisions have no reminder date, so bring
          // those tasks back into review rather than leaving them hidden.
          keepForLaterUntil:
            task.keepForLaterUntil ??
            (task.carryForwardDecision === 'rejected' ? today : null),
        }))
      }
    }

    // Migrate completion states from the original checklist implementation.
    const savedCompletedTasks = localStorage.getItem('myday-completed-tasks')
    const completedTitles: string[] = savedCompletedTasks
      ? JSON.parse(savedCompletedTasks)
      : []

    return starterTaskTitles.map((title, index) => ({
      id: `starter-${index + 1}`,
      title,
      completed: completedTitles.includes(title),
      createdAt: new Date().toISOString(),
      taskDate: today,
      carryForwardDecision: null,
    }))
  } catch {
    return starterTaskTitles.map((title, index) => ({
      id: `starter-${index + 1}`,
      title,
      completed: false,
      createdAt: new Date().toISOString(),
      taskDate: today,
      carryForwardDecision: null,
    }))
  }
}

function App() {
  const deviceTimezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone
  const today = getLocalDateKey()

  const [tasks, setTasks] = useState<Task[]>(loadTasks)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [rescheduleTaskId, setRescheduleTaskId] = useState<string | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState(getNextLocalDateKey())

  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([])
  const [totalEvents, setTotalEvents] = useState(0)
  const [calendarStatus, setCalendarStatus] =
    useState<CalendarStatus>('loading')
  const [calendarError, setCalendarError] = useState('')

  useEffect(() => {
    let cancelled = false

    const loadCalendarEvents = async () => {
      try {
        const response = await fetch(
          `http://localhost:8001/calendar/events?timezone=${encodeURIComponent(deviceTimezone)}`
        )

        if (cancelled) return

        if (response.status === 401) {
          setCalendarStatus('not_connected')
          setCalendarEvents([])
          setTotalEvents(0)
          return
        }

        if (!response.ok) {
          throw new Error('Unable to retrieve calendar events.')
        }

        const data = await response.json()

        if (cancelled) return

        setCalendarEvents(data.events || [])
        setTotalEvents(data.total_events || 0)
        setCalendarStatus('connected')
        setCalendarError('')
      } catch (error) {
        if (cancelled) return

        console.error('Calendar connection error:', error)
        setCalendarStatus('error')
        setCalendarError(
          'Unable to reach Google Calendar. Please check your connection.'
        )
      }
    }

    loadCalendarEvents()

    return () => {
      cancelled = true
    }
  }, [deviceTimezone])

  useEffect(() => {
    localStorage.setItem('myday-tasks', JSON.stringify(tasks))
  }, [tasks])

  const addTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const title = newTaskTitle.trim()
    if (!title) return

    const newTask: Task = {
      id: createTaskId(),
      title,
      completed: false,
      createdAt: new Date().toISOString(),
      taskDate: today,
      carryForwardDecision: null,
      keepForLaterUntil: null,
    }

    setTasks((previous) => [newTask, ...previous])
    setNewTaskTitle('')
  }

  const toggleTask = (taskId: string) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === taskId
          ? { ...task, completed: !task.completed }
          : task
      )
    )
  }

  const markTaskDone = (taskId: string) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === taskId ? { ...task, completed: true } : task
      )
    )
  }

  const acceptCarryForward = (taskId: string) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === taskId
          ? { ...task, taskDate: today, carryForwardDecision: 'accepted' }
          : task
      )
    )
  }

  const saveReschedule = (taskId: string) => {
    if (!rescheduleDate || rescheduleDate <= today) return

    setTasks((previous) =>
      previous.map((task) =>
        task.id === taskId
          ? {
              ...task,
              taskDate: rescheduleDate,
              carryForwardDecision: null,
              keepForLaterUntil: null,
            }
          : task
      )
    )
    setRescheduleTaskId(null)
    setRescheduleDate(getNextLocalDateKey())
  }

  const keepForLater = (taskId: string) => {
    const remindAgainOn = getNextLocalDateKey()

    setTasks((previous) =>
      previous.map((task) =>
        task.id === taskId
          ? {
              ...task,
              carryForwardDecision: 'rejected',
              keepForLaterUntil: remindAgainOn,
            }
          : task
      )
    )
  }

  const connectGoogleCalendar = () => {
    window.location.href = 'http://localhost:8001/auth/google/login'
  }

  const now = new Date()

  const formattedDate = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).toUpperCase()

  const hour = now.getHours()
  const greeting =
    hour < 12
      ? 'Good morning'
      : hour < 17
        ? 'Good afternoon'
        : 'Good evening'

  const getDateKey = (date: Date) => getLocalDateKey(date)

  const getEventDateLabel = (dateString: string) => {
    const eventDate = new Date(dateString)
    const currentDate = new Date()
    const tomorrow = new Date()
    tomorrow.setDate(currentDate.getDate() + 1)

    if (getDateKey(eventDate) === getDateKey(currentDate)) return 'Today'
    if (getDateKey(eventDate) === getDateKey(tomorrow)) return 'Tomorrow'

    return eventDate.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
  }

  const getEventTimeLabel = (event: CalendarEvent) => {
    if (!event.start) return 'Time unavailable'
    if (!event.start.includes('T')) return 'All day'

    const startTime = new Date(event.start).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    })

    if (!event.end) return startTime

    const endTime = new Date(event.end).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    })

    return `${startTime} - ${endTime}`
  }

  const todaysTasks = tasks.filter((task) => task.taskDate === today)
  const pendingTasks = todaysTasks.filter((task) => !task.completed).length
  const carryForwardTasks = tasks.filter(
    (task) =>
      task.taskDate < today &&
      !task.completed &&
      (!task.keepForLaterUntil || task.keepForLaterUntil <= today)
  )
  const keptForLaterTasks = tasks.filter(
    (task) =>
      !task.completed &&
      Boolean(task.keepForLaterUntil) &&
      task.keepForLaterUntil! > today
  )

  const formatTaskDate = (dateKey: string) => {
    const [year, month, day] = dateKey.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>MyDay AI</h1>
          <p>Your day, thoughtfully organised.</p>
        </div>
        <button className="icon-button" aria-label="Notifications">♧</button>
      </header>

      <main className="dashboard">
        <section className="greeting">
          <p className="eyebrow">{formattedDate}</p>
          <h2>{greeting}, Monali!</h2>
          <p>Let's make today a little more manageable.</p>
        </section>

        <section className="card briefing">
          <div className="section-heading">
            <span>☀️ Your daily briefing</span>
            <span className="tag">TODAY</span>
          </div>
          <h3>You've got this!</h3>
          <p>
            {calendarStatus === 'connected'
              ? 'Your upcoming calendar events are ready. Remember to make room for yourself, too.'
              : 'Your day is waiting to be organised. Connect your calendar to get started.'}
          </p>
          <div className="briefing-stats">
            <div><strong>{totalEvents}</strong><span>Upcoming appointments</span></div>
            <div><strong>{pendingTasks}</strong><span>Pending tasks</span></div>
            <div><strong>1</strong><span>Wellness goal</span></div>
          </div>
        </section>

        {carryForwardTasks.length > 0 && (
          <section className="card carry-forward-card">
            <div className="section-heading">
              <h3>Tasks to review</h3>
              <span className="tag">{carryForwardTasks.length} NEED REVIEW</span>
            </div>
            <p className="muted">
              These tasks were left incomplete on an earlier day. Would you like to bring them into today?
            </p>
            {carryForwardTasks.map((task) => (
              <div className="carry-forward-item" key={task.id}>
                <div className="carry-forward-details">
                  <strong>{task.title}</strong>
                  <span>From {formatTaskDate(task.taskDate)}</span>
                </div>
                <div className="carry-forward-actions">
                  <button
                    className="carry-forward-done"
                    onClick={() => markTaskDone(task.id)}
                  >
                    Done
                  </button>
                  <button
                    className="carry-forward-accept"
                    onClick={() => acceptCarryForward(task.id)}
                  >
                    Carry forward
                  </button>
                  <button
                    className="carry-forward-reschedule"
                    onClick={() => {
                      setRescheduleTaskId(
                        rescheduleTaskId === task.id ? null : task.id
                      )
                      setRescheduleDate(getNextLocalDateKey())
                    }}
                    aria-expanded={rescheduleTaskId === task.id}
                  >
                    Reschedule
                  </button>
                  <button
                    className="carry-forward-reject"
                    onClick={() => keepForLater(task.id)}
                  >
                    Keep for later
                  </button>
                </div>
                {rescheduleTaskId === task.id && (
                  <div className="reschedule-editor">
                    <label>
                      Choose a new date
                      <input
                        type="date"
                        min={getNextLocalDateKey()}
                        value={rescheduleDate}
                        onChange={(event) => setRescheduleDate(event.target.value)}
                      />
                    </label>
                    <div className="reschedule-editor-actions">
                      <button
                        className="reschedule-save"
                        onClick={() => saveReschedule(task.id)}
                        disabled={!rescheduleDate || rescheduleDate <= today}
                      >
                        Save date
                      </button>
                      <button
                        className="reschedule-cancel"
                        onClick={() => setRescheduleTaskId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                    <small>This changes the date in MyDay AI only. Google Calendar events are not changed.</small>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        <section className="card">
          <div className="section-heading">
            <h3>Upcoming schedule</h3>
            <span className="tag">
              {calendarStatus === 'connected'
                ? 'LIVE CALENDAR'
                : calendarStatus === 'loading'
                  ? 'LOADING'
                  : 'NOT CONNECTED'}
            </span>
          </div>
          {calendarStatus === 'loading' && <p>Loading your calendar events...</p>}
          {calendarStatus === 'not_connected' && (
            <p>Connect Google Calendar to see your upcoming appointments.</p>
          )}
          {calendarStatus === 'error' && <p>{calendarError}</p>}
          {calendarStatus === 'connected' && calendarEvents.length === 0 && (
            <p>No upcoming calendar events found.</p>
          )}
          {calendarStatus === 'connected' && calendarEvents.map((event) => (
            <div className="schedule-item" key={event.id}>
              <span className="time">
                {event.start ? getEventDateLabel(event.start) : 'Upcoming'}
                <br />
                {getEventTimeLabel(event)}
              </span>
              <div><strong>{event.summary}</strong><p>Google Calendar</p></div>
            </div>
          ))}
        </section>

        <section className="card">
          <div className="section-heading">
            <h3>Connections</h3>
            <span className="tag">
              {calendarStatus === 'connected'
                ? 'CONNECTED'
                : calendarStatus === 'loading'
                  ? 'CHECKING'
                  : 'SET UP'}
            </span>
          </div>
          {calendarStatus === 'connected' ? (
            <p>Google Calendar is connected successfully.</p>
          ) : (
            <>
              <p>Connect your calendar to bring your day together.</p>
              <button className="connect-button" onClick={connectGoogleCalendar}>
                {calendarStatus === 'error'
                  ? 'Reconnect Google Calendar'
                  : 'Connect Google Calendar'}
              </button>
            </>
          )}
        </section>

        <section className="card">
          <div className="section-heading">
            <h3>Your priorities</h3>
            <span className="muted">{pendingTasks} pending today</span>
          </div>
          <p className="muted">
            Add your priorities and check them off as you complete them. Your tasks are saved on this device.
          </p>
          <form className="task-form" onSubmit={addTask}>
            <input
              className="task-input"
              type="text"
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
              placeholder="Add a task for today..."
              aria-label="New task"
              maxLength={120}
            />
            <button className="add-task-button" type="submit" disabled={!newTaskTitle.trim()}>
              Add task
            </button>
          </form>
          <div className="task-list">
            {todaysTasks.map((task) => (
              <label className="task" key={task.id}>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => toggleTask(task.id)}
                />
                <span>{task.title}</span>
              </label>
            ))}
            {todaysTasks.length === 0 && (
              <p className="empty-tasks">No tasks for today yet. Add your first priority above.</p>
            )}
          </div>
        </section>

        {keptForLaterTasks.length > 0 && (
          <section className="card keep-later-card">
            <div className="section-heading">
              <h3>Keep for later</h3>
              <span className="muted">{keptForLaterTasks.length} saved</span>
            </div>
            <p className="muted">
              These tasks will come back for review on the next day.
            </p>
            {keptForLaterTasks.map((task) => (
              <div className="keep-later-item" key={task.id}>
                <span>{task.title}</span>
                <small>
                  Back on {formatTaskDate(task.keepForLaterUntil!)}
                </small>
              </div>
            ))}
          </section>
        )}

        <section className="card wellness">
          <div className="section-heading"><h3>Wellness check-in</h3><span>♡</span></div>
          <p>Wellness suggestions. Health data integration is not yet connected.</p>
          <div className="wellness-grid">
            <div><span>💧</span><strong>Water</strong><small>Stay hydrated</small></div>
            <div><span>🚶</span><strong>Movement</strong><small>Find time to move</small></div>
            <div><span>🥗</span><strong>Nutrition</strong><small>Plan your next meal</small></div>
          </div>
        </section>

        <section className="assistant-prompt">
          <div>
            <span className="assistant-icon">✦</span>
            <div><strong>Ask MyDay</strong><p>What would you like help with?</p></div>
          </div>
          <button aria-label="Start a conversation">→</button>
        </section>

        <footer>MyDay AI · Your personal day companion</footer>
      </main>
    </div>
  )
}

export default App
