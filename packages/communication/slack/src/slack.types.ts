import { z } from 'zod'

export const defs_workspace_idSchema = z.string().regex(new RegExp("^[TE][A-Z0-9]{8,}$"))
export type defs_workspace_id = z.infer<typeof defs_workspace_idSchema>

export const objs_user_profile_shortSchema = z.object({
  avatar_hash: z.string(),
  display_name: z.string(),
  display_name_normalized: z.string().optional(),
  first_name: z.string().nullable(),
  image_72: z.string().url(),
  is_restricted: z.boolean(),
  is_ultra_restricted: z.boolean(),
  name: z.string(),
  real_name: z.string(),
  real_name_normalized: z.string().optional(),
  team: defs_workspace_idSchema,
})
export type objs_user_profile_short = z.infer<typeof objs_user_profile_shortSchema>

export const defs_optional_app_idSchema = z.string().regex(new RegExp("^(A[A-Z0-9]{1,})?$"))
export type defs_optional_app_id = z.infer<typeof defs_optional_app_idSchema>

export const defs_bot_idSchema = z.string().regex(new RegExp("^B[A-Z0-9]{8,}$"))
export type defs_bot_id = z.infer<typeof defs_bot_idSchema>

export const objs_user_profileSchema = z.object({
  always_active: z.boolean().optional(),
  api_app_id: defs_optional_app_idSchema.optional(),
  avatar_hash: z.string(),
  bot_id: defs_bot_idSchema.optional(),
  display_name: z.string(),
  display_name_normalized: z.string(),
  email: z.string().email().nullable().optional(),
  fields: z.union([z.record(z.string(), z.json()), z.array(z.record(z.string(), z.json()))]).nullable(),
  first_name: z.string().nullable().optional(),
  guest_expiration_ts: z.number().int().nullable().optional(),
  guest_invited_by: z.string().nullable().optional(),
  image_1024: z.string().url().nullable().optional(),
  image_192: z.string().url().nullable().optional(),
  image_24: z.string().url().nullable().optional(),
  image_32: z.string().url().nullable().optional(),
  image_48: z.string().url().nullable().optional(),
  image_512: z.string().url().nullable().optional(),
  image_72: z.string().url().nullable().optional(),
  image_original: z.string().url().nullable().optional(),
  is_app_user: z.boolean().optional(),
  is_custom_image: z.boolean().optional(),
  is_restricted: z.boolean().nullable().optional(),
  is_ultra_restricted: z.boolean().nullable().optional(),
  last_avatar_image_hash: z.string().optional(),
  last_name: z.string().nullable().optional(),
  memberships_count: z.number().int().optional(),
  name: z.string().nullable().optional(),
  phone: z.string(),
  pronouns: z.string().optional(),
  real_name: z.string(),
  real_name_normalized: z.string(),
  skype: z.string(),
  status_default_emoji: z.string().optional(),
  status_default_text: z.string().optional(),
  status_default_text_canonical: z.string().nullable().optional(),
  status_emoji: z.string(),
  status_expiration: z.number().int().optional(),
  status_text: z.string(),
  status_text_canonical: z.string().nullable().optional(),
  team: defs_workspace_idSchema.optional(),
  title: z.string(),
  updated: z.number().int().optional(),
  user_id: z.string().optional(),
  username: z.string().nullable().optional(),
})
export type objs_user_profile = z.infer<typeof objs_user_profileSchema>

export const defs_enterprise_idSchema = z.string().regex(new RegExp("^[E][A-Z0-9]{8,}$"))
export type defs_enterprise_id = z.infer<typeof defs_enterprise_idSchema>

export const defs_enterprise_nameSchema = z.string()
export type defs_enterprise_name = z.infer<typeof defs_enterprise_nameSchema>

export const defs_enterprise_user_idSchema = z.string().regex(new RegExp("^[WU][A-Z0-9]{8,}$"))
export type defs_enterprise_user_id = z.infer<typeof defs_enterprise_user_idSchema>

