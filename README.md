# 💸 ExpenseTracker FE (React)


<img width="3775" height="1959" alt="Screenshot 2025-09-18 204354" src="https://github.com/user-attachments/assets/095f8ac5-9d5a-4980-95bd-559ad4939362" />


The web app for **Ledgerly**, a personal expense tracker. It shows what is left to spend, where the money went and what
deserves a second look. It uses the [ExpenseTracker API](https://github.com/seannxh/ExpenseTrackerBE).

What the product does and how it all fits together:
[System design](https://github.com/seannxh/ExpenseTrackerBE/blob/main/docs/SYSTEM_DESIGN.md) (in the API repository).

The AI chat got **29 of 30** right on its test questions:
[Eval score](https://github.com/seannxh/ExpenseTrackerBE#eval-score) (in the API repository) says what they check and how far to trust it.

---
## Live demo

**[Open the demo](https://ledgerly-tracker-seven.vercel.app/demo)**, or sign in at
[ledgerly-tracker-seven.vercel.app](https://ledgerly-tracker-seven.vercel.app/login) with:

| Username | Password |
|---|---|
| `demo` | `ledgerly` |

It's the real app on sample data: six months of spending, budgets, goals, linked accounts, net worth, friends and
deals. The data lives in your browser tab, so change anything you like. Reloading starts it over.

---

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, Recharts, Vitest.

## Features

- Monthly overview: money left, pace against last month, spending by kind and category
- Record spending from a receipt photo, a bank or card CSV, a chat message or a form
- Monthly budgets with notices at 80% and when over
- An assistant that highlights the expenses behind each answer
- Bank import through Plaid, net worth with a daily history, savings goals
- A deals community, friends and private messages
- Email and Google sign-in, password reset, light and dark themes

## Getting started

```bash
npm install
cp .env.example .env   # set VITE_API_URL, ending in /api
npm run dev            # http://localhost:3000
```

Values starting with `VITE_` are visible to anyone who opens the site. Never put a secret such as an OpenAI key there; it belongs
on the API server.

| Command | Does |
|---|---|
| `npm run build` | Type-check and production build |
| `npm test` | Unit tests |
| `npm run lint` | ESLint |
| `npm run build:demo` | A demo with sample data that needs no server |

## Project layout

```
src/
  app/        routes, page frame, theme
  features/   one folder per feature, such as assistant, auth, bank, deals, expenses, overview, profile, social
  shared/     building blocks used by several features
  demo/       in-browser stand-in for the API
```

Import across folders with `@/`, for example `@/shared/ui`. Deployment is covered in [DEPLOY.md](DEPLOY.md).
