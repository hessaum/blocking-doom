# Blocking Doom

A browser extension (Chrome, Brave, Edge) that hides other people's content on instagram.com and threads.com. Your posts, messages, notifications and settings stay.

## Install

1. Open `brave://extensions` (Chrome: `chrome://extensions`) and switch on **Developer mode**.
2. Press **Load unpacked** and choose the `extension` folder. Leave it where it is from then on: the browser finds the extension, and its saved username, by that path.
3. Open Instagram or Threads signed in. It finds your username by itself; if not, click its toolbar button and type it in.

## What shows

| | |
|---|---|
| Shown | your profile, posts, reels and stories, comments and replies under them, messages and everything in them, notifications, settings |
| Hidden | feed, stories, Explore, Reels, search and their menu icons, saved, liked, tagged and reposted posts, posts on other people's profiles |
| One at a time | a post opened from a message, a notification or a reply to you: that post and its comments, nothing after it |

Hidden videos are paused. The sites still download the first few posts in the background.

## How it works

`rules.js` decides by address; `page.js` applies it and draws the panel; the two CSS files hide. Anything not recognised on a feed-like address stays hidden. Nothing is sent anywhere; the username is kept in the browser's extension storage.

## Develop

`npm install`, then `npm test` (stand-in for the signed-in sites) and `npm run live` (the real sites, signed out). `BROWSER=/path/to/browser` picks another browser. After a change, press reload on the extensions page.
