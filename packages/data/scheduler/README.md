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
- `getBooking`, `cancelBooking`, `rescheduleBooking` — by `manageToken`. A customer can cancel up to the moment the appointment starts (there is no cancellation notice period). Moving it is refused once it has started, or when it starts within the type's minimum notice
- `getBookingIcs` — the `.ics` file of one booking, by `manageToken`

Owner, behind the `scheduler:manage` scope:

- `saveAppointmentType`, `listAllAppointmentTypes`, `deleteAppointmentType` — a type has a name, duration, price in minor units with a currency, minimum notice (default 120 minutes), booking horizon (default 60 days) and an `active` flag. A type with appointments cannot be deleted, only deactivated
- `getAvailability`, `saveAvailabilityRule`, `deleteAvailabilityRule` — weekly opening windows (ISO weekday, `HH:MM` start and end) in a business time zone
- `saveAvailabilityException`, `deleteAvailabilityException` — a local date that replaces the weekly rules of its time zone: with times it is the only opening window, without times the day is closed
- `listAppointments`, `cancelAppointment` — the list returns 200 appointments by default and at most 500 per call, with no cursor: page by narrowing `from` and `to`. The owner can cancel any appointment, past ones included
- `getOwnerCalendar` — an `.ics` feed of every upcoming booked appointment, with the customer and notes

## Wiring

Wire the addon under the name `scheduler`. Its tables start with `scheduler_`,
and `pikku db generate` refuses an addon wired under a name its tables are not
prefixed with.

```ts
wireAddon({ name: 'scheduler', package: '@pikku/addon-scheduler' })
```

A site reaches a public function either through a route of its own:

```ts
wireHTTP({
  method: 'post',
  route: '/booking/slots',
  func: ref('scheduler:listFreeSlots'),
  auth: false,
})
```

or by calling it from an app function, which is the place to check a captcha
first:

```ts
// in the body of an app function, after verifying the captcha
return await rpc.invoke('scheduler:createBooking', booking)
```

Grant the owner's session the `scheduler:manage` scope. The public functions
need nothing. They are open to anyone who can reach them, so put a captcha in
front of `createBooking` (`@pikku/addon-altcha`) or rate-limit its route.

## Tables

The tables are declared in `db/tables.ts` with `defineTables`. `pikku all`
publishes the declaration, and the consumer's `pikku db generate` writes them
into its own migrations: `scheduler_appointment_type`,
`scheduler_availability_rule`, `scheduler_availability_exception`,
`scheduler_appointment` and `scheduler_calendar_lock`. The addon never creates a
table itself, and uses the application's `kysely` (with the camel-case plugin).

Both sides need a `@pikku/cli` that publishes and reads addon `db/tables.ts`
declarations. 0.12.213 does not: it publishes an empty declaration. The package
is therefore `private`, and `prepublishOnly` refuses to publish a build with an
empty declaration. SQLite gets no `CHECK`
constraints from the declaration; Postgres does.

Instants are UTC ISO strings. Availability rules and exceptions are wall-clock
times in the zone they were saved with, so a 09:00 opening stays 09:00 across
daylight saving changes; a customer in any other zone is shown the matching UTC
instants and local times.

## How it behaves

- **Slots** step through each opening window by the type's duration, never closer to now than the minimum notice, never beyond the horizon, never over a booked appointment of any type. The calendar is one resource: a booking of one type blocks overlapping times of every type.
- **Clock changes.** Stepping runs on the real timeline, so a window crossing a spring-forward offers only times that exist, and a fall-back repeats the hour. A window that starts in a skipped hour starts after the gap.
- **No double booking.** `createBooking` and `rescheduleBooking` run in one transaction that first updates the single `scheduler_calendar_lock` row, then re-checks the slot against the committed appointments and inserts. Concurrent requests queue behind the lock on SQLite and Postgres, and all but one get `SLOT_UNAVAILABLE`.
- **Manage token.** 32 random bytes, returned once by `createBooking`. Only its SHA-256 is stored. Whoever holds it can read, move and cancel that booking, so send it only to the customer (in the confirmation link).
- **Input** is checked twice: shapes, patterns, lengths and enums by the generated JSON Schema, and time zones, real calendar dates, a range of at most 62 days, and opening times in order by the function itself.
- **Errors** answer 422. A refusal by a function starts with a code: `INVALID_INPUT`, `TYPE_NOT_FOUND`, `BOOKING_NOT_FOUND`, `SLOT_UNAVAILABLE`, `BOOKING_CANCELLED`, `BOOKING_PAST`, `TOO_LATE_TO_RESCHEDULE`, `AVAILABILITY_NOT_FOUND`, `TYPE_IN_USE`. The exception is input the JSON Schema rejects: it is a 422 too, but the runtime writes its message, with no code.
- **ICS** is built in the package instead of with `ical-generator`, because these are plain UTC events and it keeps the addon free of that dependency. `SEQUENCE` counts the moves and cancellations of the appointment, and `LAST-MODIFIED` is the time of the last one.

## Customer data

Names, email addresses and notes are kept forever, cancelled bookings included.
The addon has no function that erases or anonymizes them: an application with a
retention period or an erasure request has to do it on `scheduler_appointment`
itself.

## Not included

Confirmation and reminder emails, an owner calendar feed addressed by a subscription token (the owner function needs a session), Google or Outlook sync, payments, video links, team round-robin, group classes.

## Secrets and variables

None.

## Dependencies

No runtime dependencies beyond the `@pikku/core`, `kysely` and `zod` peers. Tests
need Docker: the concurrency tests start Postgres with testcontainers.
