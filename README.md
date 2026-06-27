# Habit Quit App

A concept app for breaking habits like smoking, doomscrolling and sugar - built around one core idea: **different habits need different interventions**

Most habit-quitting apps treat every habit the same way: log a streak, show a breathing exercise when you have an urge and that's it. But a craving for cigarette and the urge to pick up your phone and scroll are not the same thing - one is a physiological spike that fades in minutes, the other is an autopilot habit triggered by boredom orexcitement of seeing a notification on the phone screen. Using the same "breath in, breathe out" intervention for both misses what's actually happening.

This app gives each habit type its own intervention "kit":

- **Smoking / Vaping / Alcohol** - true physiological craving. A guided breathing timer helps urge pass, followed by the user's own personal "why" and a concrete alternative action.
- **Sugar** - often confused with hunger. The app first asks "are you actually hungry?" and offers a real food substitute if so, or a short delay + alternative action if it's not genuine hunger.
- **Doomscrolling** - rarely a craving apike, usually autopilot. The app asks what triggered the urge to build self-awareness, then offers a concrete 2-minute redirect task - or if enabled, a negotitated scroll timer that checks in instead of locking the user out.

Other design choices worth noting:

- **No shame on relapse.** Slipping doesn't reset all progress - the current streak restarts, but total days quit and history stay visible, and the app logs what triggered the slip without judgemental language.
- **Negotiation over restriction.** For doomscrolling, users can opt into a "scroll with timer" mode rather than being blocked outright - apps that feel like a cage get uninstalled.
- **Personal "why".** Users write their own motivation during setup,which is shown back to them in the exact moment of urge.

## Status

This is a working prototype built as a single React component ('QuitApp.jsx'). State currently lives in-memory ( no backend or persistent storage yet), so progress resets on refresh. Built as a design and product exercise - see "Process" below.

## Process
This was built through an iterative design process with Claude ( Anthropic): I defined the problem, made the key product calls ( e.g. choosing negotiation over restriction for doomscrolling, splitting interventions by habit type instead of using one generic flow), and Claude implemented the React code based on that direction.

## Tech

-React ( functional components, hooks)
- No external UI libraries - custom styling
