# Optional full-song Spotify player

The current playlist's official 30-second previews use a native audio element. The laptop volume slider controls this audio directly, including mute. It needs no Spotify account or application configuration. Closing the music window retains the same audio element; returning to the room does not reload it.

Full tracks use Spotify's Web Playback SDK and require an eligible Spotify Premium listener and a configured application. Application access rules still apply to visitors; configuring a personal application does not grant every recruiter streaming access.

1. Create or select an app in [Spotify Developer Dashboard](https://developer.spotify.com/dashboard). Enable Web Playback SDK and Web API access as available to the app.
2. Register this exact redirect URI for the existing local server: `http://127.0.0.1:7500/spotify-callback`. For deployment, register `https://YOUR-DOMAIN/spotify-callback` separately.
3. Add `SPOTIFY_CLIENT_ID=YOUR_PUBLIC_CLIENT_ID` to `site/.env.local`. No Client Secret is needed for the player. Local environment files are ignored by Git and excluded from deployment. Set the same environment variable in the hosting settings when deployed.
4. Restart the local server, refresh the portfolio, open Soothing Music and select **Connect Spotify Premium · control song volume**. Complete sign-in in the popup, then press Play.

The slider calls the connected player's `setVolume()` with a value from 0 to 1. Muting sets the actual gain to zero rather than pausing the song. Disconnect returns to the native previews. Tokens are held in the listener's browser memory; they are not stored in local storage, included in the site document, or logged. Authentication uses authorization code with PKCE, and the callback validates origin, popup source and request state. Refreshing requires a new connection.

If the app is not configured, the connection button is hidden and the preview player continues to work. Full playback cannot be enabled for visitors without meeting Spotify's account, application and browser requirements.

References: [Web Playback SDK](https://developer.spotify.com/documentation/web-playback-sdk/reference), [authorization code with PKCE](https://developer.spotify.com/documentation/web-api/tutorials/code-pkce-flow), [application access tiers](https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers).
