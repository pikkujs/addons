# @pikku/addon-scheduler

Appointment scheduling for small-business sites, as backend functions only. A
site builds its own booking pages and calls these; the addon owns the tables,
the availability maths and the no-double-booking guarantee. It has no frontend,
no payments and no calendar sync, and talks to no third-party service.

## Functions

Public, no session. A site calls them from its booking pages:

- `listAppointmentTypes` — the active types, with duration and price
- `listFreeSlots` — free start times of a type between two days, read in the customer's time zone
- `createBooking` — books a free slot and returns a secret `manageToken`, shown once
- `getBooking`, `cancelBooking`, `rescheduleBooking` — by `manageToken`
- `getBookingIcs` — the `.ics` file of one booking, by `manageToken`

Owner, behind the `scheduler:manage` scope:

- `saveAppointmentType`, `listAllAppointmentTypes`, `deleteAppointmentType` — a type has a name, duration, price in minor units with a currency, minimum notice (default 120 minutes), booking horizon (default 60 days) and an `active` flag. A type with appointments cannot be deleted, only deactivated
- `getAvailability`, `saveAvailabilityRule`, `deleteAvailabilityRule` — weekly opening windows (ISO weekday, `HH:MM` start and end) in a business time zone
- `saveAvailabilityException`, `deleteAvailabilityException` — a local date that replaces the weekly rules of its time zone: with times it is the only opening window, without times the day is closed
- `listAppointments`, `cancelAppointment`
- `getOwnerCalendar` — an `.ics` feed of every upcoming booked appointment, with the customer and notes

## Wiring

```ts
wireAddon({ name: 'scheduler', package: '@pikku/addon-scheduler' })
```

Grant the owner's session the `scheduler:manage` scope. The public functions
need nothing. They are open to anyone who can reach them, so put a captcha in
front of `createBooking` (`@pikku/addon-altcha`, verified in an app function that
then calls `scheduler:createBooking`) or rate-limit the route.

## Tables

The addon ships its tables as `db/sqlite` and `db/postgres` SQL (the two files
are identical), published by `pikku db export`. The consumer's `pikku db generate`
adds them to its own migrations: `scheduler_appointment_type`,
`scheduler_availability_rule`, `scheduler_availability_exception`,
`scheduler_appointment` and `scheduler_calendar_lock`. The addon never creates a
table itself, and uses the application's `kysely` (with the camel-case plugin).

Instants are UTC ISO strings. Availability rules and exceptions are wall-clock
times in the zone they were saved with, so a 09:00 opening stays 09:00 across
daylight saving changes; a customer in any other zone is shown the matching UTC
instants and local times.

## How it behaves

- **Slots** step through each opening window by the type's duration, never closer to now than the minimum notice, never beyond the horizon, never over a booked appointment of any type. The calendar is one resource: a booking of one type blocks overlapping times of every type.
- **Clock changes.** Stepping runs on the real timeline, so a window crossing a spring-forward offers only times that exist, and a fall-back repeats the hour. A window that starts in a skipped hour starts after the gap.
- **No double booking.** `createBooking` and `rescheduleBooking` run in one transaction that first updates the single `scheduler_calendar_lock` row, then re-checks the slot against the committed appointments and inserts. Concurrent requests queue behind the lock on SQLite and Postgres, and all but one get `SLOT_UNAVAILABLE`.
- **Manage token.** 32 random bytes, returned once by `createBooking`. Only its SHA-256 is stored. Whoever holds it can read, move and cancel that booking, so send it only to the customer (in the confirmation link).
- **Errors** answer 422 with a leading code: `TYPE_NOT_FOUND`, `BOOKING_NOT_FOUND`, `SLOT_UNAVAILABLE`, `BOOKING_CANCELLED`, `AVAILABILITY_NOT_FOUND`, `TYPE_IN_USE`.

## Not included

Confirmation and reminder emails, an owner calendar feed addressed by a subscription token (the owner function needs a session), Google or Outlook sync, payments, video links, team round-robin, group classes.

## Secrets and variables

None.

## Dependencies

No additional runtime dependencies.
