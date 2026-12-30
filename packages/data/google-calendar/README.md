# @pikku/addon-google-calendar

Google Calendar integration for Pikku.

## Use it

```bash
bun add @pikku/addon-google-calendar
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'google-calendar', package: '@pikku/addon-google-calendar' })
```

## Secrets

- `GOOGLE_CALENDAR_OAUTH_APP` — OAuth2 app client id and secret for Google Calendar. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `GOOGLE_CALENDAR_BASE_URL` — The base URL for the Google Calendar API.

## Credentials

Each user connects their own.

- `googleCalendar` — Connects a Google account so this app can use Google Calendar. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Shared credentials

Connected once for the whole app.

- `googleCalendarWebhookSecret` — The token given when the push channel was opened.

## Functions

- `aclDelete` — Deletes an access control rule.
- `aclGet` — Returns an access control rule.
- `aclInsert` — Creates an access control rule.
- `aclList` — Returns the rules in the access control list for the calendar.
- `aclPatch` — Updates an access control rule. This method supports patch semantics.
- `aclUpdate` — Updates an access control rule.
- `aclWatch` — Watch for changes to ACL resources.
- `calendarListDelete` — Removes a calendar from the user's calendar list.
- `calendarListGet` — Returns a calendar from the user's calendar list.
- `calendarListInsert` — Inserts an existing calendar into the user's calendar list.
- `calendarListList` — Returns the calendars on the user's calendar list.
- `calendarListPatch` — Updates an existing calendar on the user's calendar list. This method supports patch semantics.
- `calendarListUpdate` — Updates an existing calendar on the user's calendar list.
- `calendarListWatch` — Watch for changes to CalendarList resources.
- `calendarsClear` — Clears a primary calendar. This operation deletes all events associated with the primary calendar of an account.
- `calendarsDelete` — Deletes a secondary calendar. Use calendars.clear for clearing all events on primary calendars.
- `calendarsGet` — Returns metadata for a calendar.
- `calendarsInsert` — Creates a secondary calendar.
- `calendarsPatch` — Updates metadata for a calendar. This method supports patch semantics.
- `calendarsUpdate` — Updates metadata for a calendar.
- `channelsStop` — Stop watching resources through this channel.
- `colorsGet` — Returns the color definitions for calendars and events.
- `eventsDelete` — Deletes an event.
- `eventsGet` — Returns an event based on its Google Calendar ID. To retrieve an event using its iCalendar ID, call the events.list method using the iCalUID parameter.
- `eventsImport` — Imports an event. This operation is used to add a private copy of an existing event to a calendar.
- `eventsInsert` — Creates an event.
- `eventsInstances` — Returns instances of the specified recurring event.
- `eventsList` — Returns events on the specified calendar.
- `eventsMove` — Moves an event to another calendar, i.e. changes an event's organizer.
- `eventsPatch` — Updates an event. This method supports patch semantics.
- `eventsQuickAdd` — Creates an event based on a simple text string.
- `eventsUpdate` — Updates an event.
- `eventsWatch` — Watch for changes to Events resources.
- `freebusyQuery` — Returns free/busy information for a set of calendars.
- `googleCalendarWebhookReceive` — Read a Google Calendar webhook into trigger events.
- `settingsGet` — Returns a single user setting.
- `settingsList` — Returns all user settings for the authenticated user.
- `settingsWatch` — Watch for changes to Settings resources.