export const defs_teamSchema = z.string().regex(new RegExp("^[T][A-Z0-9]{2,}$"))
export type defs_team = z.infer<typeof defs_teamSchema>

export const objs_enterprise_userSchema = z.object({
  enterprise_id: defs_enterprise_idSchema,
  enterprise_name: defs_enterprise_nameSchema,
  id: defs_enterprise_user_idSchema,
  is_admin: z.boolean(),
  is_owner: z.boolean(),
  teams: z.array(defs_teamSchema),
})
export type objs_enterprise_user = z.infer<typeof objs_enterprise_userSchema>

export const defs_user_idSchema = z.string().regex(new RegExp("^[UW][A-Z0-9]{2,}$"))
export type defs_user_id = z.infer<typeof defs_user_idSchema>

export const objs_team_profile_field_optionSchema = z.object({
  is_custom: z.boolean().nullable().optional(),
  is_multiple_entry: z.boolean().nullable().optional(),
  is_protected: z.boolean().nullable().optional(),
  is_scim: z.boolean().nullable().optional(),
})
export type objs_team_profile_field_option = z.infer<typeof objs_team_profile_field_optionSchema>

export const objs_team_profile_fieldSchema = z.object({
  field_name: z.string().nullable().optional(),
  hint: z.string(),
  id: z.string().regex(new RegExp("^X[a-zA-Z0-9]{9,}$")),
  is_hidden: z.boolean().optional(),
  label: z.string(),
  options: objs_team_profile_field_optionSchema.nullable().optional(),
  ordering: z.number(),
  possible_values: z.array(z.string()).nullable().optional(),
  type: z.enum(["text", "date", "link", "mailto", "options_list", "user"]),
})
export type objs_team_profile_field = z.infer<typeof objs_team_profile_fieldSchema>

export const objs_userSchema = z.union([z.object({
  color: z.string().regex(new RegExp("^[a-fA-F0-9]{6}$")).optional(),
  deleted: z.boolean().optional(),
  enterprise_user: objs_enterprise_userSchema.optional(),
  has_2fa: z.boolean().optional(),
  id: defs_user_idSchema,
  is_admin: z.boolean().optional(),
  is_app_user: z.boolean(),
  is_bot: z.boolean(),
  is_external: z.boolean().optional(),
  is_forgotten: z.boolean().optional(),
  is_invited_user: z.boolean().optional(),
  is_owner: z.boolean().optional(),
  is_primary_owner: z.boolean().optional(),
  is_restricted: z.boolean().optional(),
  is_stranger: z.boolean().optional(),
  is_ultra_restricted: z.boolean().optional(),
  locale: z.string().optional(),
  name: z.string(),
  presence: z.string().optional(),
  profile: objs_user_profileSchema,
  real_name: z.string().optional(),
  team: defs_workspace_idSchema.optional(),
  team_id: defs_workspace_idSchema.optional(),
  team_profile: z.object({
    fields: z.array(objs_team_profile_fieldSchema).min(1),
  }).optional(),
  two_factor_type: z.string().optional(),
  tz: z.string().nullable().optional(),
  tz_label: z.string().optional(),
  tz_offset: z.number().optional(),
  updated: z.number(),
}), z.object({
  color: z.string().regex(new RegExp("^([a-fA-F0-9]{6})?$")).optional().describe("refercing to bug: https://jira.tinyspeck.com/browse/EVALUE-1559"),
  deleted: z.boolean().optional(),
  enterprise_user: objs_enterprise_userSchema.optional(),
  has_2fa: z.boolean().optional(),
  id: defs_user_idSchema,
  is_admin: z.boolean().optional(),
  is_app_user: z.boolean(),
  is_bot: z.boolean(),
  is_external: z.boolean().optional(),
  is_forgotten: z.boolean().optional(),
  is_owner: z.boolean().optional(),
  is_primary_owner: z.boolean().optional(),
  is_restricted: z.boolean().optional(),
  is_stranger: z.boolean().optional(),
  is_ultra_restricted: z.boolean().optional(),
  locale: z.string().optional(),
  name: z.string(),
  presence: z.string().optional(),
  profile: objs_user_profileSchema,
  real_name: z.string().optional(),
  team_id: defs_workspace_idSchema.optional(),
  team_profile: z.object({
    fields: z.array(objs_team_profile_fieldSchema).min(1),
  }).optional(),
  teams: z.array(defs_workspace_idSchema).min(1).optional(),
  two_factor_type: z.string().optional(),
  tz: z.string().nullable().optional(),
  tz_label: z.string().optional(),
  tz_offset: z.number().optional(),
  updated: z.number(),
})]).meta({ id: 'objs_user' })
export type objs_user = z.infer<typeof objs_userSchema>

