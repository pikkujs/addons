// Meeting notes — Meeting notes endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'

export const QueryMeetingNotesInput = z.object({
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
  filter: z.object({
  operator: z.enum(["and", "or"]).describe("Operator for combinator filters."),
  filters: z.array(z.union([z.object({
    property: z.enum(["title", "attendees", "created_time", "created_by", "last_edited_time", "last_edited_by", "notion://meeting_notes/attendees"]).describe("Which meeting-note property to filter on. Prefer the short names; the schema URI form is accepted for compatibility."),
    filter: z.union([z.object({
      operator: z.enum(["string_is", "string_is_not", "string_contains", "string_does_not_contain", "string_starts_with", "string_ends_with"]).describe("How to compare the text."),
      value: z.object({
        type: z.literal("exact").describe("Always `exact`"),
        value: z.string().describe("The literal text the operator compares against."),
      }).describe("The text to compare against."),
    }), z.object({
      operator: z.enum(["person_contains", "person_does_not_contain"]).describe("Whether the property must contain the people listed."),
      value: z.array(z.union([z.object({
        type: z.literal("exact").describe("Always `exact`"),
        value: z.object({
          table: z.literal("notion_user").describe("Always `notion_user`"),
          id: z.string().describe("The user's ID, as a UUID or the `user://<uuid>` form returned by user search."),
        }).describe("Pointer to the Notion user to match."),
      }), z.object({
        type: z.literal("relative").describe("Always `relative`"),
        value: z.literal("me").describe("Always `me`"),
      })])).max(100).describe("The people to compare against."),
    }), z.object({
      operator: z.enum(["date_is", "date_is_before", "date_is_after", "date_is_on_or_before", "date_is_on_or_after"]).describe("How to compare the date."),
      value: z.union([z.object({
        type: z.literal("relative").describe("Always `relative`"),
        value: z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"]).describe("One of: `today`, `tomorrow`, `yesterday`, `one_week_ago`, `one_week_from_now`, `one_month_ago`, `one_month_from_now`"),
      }), z.object({
        type: z.literal("exact").describe("Always `exact`"),
        value: z.union([z.object({
          type: z.literal("date").describe("Always `date`"),
          start_date: z.string().date().describe("The calendar date as an ISO 8601 date string."),
        }), z.object({
          type: z.literal("datetime").describe("Always `datetime`"),
          start_date: z.string().date().describe("The calendar date as an ISO 8601 date string."),
          start_time: z.string().describe("The time of day in 24-hour HH:MM format."),
          time_zone: z.string().describe("The IANA time zone name the time is interpreted in."),
        })]).describe("Use the is_empty operator to match an unset date."),
      })]).describe("The date to compare against."),
      use_end: z.boolean().optional().describe("Compare against the end of a date range rather than its start."),
    }), z.object({
      operator: z.enum(["date_is_within", "date_is_relative_to"]).describe("How to compare the date against the range."),
      value: z.union([z.object({
        type: z.literal("relative").describe("Always `relative`"),
        value: z.literal("custom").describe("Always `custom`"),
        direction: z.enum(["past", "future"]).describe("Whether the window runs backwards or forwards from now."),
        unit: z.enum(["year", "month", "week", "day"]).describe("One of: `year`, `month`, `week`, `day`"),
        count: z.number().int().min(1).describe("How many units wide the window is."),
      }), z.object({
        type: z.literal("relative").describe("Always `relative`"),
        value: z.literal("surrounding").describe("Always `surrounding`"),
        unit: z.enum(["year", "month", "week", "day"]).describe("One of: `year`, `month`, `week`, `day`"),
      }), z.object({
        type: z.literal("relative").describe("Always `relative`"),
        value: z.enum(["this_week", "the_past_week", "the_past_month", "the_past_year", "the_next_week", "the_next_month", "the_next_year"]).describe("One of: `this_week`, `the_past_week`, `the_past_month`, `the_past_year`, `the_next_week`, `the_next_month`, `the_next_year`"),
      }), z.object({
        type: z.literal("exact").describe("Always `exact`"),
        value: z.object({
          type: z.literal("daterange").describe("Always `daterange`"),
          start_date: z.string().date().optional().describe("Inclusive start of the range as an ISO 8601 date string, if any."),
          end_date: z.string().date().optional().describe("Inclusive end of the range as an ISO 8601 date string, if any."),
        }).describe("Use the is_empty operator to match an unset date."),
      })]).describe("The range to compare against."),
      use_end: z.boolean().optional().describe("Compare against the end of a date range rather than its start."),
    }), z.object({
      operator: z.enum(["is_empty", "is_not_empty"]).describe("Whether the property must be empty or set."),
    })]).describe("The comparison to apply. Use the arm matching the property's type."),
  }), z.object({
    operator: z.enum(["and", "or"]).describe("Whether every child must match, or any of them."),
    filters: z.array(z.object({
      property: z.enum(["title", "attendees", "created_time", "created_by", "last_edited_time", "last_edited_by", "notion://meeting_notes/attendees"]).describe("Which meeting-note property to filter on. Prefer the short names; the schema URI form is accepted for compatibility."),
      filter: z.union([z.object({
        operator: z.enum(["string_is", "string_is_not", "string_contains", "string_does_not_contain", "string_starts_with", "string_ends_with"]).describe("How to compare the text."),
        value: z.object({
          type: z.literal("exact").describe("Always `exact`"),
          value: z.string().describe("The literal text the operator compares against."),
        }).describe("The text to compare against."),
      }), z.object({
        operator: z.enum(["person_contains", "person_does_not_contain"]).describe("Whether the property must contain the people listed."),
        value: z.array(z.union([z.object({
          type: z.literal("exact").describe("Always `exact`"),
          value: z.object({
            table: z.literal("notion_user").describe("Always `notion_user`"),
            id: z.string().describe("The user's ID, as a UUID or the `user://<uuid>` form returned by user search."),
          }).describe("Pointer to the Notion user to match."),
        }), z.object({
          type: z.literal("relative").describe("Always `relative`"),
          value: z.literal("me").describe("Always `me`"),
        })])).max(100).describe("The people to compare against."),
      }), z.object({
        operator: z.enum(["date_is", "date_is_before", "date_is_after", "date_is_on_or_before", "date_is_on_or_after"]).describe("How to compare the date."),
        value: z.union([z.object({
          type: z.literal("relative").describe("Always `relative`"),
          value: z.enum(["today", "tomorrow", "yesterday", "one_week_ago", "one_week_from_now", "one_month_ago", "one_month_from_now"]).describe("One of: `today`, `tomorrow`, `yesterday`, `one_week_ago`, `one_week_from_now`, `one_month_ago`, `one_month_from_now`"),
        }), z.object({
          type: z.literal("exact").describe("Always `exact`"),
          value: z.union([z.object({
            type: z.literal("date").describe("Always `date`"),
            start_date: z.string().date().describe("The calendar date as an ISO 8601 date string."),
          }), z.object({
            type: z.literal("datetime").describe("Always `datetime`"),
            start_date: z.string().date().describe("The calendar date as an ISO 8601 date string."),
            start_time: z.string().describe("The time of day in 24-hour HH:MM format."),
            time_zone: z.string().describe("The IANA time zone name the time is interpreted in."),
          })]).describe("Use the is_empty operator to match an unset date."),
        })]).describe("The date to compare against."),
        use_end: z.boolean().optional().describe("Compare against the end of a date range rather than its start."),
      }), z.object({
        operator: z.enum(["date_is_within", "date_is_relative_to"]).describe("How to compare the date against the range."),
        value: z.union([z.object({
          type: z.literal("relative").describe("Always `relative`"),
          value: z.literal("custom").describe("Always `custom`"),
          direction: z.enum(["past", "future"]).describe("Whether the window runs backwards or forwards from now."),
          unit: z.enum(["year", "month", "week", "day"]).describe("One of: `year`, `month`, `week`, `day`"),
          count: z.number().int().min(1).describe("How many units wide the window is."),
        }), z.object({
          type: z.literal("relative").describe("Always `relative`"),
          value: z.literal("surrounding").describe("Always `surrounding`"),
          unit: z.enum(["year", "month", "week", "day"]).describe("One of: `year`, `month`, `week`, `day`"),
        }), z.object({
          type: z.literal("relative").describe("Always `relative`"),
          value: z.enum(["this_week", "the_past_week", "the_past_month", "the_past_year", "the_next_week", "the_next_month", "the_next_year"]).describe("One of: `this_week`, `the_past_week`, `the_past_month`, `the_past_year`, `the_next_week`, `the_next_month`, `the_next_year`"),
        }), z.object({
          type: z.literal("exact").describe("Always `exact`"),
          value: z.object({
            type: z.literal("daterange").describe("Always `daterange`"),
            start_date: z.string().date().optional().describe("Inclusive start of the range as an ISO 8601 date string, if any."),
            end_date: z.string().date().optional().describe("Inclusive end of the range as an ISO 8601 date string, if any."),
          }).describe("Use the is_empty operator to match an unset date."),
        })]).describe("The range to compare against."),
        use_end: z.boolean().optional().describe("Compare against the end of a date range rather than its start."),
      }), z.object({
        operator: z.enum(["is_empty", "is_not_empty"]).describe("Whether the property must be empty or set."),
      })]).describe("The comparison to apply. Use the arm matching the property's type."),
    })).max(100).describe("The conditions in this group. A group with no conditions matches nothing, so send at least one."),
  })])).max(100).optional().describe("Nested filters; each may be a combinator (and/or) or property filter."),
}).optional().describe("Optional filter for querying meeting notes. Supports combinator (and/or) and property filters on title, attendees, created_time, created_by, last_edited_time, last_edited_by."),
  sort: z.array(z.object({
  property: z.enum(["title", "attendees", "created_time", "created_by", "last_edited_time", "last_edited_by"]).describe("Property name to sort by."),
  direction: z.enum(["ascending", "descending"]).describe("Sort direction. Must be 'ascending' or 'descending'."),
})).max(100).optional().describe("Optional sort order for the results. Each entry specifies a property name and direction."),
  limit: z.number().int().min(1).max(50).optional().describe("Maximum number of results to return. Defaults to 50."),
})

