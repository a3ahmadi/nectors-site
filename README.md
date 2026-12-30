# Nectors

[Open the GitHub Pages preview](https://a3ahmadi.github.io/nectors-site/)

Static HTML, CSS and JavaScript. Serve the repository root over localhost or HTTPS. No build step or external packages are required.

## Try the demo

1. Join with an X username. Open Settings to change the display name.
2. Select **Set Tweet**, paste a link such as `https://x.com/username/status/123456789`, and submit.
3. Use **Settings → Switch account** to join with another username in the same browser.
4. Choose **Done**. **No** keeps the post visible. **Yes** hides it for the current username.

## Data

`demo.js` stores the current username in session storage and keeps profiles, posts and completion records in local storage. Anyone using the same browser profile can switch usernames. The preview checks the URL format only. It does not verify X accounts, tweets or engagement.

For Django integration, replace the storage functions with API calls, await the responses in `app.js`, and determine the current user from the authenticated server session.