export const objs_external_org_migrationsSchema = z.object({
  current: z.array(z.object({
    date_started: z.number().int(),
    team_id: z.string(),
  })),
  date_updated: z.number().int(),
})
export type objs_external_org_migrations = z.infer<typeof objs_external_org_migrationsSchema>

export const objs_iconSchema = z.object({
  image_102: z.string().optional(),
  image_132: z.string().optional(),
  image_230: z.string().optional(),
  image_34: z.string().optional(),
  image_44: z.string().optional(),
  image_68: z.string().optional(),
  image_88: z.string().optional(),
  image_default: z.boolean().optional(),
})
export type objs_icon = z.infer<typeof objs_iconSchema>

export const objs_primary_ownerSchema = z.object({
  email: z.string(),
  id: z.string(),
})
export type objs_primary_owner = z.infer<typeof objs_primary_ownerSchema>

export const objs_teamSchema = z.object({
  archived: z.boolean().optional(),
  avatar_base_url: z.string().url().optional(),
  created: z.number().int().optional(),
  date_create: z.number().int().optional(),
  deleted: z.boolean().optional(),
  description: z.string().nullable().optional(),
  discoverable: z.string().nullable().optional(),
  domain: z.string(),
  email_domain: z.string(),
  enterprise_id: defs_enterprise_idSchema.optional(),
  enterprise_name: defs_enterprise_nameSchema.optional(),
  external_org_migrations: objs_external_org_migrationsSchema.optional(),
  has_compliance_export: z.boolean().optional(),
  icon: objs_iconSchema,
  id: defs_workspace_idSchema,
  is_assigned: z.boolean().optional(),
  is_enterprise: z.number().int().optional(),
  is_over_storage_limit: z.boolean().optional(),
  limit_ts: z.number().int().optional(),
  locale: z.string().optional(),
  messages_count: z.number().int().optional(),
  msg_edit_window_mins: z.number().int().optional(),
  name: z.string(),
  over_integrations_limit: z.boolean().optional(),
  over_storage_limit: z.boolean().optional(),
  pay_prod_cur: z.string().optional(),
  plan: z.enum(["", "std", "plus", "compliance", "enterprise"]).optional(),
  primary_owner: objs_primary_ownerSchema.optional(),
  sso_provider: z.object({
    label: z.string().optional(),
    name: z.string().optional(),
    type: z.string().optional(),
  }).optional(),
})
export type objs_team = z.infer<typeof objs_teamSchema>

export const defs_channel_idSchema = z.string().regex(new RegExp("^[C][A-Z0-9]{2,}$"))
export type defs_channel_id = z.infer<typeof defs_channel_idSchema>

export const defs_group_idSchema = z.string().regex(new RegExp("^[G][A-Z0-9]{8,}$"))
export type defs_group_id = z.infer<typeof defs_group_idSchema>

export const objs_reactionSchema = z.object({
  count: z.number().int(),
  name: z.string(),
  users: z.array(defs_user_idSchema),
})
export type objs_reaction = z.infer<typeof objs_reactionSchema>

