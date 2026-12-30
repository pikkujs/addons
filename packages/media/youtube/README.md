# @pikku/addon-youtube

YouTube integration for Pikku.

## Use it

```bash
bun add @pikku/addon-youtube
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'youtube', package: '@pikku/addon-youtube' })
```

## Secrets

- `YOUTUBE_OAUTH_APP` — OAuth2 app client id and secret for YouTube. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Variables

- `YOUTUBE_BASE_URL` — The base URL for the YouTube API.

## Credentials

Each user connects their own.

- `youtube` — Connects a Google account so this app can use YouTube. Needs an OAuth client ID and secret from a Google Cloud project. [Where to get it](https://console.cloud.google.com/apis/credentials).

## Shared credentials

Connected once for the whole app.

- `youtubeWebhookSecret` — The hub.secret given when subscribing to the channel feed.

## Functions

<details>
<summary>All 77 functions</summary>

- `youtubeAbuseReportsInsert` — Inserts a new resource into this collection.
- `youtubeActivitiesList` — Retrieves a list of resources, possibly filtered.
- `youtubeCaptionsDelete` — Deletes a resource.
- `youtubeCaptionsDownload` — Downloads a caption track.
- `youtubeCaptionsInsert` — Inserts a new resource into this collection.
- `youtubeCaptionsList` — Retrieves a list of resources, possibly filtered.
- `youtubeCaptionsUpdate` — Updates an existing resource.
- `youtubeChannelBannersInsert` — Inserts a new resource into this collection.
- `youtubeChannelSectionsDelete` — Deletes a resource.
- `youtubeChannelSectionsInsert` — Inserts a new resource into this collection.
- `youtubeChannelSectionsList` — Retrieves a list of resources, possibly filtered.
- `youtubeChannelSectionsUpdate` — Updates an existing resource.
- `youtubeChannelsList` — Retrieves a list of resources, possibly filtered.
- `youtubeChannelsUpdate` — Updates an existing resource.
- `youtubeCommentThreadsInsert` — Inserts a new resource into this collection.
- `youtubeCommentThreadsList` — Retrieves a list of resources, possibly filtered.
- `youtubeCommentsDelete` — Deletes a resource.
- `youtubeCommentsInsert` — Inserts a new resource into this collection.
- `youtubeCommentsList` — Retrieves a list of resources, possibly filtered.
- `youtubeCommentsMarkAsSpam` — Expresses the caller's opinion that one or more comments should be flagged as spam.
- `youtubeCommentsSetModerationStatus` — Sets the moderation status of one or more comments.
- `youtubeCommentsUpdate` — Updates an existing resource.
- `youtubeI18nLanguagesList` — Retrieves a list of resources, possibly filtered.
- `youtubeI18nRegionsList` — Retrieves a list of resources, possibly filtered.
- `youtubeLiveBroadcastsBind` — Bind a broadcast to a stream.
- `youtubeLiveBroadcastsDelete` — Delete a given broadcast.
- `youtubeLiveBroadcastsInsertCuepoint` — Insert cuepoints in a broadcast.
- `youtubeLiveBroadcastsInsert` — Inserts a new stream for the authenticated user.
- `youtubeLiveBroadcastsList` — Retrieve the list of broadcasts associated with the given channel.
- `youtubeLiveBroadcastsTransition` — Transition a broadcast to a given status.
- `youtubeLiveBroadcastsUpdate` — Updates an existing broadcast for the authenticated user.
- `youtubeLiveChatBansDelete` — Deletes a chat ban.
- `youtubeLiveChatBansInsert` — Inserts a new resource into this collection.
- `youtubeLiveChatMessagesDelete` — Deletes a chat message.
- `youtubeLiveChatMessagesInsert` — Inserts a new resource into this collection.
- `youtubeLiveChatMessagesList` — Retrieves a list of resources, possibly filtered.
- `youtubeLiveChatModeratorsDelete` — Deletes a chat moderator.
- `youtubeLiveChatModeratorsInsert` — Inserts a new resource into this collection.
- `youtubeLiveChatModeratorsList` — Retrieves a list of resources, possibly filtered.
- `youtubeLiveStreamsDelete` — Deletes an existing stream for the authenticated user.
- `youtubeLiveStreamsInsert` — Inserts a new stream for the authenticated user.
- `youtubeLiveStreamsList` — Retrieve the list of streams associated with the given channel. --.
- `youtubeLiveStreamsUpdate` — Updates an existing stream for the authenticated user.
- `youtubeMembersList` — Retrieves a list of members that match the request criteria for a channel.
- `youtubeMembershipsLevelsList` — Retrieves a list of all pricing levels offered by a creator to the fans.
- `youtubePlaylistItemsDelete` — Deletes a resource.
- `youtubePlaylistItemsInsert` — Inserts a new resource into this collection.
- `youtubePlaylistItemsList` — Retrieves a list of resources, possibly filtered.
- `youtubePlaylistItemsUpdate` — Updates an existing resource.
- `youtubePlaylistsDelete` — Deletes a resource.
- `youtubePlaylistsInsert` — Inserts a new resource into this collection.
- `youtubePlaylistsList` — Retrieves a list of resources, possibly filtered.
- `youtubePlaylistsUpdate` — Updates an existing resource.
- `youtubeSearchList` — Retrieves a list of search resources.
- `youtubeSubscriptionsDelete` — Deletes a resource.
- `youtubeSubscriptionsInsert` — Inserts a new resource into this collection.
- `youtubeSubscriptionsList` — Retrieves a list of resources, possibly filtered.
- `youtubeSuperChatEventsList` — Retrieves a list of resources, possibly filtered.
- `youtubeTestsInsert` — POST method.
- `youtubeThirdPartyLinksDelete` — Deletes a resource.
- `youtubeThirdPartyLinksInsert` — Inserts a new resource into this collection.
- `youtubeThirdPartyLinksList` — Retrieves a list of resources, possibly filtered.
- `youtubeThirdPartyLinksUpdate` — Updates an existing resource.
- `youtubeThumbnailsSet` — As this is not an insert in a strict sense (it supports uploading/setting of a thumbnail for multiple videos, which doesn't result in creation of a single resource), I use a custom verb here.
- `youtubeVideoAbuseReportReasonsList` — Retrieves a list of resources, possibly filtered.
- `youtubeVideoCategoriesList` — Retrieves a list of resources, possibly filtered.
- `youtubeVideosDelete` — Deletes a resource.
- `youtubeVideosGetRating` — Retrieves the ratings that the authorized user gave to a list of specified videos.
- `youtubeVideosInsert` — Inserts a new resource into this collection.
- `youtubeVideosList` — Retrieves a list of resources, possibly filtered.
- `youtubeVideosRate` — Adds a like or dislike rating to a video or removes a rating from a video.
- `youtubeVideosReportAbuse` — Report abuse for a video.
- `youtubeVideosUpdate` — Updates an existing resource.
- `youtubeWatermarksSet` — Allows upload of watermark image and setting it for a channel.
- `youtubeWatermarksUnset` — Allows removal of channel watermark.
- `youtubeWebhookReceive` — Read a YouTube webhook into trigger events.
- `youtubeYoutubeV3UpdateCommentThreads` — Updates an existing resource.

</details>
