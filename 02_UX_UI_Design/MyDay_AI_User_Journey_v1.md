# MyDay AI - Primary User Journey

**Document:** User Journey Map  
**Version:** 1.0  
**Project:** MyDay AI

## 1. Journey Objective

Help users understand their day, organise personal and professional priorities, manage wellness routines and make informed decisions through one conversational assistant.

Users can interact with MyDay AI through either voice or text.

## 2. Primary User Scenario

A user starts their morning by asking MyDay AI for a daily briefing. The assistant combines information from connected services, identifies priorities and opportunities, and helps the user plan their day.

As the day progresses, the user interacts with MyDay AI to manage tasks, wellness activities, meals and reminders. In the evening, the assistant summarises progress and helps prepare for the following day.

## 3. User Journey Stages

| Stage | User Goal | User Interaction | MyDay AI Response | Information Source |
|---|---|---|---|---|
| 1. Morning briefing | Understand the day | Opens app or asks a question | Presents schedule, weather, tasks and priorities | Google Calendar, weather service, task context |
| 2. Daily planning | Organise commitments | Asks about available time | Identifies open calendar slots and suggests priorities | Calendar, user preferences |
| 3. Wellness planning | Maintain health goals | Asks for a workout recommendation | Suggests an activity based on availability and recent activity | Health Connect or simulated connector |
| 4. Nutrition planning | Make appropriate food choices | Requests a meal suggestion or receives a proactive suggestion | Recommends meals based on preferences and goals | User preferences, activity context |
| 5. Daily reminders | Stay on top of routines | Views or responds to reminders | Surfaces meal, medication, hydration and task reminders | User-defined schedules |
| 6. Progress tracking | Understand completion | Marks activities and tasks complete, skipped or postponed | Updates progress and adjusts simple recommendations | User input, connected services |
| 7. Evening review | Close the day | Requests a daily summary | Summarises progress and identifies unfinished tasks | Calendar, task context, activity information |
| 8. Next-day preparation | Prepare for tomorrow | Reviews suggested carry-forward actions | Suggests which unfinished tasks to carry forward, subject to user confirmation | Task context, calendar |

## 4. Interaction Principles

- Voice and text are equally supported interaction methods.
- Users can switch between voice and text without losing conversation context.
- Responses are displayed visually, with optional spoken responses.
- Information is attributed to its original source.
- Missing or unavailable information is clearly identified.
- Users remain in control of changes and consequential actions.
- MyDay AI does not independently change medication schedules or dosages.
- Users can correct recommendations and provide feedback.
- Notifications follow a hybrid, user-controlled model.
- Important reminders and upcoming commitments can be proactively surfaced.
- Context-aware suggestions, such as available workout slots, are offered when relevant.
- General recommendations and insights remain non-intrusive unless the user opts in.
- Users can configure notification categories, frequency and quiet hours.
- MyDay AI avoids unnecessary interruptions and respects user-defined preferences.

## 5. Key UX Considerations

1. The daily briefing should be easy to scan and should not overwhelm the user.
2. Important information should be prioritised based on relevance and urgency.
3. Users should be able to ask follow-up questions naturally.
4. Recommendations should explain why they are being suggested.
5. Users should be able to mark tasks and activities as completed, skipped or postponed.
6. MyDay AI should distinguish between an activity that was skipped and information that was simply unavailable.
7. Users should be able to view, manage and disconnect connected services.

## 6. Prototype Boundaries

- Google Calendar: First real integration, read-only.
- Health and activity: Simulated connector.
- Weather: Mock data initially.
- Meal and routine reminders: Basic in-app demonstration.
- Adaptive recommendations: Simple rule-based logic.
- Voice: Added after the core text conversation workflow is stable.

## 7. Success Criteria

A user should be able to:

- Request and understand a consolidated daily briefing.
- Ask follow-up questions using voice or text.
- Identify available time for a personal activity.
- Receive a basic meal or wellness recommendation.
- Review and manage reminders and pending tasks.
- Understand where the information came from.
- Retain control over actions taken on their behalf.