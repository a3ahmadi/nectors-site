# Nectors

[Open the GitHub Pages preview](https://a3ahmadi.github.io/nectors-site/)

Static HTML, CSS and JavaScript. Serve the repository root over localhost or HTTPS. No build step or external packages are required.

## Try the demo

Enter an X username and select **Done → Sign up**. Use a test password unique to this demo. Change your display name under **Profile**. Use **Log out** to try a second account in the same browser profile.

Use **Set Tweet** to share a post link. Confirming a task awards 10 Nectors once per account. **Boost** spends 500 Nectors to pin a post and increases the completion reward to 30. **Points** shows your balance and history. **Leaderboard** ranks accounts by current balance.

## Data

The demo stores account profiles, salted password verifiers, tweets and activity locally in this browser. A tab session remembers the signed-in profile. Existing preview users can use **Sign up** with their original handle to keep their data. The preview checks link format and relies on users to confirm engagement.

For Django integration, replace the functions in `demo.js` with authenticated API requests. Use the server session for identity and process completions and boosts in database transactions.