export const QueryMeetingNotesOutput = z.object({
  results: z.array(z.object({
    object: z.string().describe("Always \"block\"."),
    id: z.string().uuid().describe("The ID of the meeting note block."),
    type: z.string().describe("Always \"meeting_notes\"."),
    meeting_notes: z.object({
      title: z.array(z.object({
        plain_text: z.string().describe("The plain text content of the rich text object, without any styling."),
        href: z.string().nullable().describe("A URL that the rich text object links to or mentions."),
        annotations: z.object({
          bold: z.boolean(),
          italic: z.boolean(),
          strikethrough: z.boolean(),
          underline: z.boolean(),
          code: z.boolean(),
          color: z.enum(["default", "gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red", "default_background", "gray_background", "brown_background", "orange_background", "yellow_background", "green_background", "blue_background", "purple_background", "pink_background", "red_background"]).describe("One of: `default`, `gray`, `brown`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `red`, `default_background`, `gray_background`, `brown_background`, `orange_background`, `yellow_background`, `green_background`, `blue_background`, `purple_background`, `pink_background`, `red_background`"),
        }).describe("All rich text objects contain an annotations object that sets the styling for the rich text."),
      })).max(100).optional().describe("Title of the meeting note as rich text."),
      status: z.enum(["transcription_not_started", "transcription_paused", "transcription_in_progress", "summary_in_progress", "notes_ready"]).optional().describe("Current processing status of the meeting note transcription."),
      children: z.object({
        summary_block_id: z.string().uuid().optional().describe("Block ID of the AI summary tab."),
        notes_block_id: z.string().uuid().optional().describe("Block ID of the meeting notes tab."),
        transcript_block_id: z.string().uuid().optional().describe("Block ID of the transcript tab."),
      }).optional().describe("Block IDs for each tab (summary, notes, transcript)."),
      calendar_event: z.object({
        start_time: z.string().describe("ISO-8601 start time of the calendar event."),
        end_time: z.string().describe("ISO-8601 end time of the calendar event."),
        attendees: z.array(z.string().uuid()).max(100).optional().describe("List of attendee user IDs."),
      }).optional().describe("Calendar event metadata associated with this meeting note."),
      recording: z.object({
        start_time: z.string().optional().describe("ISO-8601 timestamp when the recording started."),
        end_time: z.string().optional().describe("ISO-8601 timestamp when the recording ended."),
      }).optional().describe("Start and end times of the actual recording."),
    }).describe("Meeting note content fields."),
    created_time: z.string().describe("ISO-8601 timestamp when this meeting note was created."),
    last_edited_time: z.string().describe("ISO-8601 timestamp when this meeting note was last edited."),
    created_by: z.object({
      id: z.string().uuid(),
      object: z.string().describe("Always `user`"),
    }).describe("User who created this meeting note."),
    last_edited_by: z.object({
      id: z.string().uuid(),
      object: z.string().describe("Always `user`"),
    }).describe("User who last edited this meeting note."),
    has_children: z.boolean().describe("Whether this block has child blocks."),
    in_trash: z.boolean().describe("Whether this meeting note is in the trash."),
  })).max(100).describe("Meeting note transcription block objects."),
  has_more: z.boolean().describe("Whether additional results exist beyond the returned limit."),
})

export const queryMeetingNotes = pikkuSessionlessFunc({
  description: "Query meeting notes",
  input: QueryMeetingNotesInput,
  output: QueryMeetingNotesOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("POST", "/v1/blocks/meeting_notes/query", data) as any
  },
})
