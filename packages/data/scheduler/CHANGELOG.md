# @pikku/addon-scheduler

## 0.2.1

### Patch Changes

- ed33788: Marked as an extension, which Pikku now asks of an add-on that ships its own tables.

## 0.2.0

### Minor Changes

- 4f33dc7: Add `@pikku/addon-scheduler`, backend-only appointment scheduling for small-business sites, declaring its own tables with `defineTables` for `pikku db generate`. It is wired under the name `scheduler`.
  
  Appointment types (duration, price in minor units with a currency, minimum notice, booking horizon), weekly availability and date exceptions per time zone, and appointments with a hashed manage token. Public functions list the active types and the free slots of a type for a date range read in the customer's time zone, create a booking, and get, cancel or reschedule one by its manage token. A booking is checked and inserted in one transaction behind a calendar lock row, so concurrent requests for one time book exactly once on SQLite and Postgres. Slot stepping runs on the real timeline, so a window crossing a clock change offers only times that exist.
  
  A customer can cancel until the appointment starts, and can move it only outside the type's minimum notice. Owner functions, behind the `scheduler:manage` scope, manage types, availability and appointments. `getBookingIcs` and `getOwnerCalendar` return RFC 5545 calendars. Confirmation emails, payments and calendar sync are not included.