export const blocksSchema = z.array(z.object({
  type: z.string(),
})).describe("This is a very loose definition, in the future, we'll populate this with deeper schema in this definition namespace.")
export type blocks = z.infer<typeof blocksSchema>

export const defs_app_idSchema = z.string().regex(new RegExp("^A[A-Z0-9]{1,}$"))
export type defs_app_id = z.infer<typeof defs_app_idSchema>

export const objs_bot_profileSchema = z.object({
  app_id: defs_app_idSchema,
  deleted: z.boolean(),
  icons: z.object({
    image_36: z.string().url(),
    image_48: z.string().url(),
    image_72: z.string().url(),
  }),
  id: defs_bot_idSchema,
  name: z.string(),
  team_id: defs_teamSchema,
  updated: z.number().int(),
})
export type objs_bot_profile = z.infer<typeof objs_bot_profileSchema>

export const defs_comment_idSchema = z.string().regex(new RegExp("^Fc[A-Z0-9]{8,}$"))
export type defs_comment_id = z.infer<typeof defs_comment_idSchema>

export const defs_pinned_infoSchema = z.object({})
export type defs_pinned_info = z.infer<typeof defs_pinned_infoSchema>

export const defs_channelSchema = z.string().regex(new RegExp("^[CGD][A-Z0-9]{8,}$"))
export type defs_channel = z.infer<typeof defs_channelSchema>

export const objs_commentSchema = z.object({
  comment: z.string(),
  created: z.number().int(),
  id: defs_comment_idSchema,
  is_intro: z.boolean(),
  is_starred: z.boolean().optional(),
  num_stars: z.number().int().optional(),
  pinned_info: defs_pinned_infoSchema.optional(),
  pinned_to: z.array(defs_channelSchema).optional(),
  reactions: z.array(objs_reactionSchema).optional(),
  timestamp: z.number().int(),
  user: defs_user_idSchema,
})
export type objs_comment = z.infer<typeof objs_commentSchema>

export const defs_file_idSchema = z.string().regex(new RegExp("^[F][A-Z0-9]{8,}$"))
export type defs_file_id = z.infer<typeof defs_file_idSchema>

export const defs_dm_idSchema = z.string().regex(new RegExp("^[D][A-Z0-9]{8,}$"))
export type defs_dm_id = z.infer<typeof defs_dm_idSchema>

export const objs_fileSchema = z.object({
  channels: z.array(defs_channel_idSchema).optional(),
  comments_count: z.number().int().optional(),
  created: z.number().int().optional(),
  date_delete: z.number().int().optional(),
  display_as_bot: z.boolean().optional(),
  editable: z.boolean().optional(),
  editor: defs_user_idSchema.optional(),
  external_id: z.string().optional(),
  external_type: z.string().optional(),
  external_url: z.string().url().optional(),
  filetype: z.string().optional(),
  groups: z.array(defs_group_idSchema).optional(),
  has_rich_preview: z.boolean().optional(),
  id: defs_file_idSchema.optional(),
  image_exif_rotation: z.number().int().optional(),
  ims: z.array(defs_dm_idSchema).optional(),
  is_external: z.boolean().optional(),
  is_public: z.boolean().optional(),
  is_starred: z.boolean().optional(),
  is_tombstoned: z.boolean().optional(),
  last_editor: defs_user_idSchema.optional(),
  mimetype: z.string().optional(),
  mode: z.string().optional(),
  name: z.string().optional(),
  non_owner_editable: z.boolean().optional(),
  num_stars: z.number().int().optional(),
  original_h: z.number().int().optional(),
  original_w: z.number().int().optional(),
  permalink: z.string().url().optional(),
  permalink_public: z.string().url().optional(),
  pinned_info: defs_pinned_infoSchema.optional(),
  pinned_to: z.array(defs_channelSchema).optional(),
  pretty_type: z.string().optional(),
  preview: z.string().optional(),
  public_url_shared: z.boolean().optional(),
  reactions: z.array(objs_reactionSchema).optional(),
  shares: z.object({
    private: z.json().optional(),
    public: z.json().optional(),
  }).optional(),
  size: z.number().int().optional(),
  source_team: defs_teamSchema.optional(),
  state: z.string().optional(),
  thumb_1024: z.string().url().optional(),
  thumb_1024_h: z.number().int().optional(),
  thumb_1024_w: z.number().int().optional(),
  thumb_160: z.string().url().optional(),
  thumb_360: z.string().url().optional(),
  thumb_360_h: z.number().int().optional(),
  thumb_360_w: z.number().int().optional(),
  thumb_480: z.string().url().optional(),
  thumb_480_h: z.number().int().optional(),
  thumb_480_w: z.number().int().optional(),
  thumb_64: z.string().url().optional(),
  thumb_720: z.string().url().optional(),
  thumb_720_h: z.number().int().optional(),
  thumb_720_w: z.number().int().optional(),
  thumb_80: z.string().url().optional(),
  thumb_800: z.string().url().optional(),
  thumb_800_h: z.number().int().optional(),
  thumb_800_w: z.number().int().optional(),
  thumb_960: z.string().url().optional(),
  thumb_960_h: z.number().int().optional(),
  thumb_960_w: z.number().int().optional(),
  thumb_tiny: z.string().optional(),
  timestamp: z.number().int().optional(),
  title: z.string().optional(),
  updated: z.number().int().optional(),
  url_private: z.string().url().optional(),
  url_private_download: z.string().url().optional(),
  user: z.string().optional(),
  user_team: defs_teamSchema.optional(),
  username: z.string().optional(),
}).meta({ id: 'objs_file' })
export type objs_file = z.infer<typeof objs_fileSchema>

