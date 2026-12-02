# MyDay AI - UX Architecture and Consolidation Plan

**Version:** 1.0  
**Date:** 2 December 2026  
**Status:** Approved design direction; implementation planning  
**Design source:** MyDay AI - UX Wireframes, Figma file `0uTnEe7qISltNFyfvdMYO5`, page `MyDay AI - UX Iteration 1`  
**Development branch:** `feature/task-management`

---

## 1. Product vision

MyDay AI is a personal day-to-day companion that simplifies the user's day by bringing appointments, tasks, reminders and wellness goals from existing services into one thoughtful experience.

It is a consolidation and intelligence layer, not another destination where users must duplicate and maintain information.

**Product principle:** MyDay AI doesn't ask people to manage more. It brings what they already manage into one thoughtful view.

## 2. Core user outcomes

1. See the shape of the day in one place.
2. Understand appointments, tasks and wellness activities together.
3. Manage tasks and appointments with clear, safe actions.
4. Stay aware of personal wellness goals and routines.
5. Ask the assistant to explain, organise and suggest next steps.
6. Connect and control the services that provide the information.

## 3. Information architecture

The product retains the five-screen structure from the original wireframes:

| Screen | Responsibility |
|---|---|
| Today | Unified daily plan and items needing attention |
| Assistant | Conversational access to the same daily context |
| My Progress | Activity, nutrition, routines and productivity trends |
| Connections | Connected services, permissions and connection status |
| Settings | Profile, routine, preferences, reminders and privacy controls |

The revised screens are editable concepts on the Figma page **MyDay AI - UX Iteration 1**. The original wireframe page remains unchanged.

## 4. Today screen: unified daily plan

The Today screen should present one chronological view containing relevant items from connected services and MyDay AI.

### Item types

- **Appointment:** A calendar commitment retrieved from a connected calendar.
- **Task:** A personal action created by the user or explicitly accepted into the plan.
- **Wellness activity:** A workout, meal, hydration goal or other routine item from a connected or simulated wellness source.
- **Reminder:** A user-configured prompt associated with a task or routine.

Each item should retain its type, source, time/date where available, and status. Visual distinctions should be subtle and consistent.

### Avoiding duplication

- Do not render a separate full Google Calendar panel alongside the daily plan.
- Do not automatically copy every calendar event into a second task record.
- Calendar appointments can appear in the unified timeline without becoming personal tasks.
- A task created from an appointment must be a distinct action, not a duplicate of the appointment.
- The priorities concept should be expressed through ordering and emphasis within the daily plan, not a second copy of the same items.
- Previous-day incomplete tasks remain in a compact **Needs your attention** area until the user decides what to do.

### Daily overview

A compact summary can show counts such as appointments, tasks and wellness goals. Counts must be derived from available data, not hard-coded.

## 5. Task behaviour

Retain the tested task actions:

- **Done:** Mark the task complete.
- **Proceed:** Bring an earlier incomplete task into today's plan.
- **Reschedule:** Change the task date in MyDay AI.
- **Do it later:** Defer the decision and return the task for review on the next local calendar day.

Task completion and review state must persist. Calendar event data remains read-only in the current prototype. Rescheduling a personal MyDay AI task must not imply that the source calendar event was changed.

## 6. Screen responsibilities

### Assistant
- Uses the same consolidated daily context as Today.
- Answers questions about appointments, tasks and wellness goals.
- Suggests how to use available time.
- Clearly distinguishes retrieved facts from suggestions or simulated information.
- Requires user confirmation before consequential actions.

### My Progress
- Shows available activity and wellness metrics.
- Includes nutrition, hydration, workouts, medication reminders and productivity where supported.
- Identifies the source and freshness of connected information.
- Does not invent missing measurements or interpret missing data as failure.

### Connections
- Central place to connect, disconnect and review services.
- Shows connected, simulated, planned and unavailable states accurately.
- Requests only the permissions needed for the selected capability.
- Explains what information is accessed and why.

Initial planned services from the original product concept:
- Google Calendar
- Health Connect
- Weather
- Google Maps
- BigBasket

Google Calendar is the first real, read-only integration. Other services must remain clearly labelled as simulated or planned until implemented and tested.

### Settings
- Profile
- Daily routine
- Planning preferences
- Wellness goals
- Reminders
- Privacy and permissions

## 7. Data and integration principles

1. Connected services are the source of truth for their own records.
2. MyDay AI retrieves and organises information; it should not require users to re-enter data already available from connected services.
3. Every retrieved item retains source attribution and a stable source identifier where the provider supplies one.
4. Use a common internal daily-plan representation so the UI is not tightly coupled to one provider's response format.
5. Keep provider-specific retrieval and authentication inside modular connectors.
6. A failure in one connector must not prevent the rest of the daily plan from loading.
7. Show unavailable, stale or simulated data honestly.
8. Read-only access is the default. Any action that changes an external service requires the appropriate permission, clear user approval and confirmation of the result.
9. Do not autonomously change medication instructions, doses or schedules.

## 8. Current implementation baseline

Initial review of `myday-app/src/App.tsx` and `App.css` on `feature/task-management` confirms:

- Google Calendar events are retrieved from the local FastAPI backend.
- Calendar events and personal tasks are currently held in separate frontend state structures.
- Task persistence uses browser local storage.
- The tested Done, Proceed, Reschedule and Do it later behaviours are implemented.
- The dashboard currently renders several content areas in one React component.
- A complete five-screen navigation and dedicated Connections, Progress and Settings experiences are not yet implemented.

The existing Google Calendar authentication, read-only retrieval, timezone handling and task behaviour must be preserved during the refactor.

## 9. Recommended implementation sequence

### Phase 1 - Application structure and daily-plan model
- Introduce the five-screen application shell and navigation.
- Define a provider-neutral daily-plan item model for appointments, tasks, wellness activities and reminders.
- Adapt existing Google Calendar events and local tasks into that model.
- Keep existing source identifiers and task persistence.
- Render a single daily timeline and a separate compact attention area.
- Remove the duplicated calendar panel and duplicate priorities presentation.

### Phase 2 - Connections and permissions
- Create the Connections screen.
- Surface Google Calendar connection state and available actions.
- Clearly label other connectors as planned or simulated.
- Document permission scopes and data use before enabling additional integrations.

### Phase 3 - Assistant and Progress
- Give the Assistant access to the consolidated daily context.
- Build out Progress using available real or clearly labelled simulated data.
- Keep unsupported capabilities visibly out of scope until implemented.

### Phase 4 - Settings and preferences
- Add profile, daily routine, planning preferences, wellness goals and reminder settings.
- Make preferences available to the daily-plan and assistant experiences.

### Phase 5 - Validation
- Test task actions and next-day return.
- Test calendar retrieval, timezone handling and disconnected/error states.
- Verify that appointments are not duplicated as tasks.
- Verify that connector failure does not break other plan items.
- Review the full five-screen journey against the Figma iteration.

## 10. Acceptance principles

The revised experience is successful when:

- A user can understand their day without checking separate calendar and task panels.
- Appointments, tasks and wellness activities are distinguishable within one plan.
- The same source record is not duplicated as a second actionable item without an explicit user action.
- Previous-day incomplete tasks remain visible until resolved.
- Users can identify where information came from.
- Users can control connected services and permissions.
- Existing working functionality remains intact.
- The application does not claim an integration or capability is live until it has been implemented and tested.

---

**Implementation guardrail:** This document records the approved UX direction. It does not authorise broad replacement of the current application. Changes should be incremental, preserve working behaviour, and be validated with a production build and targeted functional tests.
