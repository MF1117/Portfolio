# malakye's portfolio

Hey, I'm malakye ([MF1117](https://github.com/MF1117)). I build small tools and I'm working through the AWS cloud stack. I like automating things that probably didn't need automating.

**Live site:** https://mf1117.github.io/Portfolio/

## What's on it

- A little desktop-style page with an animated cherry-tree wallpaper
- My projects: a Discord cheese bot and two Minecraft mods (Auto Axe Swap, Totem Hover)
- My 14 AWS certificates
- Day/night, seasons, wind, lofi music and a fake terminal (type `help`)

## Updating it

Everything I change lives in `config.js`: my bio, projects, certificates and music. Edit it, commit, push, and the site updates by itself.

## How it deploys

Pushing to `main` runs a GitHub Action. It checks the site for mistakes, and if everything's fine it publishes to GitHub Pages. If something's broken it stops, so the live site stays working.
