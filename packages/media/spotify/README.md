# @pikku/addon-spotify

Spotify integration for Pikku.

## Use it

```bash
bun add @pikku/addon-spotify
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'spotify', package: '@pikku/addon-spotify' })
```

## Secrets

- `SPOTIFY_OAUTH_APP` — OAuth2 app client id and secret for Spotify.

## Variables

- `SPOTIFY_BASE_URL` — The base URL for the Spotify API.

## Credentials

Each user connects their own.

- `spotify` — Spotify integration for Pikku.

## Functions

<details>
<summary>All 88 functions</summary>

- `addToQueue` — Add an item to the end of the user's current playback queue.
- `addTracksToPlaylist` — Add one or more items to a user's playlist.
- `changePlaylistDetails` — Change a playlist's name and public/private state. (The user must, of course, own the playlist.).
- `checkCurrentUserFollows` — Check to see if the current user is following one or more artists or other Spotify users.
- `checkIfUserFollowsPlaylist` — Check to see if one or more Spotify users are following a specified playlist.
- `checkUsersSavedAlbums` — Check if one or more albums is already saved in the current Spotify user's 'Your Music' library.
- `checkUsersSavedAudiobooks` — Check if one or more audiobooks are already saved in the current Spotify user's library.
- `checkUsersSavedEpisodes` — Check if one or more episodes is already saved in the current Spotify user's 'Your Episodes' library.
- `checkUsersSavedShows` — Check if one or more shows is already saved in the current Spotify user's library.
- `checkUsersSavedTracks` — Check if one or more tracks is already saved in the current Spotify user's 'Your Music' library.
- `createPlaylist` — Create a playlist for a Spotify user. (The playlist will be empty until you [add tracks](/documentation/web-api/reference/#/operations/add-tracks-to-playlist).).
- `followArtistsUsers` — Add the current user as a follower of one or more artists or other Spotify users.
- `followPlaylist` — Add the current user as a follower of a playlist.
- `getACategoriesPlaylists` — Get a list of Spotify playlists tagged with a particular category.
- `getACategory` — Get a single category used to tag items in Spotify (on, for example, the Spotify player’s “Browse” tab).
- `getAChapter` — Get Spotify catalog information for a single chapter.<br /> **Note: Chapters are only available for the US, UK, Ireland, New Zealand and Australia markets.**.
- `getAListOfCurrentUsersPlaylists` — Get a list of the playlists owned or followed by the current Spotify user.
- `getAShow` — Get Spotify catalog information for a single show identified by its unique Spotify ID.
- `getAShowsEpisodes` — Get Spotify catalog information about an show’s episodes. Optional parameters can be used to limit the number of episodes returned.
- `getAUsersAvailableDevices` — Get information about a user’s available devices.
- `getAnAlbum` — Get Spotify catalog information for a single album.
- `getAnAlbumsTracks` — Get Spotify catalog information about an album’s tracks. Optional parameters can be used to limit the number of tracks returned.
- `getAnArtist` — Get Spotify catalog information for a single artist identified by their unique Spotify ID.
- `getAnArtistsAlbums` — Get Spotify catalog information about an artist's albums.
- `getAnArtistsRelatedArtists` — Get Spotify catalog information about artists similar to a given artist. Similarity is based on analysis of the Spotify community's [listening history](http://news.spotify.com/se/2010/02/03/related-artists/).
- `getAnArtistsTopTracks` — Get Spotify catalog information about an artist's top tracks by country.
- `getAnAudiobook` — Get Spotify catalog information for a single audiobook.<br /> **Note: Audiobooks are only available for the US, UK, Ireland, New Zealand and Australia markets.**.
- `getAnEpisode` — Get Spotify catalog information for a single episode identified by its unique Spotify ID.
- `getAudioFeatures` — Get audio feature information for a single track identified by its unique Spotify ID.
- `getAudiobookChapters` — Get Spotify catalog information about an audiobook's chapters.<br /> **Note: Audiobooks are only available for the US, UK, Ireland, New Zealand and Australia markets.**.
- `getAvailableMarkets` — Get the list of markets where Spotify is available.
- `getCategories` — Get a list of categories used to tag items in Spotify (on, for example, the Spotify player’s “Browse” tab).
- `getCurrentUsersProfile` — Get detailed profile information about the current user (including the current user's username).
- `getFeaturedPlaylists` — Get a list of Spotify featured playlists (shown, for example, on a Spotify player's 'Browse' tab).
- `getFollowed` — Get the current user's followed artists.
- `getInformationAboutTheUsersCurrentPlayback` — Get information about the user’s current playback state, including track or episode, progress, and active device.
- `getListUsersPlaylists` — Get a list of the playlists owned or followed by a Spotify user.
- `getMultipleAlbums` — Get Spotify catalog information for multiple albums identified by their Spotify IDs.
- `getMultipleArtists` — Get Spotify catalog information for several artists based on their Spotify IDs.
- `getMultipleAudiobooks` — Get Spotify catalog information for several audiobooks identified by their Spotify IDs.<br /> **Note: Audiobooks are only available for the US, UK, Ireland, New Zealand and Australia markets.**.
- `getMultipleEpisodes` — Get Spotify catalog information for several episodes based on their Spotify IDs.
- `getMultipleShows` — Get Spotify catalog information for several shows based on their Spotify IDs.
- `getNewReleases` — Get a list of new album releases featured in Spotify (shown, for example, on a Spotify player’s “Browse” tab).
- `getPlaylistCover` — Get the current image associated with a specific playlist.
- `getPlaylist` — Get a playlist owned by a Spotify user.
- `getPlaylistsTracks` — Get full details of the items of a playlist owned by a Spotify user.
- `getQueue` — Get the list of objects that make up the user's queue.
- `getRecentlyPlayed` — Get tracks from the current user's recently played tracks. _**Note**: Currently doesn't support podcast episodes._.
- `getRecommendationGenres` — Retrieve a list of available genres seed parameter values for [recommendations](/documentation/web-api/reference/#/operations/get-recommendations).
- `getRecommendations` — Recommendations are generated based on the available information for a given seed entity and matched against similar artists and tracks. If there is sufficient information about the provided seeds, a list of tracks will be returned together with pool size details. For artists and tracks that are very new or obscure there might not be enough data to generate a list of tracks.
- `getSeveralAudioFeatures` — Get audio features for multiple tracks based on their Spotify IDs.
- `getSeveralChapters` — Get Spotify catalog information for several chapters identified by their Spotify IDs.<br /> **Note: Chapters are only available for the US, UK, Ireland, New Zealand and Australia markets.**.
- `getSeveralTracks` — Get Spotify catalog information for multiple tracks based on their Spotify IDs.
- `getTheUsersCurrentlyPlayingTrack` — Get the object currently being played on the user's Spotify account.
- `getTrack` — Get Spotify catalog information for a single track identified by its unique Spotify ID.
- `getUsersProfile` — Get public profile information about a Spotify user.
- `getUsersSavedAlbums` — Get a list of the albums saved in the current Spotify user's 'Your Music' library.
- `getUsersSavedAudiobooks` — Get a list of the audiobooks saved in the current Spotify user's 'Your Music' library.
- `getUsersSavedEpisodes` — Get a list of the episodes saved in the current Spotify user's library.
- `getUsersSavedShows` — Get a list of shows saved in the current Spotify user's library. Optional parameters can be used to limit the number of shows returned.
- `getUsersSavedTracks` — Get a list of the songs saved in the current Spotify user's 'Your Music' library.
- `getUsersTopArtists` — Get the current user's top artists based on calculated affinity.
- `getUsersTopTracks` — Get the current user's top tracks based on calculated affinity.
- `pauseAUsersPlayback` — Pause playback on the user's account.
- `removeAlbumsUser` — Remove one or more albums from the current user's 'Your Music' library.
- `removeAudiobooksUser` — Remove one or more audiobooks from the Spotify user's library.
- `removeEpisodesUser` — Remove one or more episodes from the current user's library.
- `removeShowsUser` — Delete one or more shows from current Spotify user's library.
- `removeTracksPlaylist` — Remove one or more items from a user's playlist.
- `removeTracksUser` — Remove one or more tracks from the current user's 'Your Music' library.
- `reorderOrReplacePlaylistsTracks` — Either reorder or replace items in a playlist depending on the request's parameters. To reorder items, include `range_start`, `insert_before`, `range_length` and `snapshot_id` in the request's body. To replace items, include `uris` as either a query parameter or in the request's body. Replacing items in a playlist will overwrite its existing items. This operation can be used for replacing or clearing items in a playlist. <br/> **Note**: Replace and reorder are mutually exclusive operations which share the same endpoint, but have different parameters. These operations can't be applied together in a single request.
- `saveAlbumsUser` — Save one or more albums to the current user's 'Your Music' library.
- `saveAudiobooksUser` — Save one or more audiobooks to the current Spotify user's library.
- `saveEpisodesUser` — Save one or more episodes to the current user's library.
- `saveShowsUser` — Save one or more shows to current Spotify user's library.
- `saveTracksUser` — Save one or more tracks to the current user's 'Your Music' library.
- `search` — Get Spotify catalog information about albums, artists, playlists, tracks, shows, episodes or audiobooks that match a keyword string.<br /> **Note: Audiobooks are only available for the US, UK, Ireland, New Zealand and Australia markets.**.
- `seekToPositionInCurrentlyPlayingTrack` — Seeks to the given position in the user’s currently playing track.
- `setRepeatModeOnUsersPlayback` — Set the repeat mode for the user's playback. Options are repeat-track, repeat-context, and off.
- `setVolumeForUsersPlayback` — Set the volume for the user’s current playback device.
- `skipUsersPlaybackToNextTrack` — Skips to next track in the user’s queue.
- `skipUsersPlaybackToPreviousTrack` — Skips to previous track in the user’s queue.
- `startAUsersPlayback` — Start a new context or resume current playback on the user's active device.
- `toggleShuffleForUsersPlayback` — Toggle shuffle on or off for user’s playback.
- `transferAUsersPlayback` — Transfer playback to a new device and determine if it should start playing.
- `unfollowArtistsUsers` — Remove the current user as a follower of one or more artists or other Spotify users.
- `unfollowPlaylist` — Remove the current user as a follower of a playlist.
- `uploadCustomPlaylistCover` — Replace the image used to represent a specific playlist.

</details>
