# MyDay AI - Information Architecture

**Document:** Information Architecture  
**Version:** 1.0  
**Project:** MyDay AI

## 1. Purpose

Define the application's primary screens, navigation structure, content hierarchy and relationships between features.

The design should provide a simple, unified experience for managing daily activities, productivity and personal wellness through a conversational AI assistant.

## 2. Navigation Structure

MyDay AI will have five primary navigation areas:

1. Today
2. Assistant
3. My Progress
4. Connections
5. Settings & Preferences

## 3. Screen Hierarchy

### 3.1 Today - Daily Overview

Purpose: Give users a consolidated view of their day.

Components:
- Personalised greeting and date.
- Weather and relevant travel information.
- Calendar schedule and upcoming appointments.
- Pending and carried-forward tasks.
- Birthdays and special occasions.
- Available workout slots.
- Meal and wellness recommendations.
- Important reminders.
- Daily priorities and suggested actions.

### 3.2 Assistant - Conversational Interface

Purpose: Allow users to interact naturally with MyDay AI.

Components:
- Text input.
- Voice input.
- Text responses.
- Optional spoken responses.
- Conversation history.
- Follow-up questions.
- Contextual recommendations.
- Action confirmation and approval.
- Error and unavailable-data messages.

Voice and text must share the same conversation context and underlying AI orchestration.

### 3.3 My Progress - Personal Productivity and Wellness

Purpose: Help users understand their progress and maintain routines.

Sections:

**A. Tasks and Productivity**
- Pending tasks.
- Completed tasks.
- Skipped or postponed tasks.
- Carried-forward tasks.

**B. Health and Activity**
- Weight and progress trends.
- Workout history.
- Activity and movement.
- Available health metrics from connected sources.

**C. Nutrition**
- Meal suggestions.
- Dietary preferences and goals.
- Meal completion tracking.
- Recommendation adjustments.

**D. Daily Routines**
- Medication reminders.
- Hydration reminders.
- Meal reminders.
- Workout consistency.

The application should distinguish between completed, skipped, postponed and unavailable data.

### 3.4 Connections - Connected Services

Purpose: Let users manage the applications that provide information to MyDay AI.

Components:
- List of supported services.
- Connection status.
- Permissions granted.
- Last synchronisation information.
- Connect and disconnect options.
- Data-source attribution.

Initial prototype:
- Google Calendar: Real read-only integration, subject to API feasibility.
- Health and activity: Simulated connector.
- Weather: Mock data.

Future integrations:
- Health Connect.
- Google Maps.
- BigBasket and other supported services.

### 3.5 Settings & Preferences

Purpose: Give users control over personalisation, notifications and privacy.

Sections:
- Personal profile and preferences.
- Health and wellness goals.
- Dietary preferences and restrictions.
- Voice and response preferences.
- Notification categories.
- Notification frequency and quiet hours.
- Connected-service permissions.
- Privacy and data controls.

## 4. Global Interaction Elements

Available across relevant screens:

- Assistant access.
- Voice activation.
- Notifications.
- Contextual action confirmations.
- Source attribution.
- Loading, error and empty states.

## 5. Navigation Principles

- Keep primary navigation simple and predictable.
- Make the daily overview the default landing screen.
- Provide easy access to the conversational assistant.
- Avoid duplicating information unnecessarily.
- Keep related tasks, wellness and nutrition information together.
- Make connected data sources visible.
- Allow users to return to the previous conversation context.
- Keep consequential actions under user control.

## 6. Prototype Scope

The initial prototype will focus on:

- Today dashboard.
- Conversational assistant.
- Basic My Progress view.
- Connections and permission status.
- Essential settings and preferences.

Some sections will use mock or simulated data. The prototype will not claim production-ready integrations or background notification capabilities.

## 7. Future UX Considerations

- Personalised dashboards.
- Advanced conversation history and memory controls.
- More connected services.
- Family and household experiences.
- Advanced voice interactions.
- Customisable widgets and dashboard layouts.

## 8. Design Success Criteria

Users should be able to:

- Understand their day quickly from the Today screen.
- Ask questions through voice or text.
- Find their tasks and wellness progress easily.
- Identify which services provide their information.
- Manage connections and notification preferences.
- Complete important actions without unnecessary navigation.