import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createBooking, getBookingIcs, getOwnerCalendar, cancelBooking, listFreeSlots, rescheduleBooking } from '@pikku/addon-scheduler'
import { buildIcs } from '../../src/lib/ics.js'
import { call, createTestDb, seedBusiness, upcomingMonday } from './harness.js'

test('a booking ICS has one UTC event with CRLF line endings', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const { slots } = await call(listFreeSlots, kysely, { typeId: 'consult', from: monday, to: monday, timeZone: 'Europe/Berlin' })
  const booked = await call(createBooking, kysely, {
    typeId: 'consult',
    startsAt: slots[0]!.startsAt,
    timeZone: 'Europe/Berlin',
    customerName: 'Ada',
    customerEmail: 'ada@example.com',
  })
  const ics = await call(getBookingIcs, kysely, { manageToken: booked.manageToken })
  assert.equal(ics.contentType, 'text/calendar; charset=utf-8')
  assert.ok(ics.content.startsWith('BEGIN:VCALENDAR\r\n'))
  assert.ok(ics.content.endsWith('END:VCALENDAR\r\n'))
  const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  assert.ok(ics.content.includes(`DTSTART:${stamp(booked.startsAt)}`))
  assert.ok(ics.content.includes(`DTEND:${stamp(booked.endsAt)}`))
  assert.ok(ics.content.includes(`UID:${booked.id}@scheduler.pikku`))
  assert.ok(!ics.content.includes('ada@example.com'), 'the customer feed carries no personal data')
  assert.ok(!ics.content.includes(booked.manageToken))
})

test('the owner feed lists upcoming booked appointments only', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const { slots } = await call(listFreeSlots, kysely, { typeId: 'consult', from: monday, to: monday, timeZone: 'Europe/Berlin' })
  const base = { typeId: 'consult', timeZone: 'Europe/Berlin', customerEmail: 'ada@example.com' }
  await call(createBooking, kysely, { ...base, startsAt: slots[0]!.startsAt, customerName: 'Ada', customerNotes: 'First visit, bring forms' })
  const gone = await call(createBooking, kysely, { ...base, startsAt: slots[1]!.startsAt, customerName: 'Grace' })
  await call(cancelBooking, kysely, { manageToken: gone.manageToken })
  const feed = await call(getOwnerCalendar, kysely, {})
  assert.equal(feed.content.match(/BEGIN:VEVENT/g)?.length, 1)
  assert.ok(feed.content.includes('SUMMARY:Consultation: Ada'))
  assert.ok(feed.content.includes('ada@example.com'))
  assert.ok(feed.content.includes('First visit\\, bring forms'))
  assert.ok(!feed.content.includes('Grace'))
})

test('text is escaped and long lines fold at 75 octets without splitting a character', () => {
  const ics = buildIcs('Cal', [
    {
      uid: 'u@x',
      start: 0,
      end: 3_600_000,
      updatedAt: 86_400_500,
      revision: 3,
      summary: 'A, B; C\\D\nE',
      description: 'é'.repeat(100),
      status: 'CONFIRMED',
    },
  ])
  assert.ok(ics.includes('SUMMARY:A\\, B\\; C\\\\D\\nE'))
  const lines = ics.split('\r\n')
  for (const line of lines) assert.ok(Buffer.byteLength(line) <= 75, line)
  const unfolded = ics.replace(/\r\n /g, '')
  assert.ok(unfolded.includes(`DESCRIPTION:${'é'.repeat(100)}`))
  assert.ok(unfolded.includes('DTSTART:19700101T000000Z'))
  assert.ok(unfolded.includes('LAST-MODIFIED:19700102T000000Z'))
  assert.ok(unfolded.includes('DTSTAMP:19700102T000000Z'))
  assert.ok(unfolded.includes('SEQUENCE:3\r\n'))
})

test('creating, moving and cancelling within one second each raise the SEQUENCE of one UID', async () => {
  const kysely = await createTestDb()
  await seedBusiness(kysely)
  const monday = upcomingMonday()
  const { slots } = await call(listFreeSlots, kysely, { typeId: 'consult', from: monday, to: monday, timeZone: 'Europe/Berlin' })
  const started = performance.now()
  const booked = await call(createBooking, kysely, { typeId: 'consult', startsAt: slots[0]!.startsAt, timeZone: 'UTC', customerName: 'Ada', customerEmail: 'ada@example.com' })
  const { manageToken } = booked
  const read = async () => {
    const { content } = await call(getBookingIcs, kysely, { manageToken })
    assert.ok(content.includes(`UID:${booked.id}@scheduler.pikku`))
    return { sequence: Number(/SEQUENCE:(\d+)/.exec(content)![1]), content }
  }
  const created = await read()
  await call(rescheduleBooking, kysely, { manageToken, startsAt: slots[1]!.startsAt })
  const moved = await read()
  const feed = await call(getOwnerCalendar, kysely, {})
  await call(cancelBooking, kysely, { manageToken })
  const cancelled = await read()
  await call(cancelBooking, kysely, { manageToken })
  const again = await read()
  assert.ok(performance.now() - started < 1000)
  assert.deepEqual([created.sequence, moved.sequence, cancelled.sequence], [0, 1, 2])
  assert.ok(feed.content.includes('SEQUENCE:1\r\n'))
  assert.ok(cancelled.content.includes('STATUS:CANCELLED'))
  assert.equal(again.sequence, 2, 'cancelling a cancelled booking is not a change')
})