export const defs_tsSchema = z.string().regex(new RegExp("^\\d{10}\\.\\d{6}$"))
export type defs_ts = z.infer<typeof defs_tsSchema>

export const objs_messageSchema = z.object({
  attachments: z.array(z.object({
    fallback: z.string().optional(),
    id: z.number().int(),
    image_bytes: z.number().int().optional(),
    image_height: z.number().int().optional(),
    image_url: z.string().optional(),
    image_width: z.number().int().optional(),
  })).min(1).optional(),
  blocks: blocksSchema.optional().describe("This is a very loose definition, in the future, we'll populate this with deeper schema in this definition namespace."),
  bot_id: defs_bot_idSchema.nullable().optional(),
  bot_profile: objs_bot_profileSchema.optional(),
  client_msg_id: z.string().optional(),
  comment: objs_commentSchema.optional(),
  display_as_bot: z.boolean().optional(),
  file: objs_fileSchema.optional(),
  files: z.array(objs_fileSchema).min(1).optional(),
  icons: z.object({
    emoji: z.string().optional(),
    image_64: z.string().url().optional(),
  }).optional(),
  inviter: defs_user_idSchema.optional(),
  is_delayed_message: z.boolean().optional(),
  is_intro: z.boolean().optional(),
  is_starred: z.boolean().optional(),
  last_read: defs_tsSchema.optional(),
  latest_reply: defs_tsSchema.optional(),
  name: z.string().optional(),
  old_name: z.string().optional(),
  parent_user_id: defs_user_idSchema.optional(),
  permalink: z.string().url().optional(),
  pinned_to: z.array(defs_channelSchema).optional(),
  purpose: z.string().optional(),
  reactions: z.array(objs_reactionSchema).optional(),
  reply_count: z.number().int().optional(),
  reply_users: z.array(defs_user_idSchema).min(1).optional(),
  reply_users_count: z.number().int().optional(),
  source_team: defs_workspace_idSchema.optional(),
  subscribed: z.boolean().optional(),
  subtype: z.string().optional(),
  team: defs_workspace_idSchema.optional(),
  text: z.string(),
  thread_ts: defs_tsSchema.optional(),
  topic: z.string().optional(),
  ts: defs_tsSchema,
  type: z.string(),
  unread_count: z.number().int().optional(),
  upload: z.boolean().optional(),
  user: defs_user_idSchema.optional(),
  user_profile: objs_user_profile_shortSchema.optional(),
  user_team: defs_workspace_idSchema.optional(),
  username: z.string().optional(),
}).meta({ id: 'objs_message' })
export type objs_message = z.infer<typeof objs_messageSchema>

