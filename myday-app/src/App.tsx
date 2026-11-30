
import { useState, useEffect } from 'react'
import './App.css'

interface CalendarEvent {
  id: string
  summary: string
  start: string | null
  end: string | null
}

type CalendarStatus =
  | 'loading'
  | 'connected'
  | 'not_connected'
  | 'error'

function App() {
  // Detect the device's current timezone
  const deviceTimezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone

  // Existing task completion storage
  const [completedTasks, setCompletedTasks] = useState<string[]>(() => {
    const savedTasks = localStorage.getItem('myday-completed-tasks')

    return savedTasks ? JSON.parse(savedTasks) : []
  })

  // Google Calendar data
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([])
  const [totalEvents, setTotalEvents] = useState(0)
  const [calendarStatus, setCalendarStatus] =
    useState<CalendarStatus>('loading')

  const [calendarError, setCalendarError] = useState('')

  // Starter tasks (currently stored locally)
  const tasks = [
    'Review today’s tasks',
    'Spend time learning',
    'Make time for a walk',
  ]

  // Retrieve Google Calendar events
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
  }, [])

  // Save task completion locally
  useEffect(() => {
    localStorage.setItem(
      'myday-completed-tasks',
      JSON.stringify(completedTasks)
    )
  }, [completedTasks])

  const toggleTask = (task: string) => {
    setCompletedTasks((previous) =>
      previous.includes(task)
        ? previous.filter((item) => item !== task)
        : [...previous, task]
    )
  }

  // Google Calendar login
  const connectGoogleCalendar = () => {
    window.location.href = 'http://localhost:8001/auth/google/login'
  }

  // Current date and greeting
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

  // Format event dates
  const getDateKey = (date: Date) => {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-')
  }

  const getEventDateLabel = (dateString: string) => {
    const eventDate = new Date(dateString)

    const today = new Date()
    const tomorrow = new Date()
    tomorrow.setDate(today.getDate() + 1)

    if (getDateKey(eventDate) === getDateKey(today)) {
      return 'Today'
    }

    if (getDateKey(eventDate) === getDateKey(tomorrow)) {
      return 'Tomorrow'
    }

    return eventDate.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
  }

  // Format event times
  const getEventTimeLabel = (event: CalendarEvent) => {
    if (!event.start) return 'Time unavailable'

    if (!event.start.includes('T')) {
      return 'All day'
    }

    const startTime = new Date(event.start).toLocaleTimeString(
      'en-IN',
      {
        hour: 'numeric',
        minute: '2-digit',
      }
    )

    if (!event.end) return startTime

    const endTime = new Date(event.end).toLocaleTimeString(
      'en-IN',
      {
        hour: 'numeric',
        minute: '2-digit',
      }
    )

    return `${startTime} - ${endTime}`
  }

  const pendingTasks = tasks.filter(
    (task) => !completedTasks.includes(task)
  ).length

  return (
    <div className="app">

      <header className="header">
        <div>
          <h1>MyDay AI</h1>
          <p>Your day, thoughtfully organised.</p>
        </div>

        <button className="icon-button" aria-label="Notifications">
          ♧
        </button>
      </header>

      <main className="dashboard">

        <section className="greeting">
          <p className="eyebrow">{formattedDate}</p>
          <h2>{greeting}, Monali!</h2>
          <p>Let's make today a little more manageable.</p>
        </section>

        {/* Daily briefing */}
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
            <div>
              <strong>{totalEvents}</strong>
              <span>Upcoming appointments</span>
            </div>

            <div>
              <strong>{pendingTasks}</strong>
              <span>Pending tasks</span>
            </div>

            <div>
              <strong>1</strong>
              <span>Wellness goal</span>
            </div>
          </div>
        </section>

        {/* Upcoming calendar events */}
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

          {calendarStatus === 'loading' && (
            <p>Loading your calendar events...</p>
          )}

          {calendarStatus === 'not_connected' && (
            <p>
              Connect Google Calendar to see your upcoming appointments.
            </p>
          )}

          {calendarStatus === 'error' && (
            <p>{calendarError}</p>
          )}

          {calendarStatus === 'connected' &&
            calendarEvents.length === 0 && (
              <p>No upcoming calendar events found.</p>
            )}

          {calendarStatus === 'connected' &&
            calendarEvents.map((event) => (
              <div
                className="schedule-item"
                key={event.id}
              >
                <span className="time">
                  {event.start
                    ? getEventDateLabel(event.start)
                    : 'Upcoming'}
                  <br />
                  {getEventTimeLabel(event)}
                </span>

                <div>
                  <strong>{event.summary}</strong>
                  <p>Google Calendar</p>
                </div>
              </div>
            ))}
        </section>

        {/* Calendar connection */}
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
              <p>
                Connect your calendar to bring your day together.
              </p>

              <button
                className="connect-button"
                onClick={connectGoogleCalendar}
              >
                {calendarStatus === 'error'
                  ? 'Reconnect Google Calendar'
                  : 'Connect Google Calendar'}
              </button>
            </>
          )}
        </section>

        {/* Local task checklist */}
        <section className="card">
          <div className="section-heading">
            <h3>Your priorities</h3>

            <span className="muted">
              {pendingTasks} pending
            </span>
          </div>

          <p className="muted">
            Starter suggestions. Completion is saved on this device.
          </p>

          {tasks.map((task) => (
            <label className="task" key={task}>
              <input
                type="checkbox"
                checked={completedTasks.includes(task)}
                onChange={() => toggleTask(task)}
              />

              <span>{task}</span>
            </label>
          ))}
        </section>

        {/* Wellness placeholder */}
        <section className="card wellness">
          <div className="section-heading">
            <h3>Wellness check-in</h3>
            <span>♡</span>
          </div>

          <p>
            Wellness suggestions. Health data integration is not yet connected.
          </p>

          <div className="wellness-grid">
            <div>
              <span>💧</span>
              <strong>Water</strong>
              <small>Stay hydrated</small>
            </div>

            <div>
              <span>🚶</span>
              <strong>Movement</strong>
              <small>Find time to move</small>
            </div>

            <div>
              <span>🥗</span>
              <strong>Nutrition</strong>
              <small>Plan your next meal</small>
            </div>
          </div>
        </section>

        {/* Assistant placeholder */}
        <section className="assistant-prompt">
          <div>
            <span className="assistant-icon">✦</span>

            <div>
              <strong>Ask MyDay</strong>
              <p>What would you like help with?</p>
            </div>
          </div>

          <button aria-label="Start a conversation">
            →
          </button>
        </section>

        <footer>
          MyDay AI · Your personal day companion
        </footer>

      </main>
    </div>
  )
}

export default App