export const defs_channel_nameSchema = z.string()
export type defs_channel_name = z.infer<typeof defs_channel_nameSchema>

export const defs_topic_purpose_creatorSchema = z.string().regex(new RegExp("^[UW][A-Z0-9]{8,}$|^$"))
export type defs_topic_purpose_creator = z.infer<typeof defs_topic_purpose_creatorSchema>

const _objs_conversationSchema = z.union([z.object({
  accepted_user: defs_user_idSchema.optional(),
  connected_team_ids: z.array(defs_workspace_idSchema).min(0).optional(),
  conversation_host_id: defs_workspace_idSchema.optional(),
  created: z.number().int(),
  creator: defs_user_idSchema,
  display_counts: z.object({
    display_counts: z.number().int(),
    guest_counts: z.number().int(),
  }).optional(),
  enterprise_id: defs_enterprise_idSchema.optional(),
  has_pins: z.boolean().optional(),
  id: defs_channelSchema,
  internal_team_ids: z.array(defs_teamSchema).min(0).optional(),
  is_archived: z.boolean(),
  is_channel: z.boolean(),
  is_ext_shared: z.boolean().optional(),
  is_frozen: z.boolean().optional(),
  is_general: z.boolean(),
  is_global_shared: z.boolean().optional(),
  is_group: z.boolean(),
  is_im: z.boolean(),
  is_member: z.boolean().optional(),
  is_moved: z.number().int().optional(),
  is_mpim: z.literal(false),
  is_non_threadable: z.boolean().optional(),
  is_open: z.boolean().optional(),
  is_org_default: z.boolean().optional(),
  is_org_mandatory: z.boolean().optional(),
  is_org_shared: z.boolean(),
  is_pending_ext_shared: z.boolean().optional(),
  is_private: z.boolean(),
  is_read_only: z.boolean().optional(),
  is_shared: z.boolean(),
  is_starred: z.boolean().optional(),
  is_thread_only: z.boolean().optional(),
  last_read: defs_tsSchema.optional(),
  latest: objs_messageSchema.nullable().optional(),
  members: z.array(defs_user_idSchema).min(0).optional(),
  name: z.string(),
  name_normalized: z.string(),
  num_members: z.number().int().optional(),
  parent_conversation: defs_channelSchema.nullable().optional(),
  pending_connected_team_ids: z.array(defs_teamSchema).min(0).optional(),
  pending_shared: z.array(defs_teamSchema).min(0).optional(),
  pin_count: z.number().int().optional(),
  previous_names: z.array(defs_channel_nameSchema).min(0).optional(),
  priority: z.number().optional(),
  purpose: z.object({
    creator: defs_topic_purpose_creatorSchema,
    last_set: z.number().int(),
    value: z.string(),
  }),
  shared_team_ids: z.array(defs_teamSchema).min(0).optional(),
  shares: z.array(z.object({
    accepted_user: defs_user_idSchema.optional(),
    is_active: z.boolean(),
    team: objs_teamSchema,
    user: defs_user_idSchema,
  })).min(0).optional(),
  timezone_count: z.number().int().optional(),
  topic: z.object({
    creator: defs_topic_purpose_creatorSchema,
    last_set: z.number().int(),
    value: z.string(),
  }),
  unlinked: z.number().int().optional(),
  unread_count: z.number().int().optional(),
  unread_count_display: z.number().int().optional(),
  use_case: z.string().optional(),
  user: defs_user_idSchema.optional(),
  version: z.number().int().optional(),
}), z.object({
  accepted_user: defs_user_idSchema.optional(),
  connected_team_ids: z.array(defs_teamSchema).min(0).optional(),
  conversation_host_id: defs_workspace_idSchema.optional(),
  created: z.number().int(),
  creator: defs_user_idSchema,
  display_counts: z.object({
    display_counts: z.number().int(),
    guest_counts: z.number().int(),
  }).optional(),
  id: defs_channelSchema,
  internal_team_ids: z.array(defs_teamSchema).min(0).optional(),
  is_archived: z.boolean(),
  is_channel: z.boolean(),
  is_ext_shared: z.boolean().optional(),
  is_frozen: z.boolean().optional(),
  is_general: z.boolean(),
  is_group: z.boolean(),
  is_im: z.boolean(),
  is_member: z.boolean().optional(),
  is_moved: z.number().int().optional(),
  is_mpim: z.literal(true),
  is_non_threadable: z.boolean().optional(),
  is_open: z.boolean().optional(),
  is_org_shared: z.boolean(),
  is_pending_ext_shared: z.boolean().optional(),
  is_private: z.boolean(),
  is_read_only: z.boolean().optional(),
  is_shared: z.boolean(),
  is_starred: z.boolean().optional(),
  is_thread_only: z.boolean().optional(),
  last_read: defs_tsSchema.optional(),
  latest: objs_messageSchema.nullable().optional(),
  members: z.array(defs_user_idSchema).min(0).optional(),
  name: z.string(),
  name_normalized: z.string(),
  num_members: z.number().int().optional(),
  parent_conversation: defs_channelSchema.nullable().optional(),
  pending_connected_team_ids: z.array(defs_teamSchema).min(0).optional(),
  pending_shared: z.array(defs_teamSchema).min(0).optional(),
  pin_count: z.number().int().optional(),
  previous_names: z.array(defs_channel_nameSchema).min(0).optional(),
  priority: z.number().optional(),
  purpose: z.object({
    creator: defs_topic_purpose_creatorSchema,
    last_set: z.number().int(),
    value: z.string(),
  }),
  shared_team_ids: z.array(defs_teamSchema).min(0).optional(),
  shares: z.array(z.object({
    accepted_user: defs_user_idSchema.optional(),
    is_active: z.boolean(),
    team: objs_teamSchema,
    user: defs_user_idSchema,
  })).min(0).optional(),
  timezone_count: z.number().int().optional(),
  topic: z.object({
    creator: defs_topic_purpose_creatorSchema,
    last_set: z.number().int(),
    value: z.string(),
  }),
  unlinked: z.number().int().optional(),
  unread_count: z.number().int().optional(),
  unread_count_display: z.number().int().optional(),
  user: defs_user_idSchema.optional(),
  version: z.number().int().optional(),
}), z.object({
  created: z.number().int(),
  has_pins: z.boolean().optional(),
  id: defs_dm_idSchema,
  is_archived: z.boolean().optional(),
  is_ext_shared: z.boolean().optional(),
  is_frozen: z.boolean().optional(),
  is_im: z.boolean(),
  is_open: z.boolean().optional(),
  is_org_shared: z.boolean(),
  is_shared: z.boolean().optional(),
  is_starred: z.boolean().optional(),
  is_user_deleted: z.boolean().optional(),
  last_read: defs_tsSchema.optional(),
  latest: objs_messageSchema.nullable().optional(),
  parent_conversation: defs_channelSchema.nullable().optional(),
  pin_count: z.number().int().optional(),
  priority: z.number(),
  shares: z.array(z.object({
    date_create: z.number().int(),
    id: defs_teamSchema,
    is_active: z.boolean(),
    name: z.string(),
    team: objs_teamSchema,
  })).min(0).optional(),
  unread_count: z.number().int().optional(),
  unread_count_display: z.number().int().optional(),
  user: defs_user_idSchema,
  version: z.number().int().optional(),
})]).meta({ id: 'objs_conversation' })

export const objs_conversationSchema: z.ZodType<any> = _objs_conversationSchema
export type objs_conversation = z.infer<typeof objs_conversationSchema>
