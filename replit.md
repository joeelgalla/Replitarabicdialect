# Arabic Dialect Learner

A web-based Arabic dialect learning app focused on fast, low-friction vocabulary lookup and cross-dialect comparison.

## Overview

This app enables users to paste Arabic text, highlight any word or sentence, and immediately:
- Understand its meaning and pronunciation
- See which dialect(s) it belongs to
- Explore deeper cross-dialect comparisons
- Save words for future review

## Tech Stack

- **Frontend**: React with TypeScript, Vite, TailwindCSS, Shadcn UI components
- **Backend**: Express.js with in-memory storage
- **Routing**: Wouter for client-side routing
- **Data Fetching**: TanStack Query (React Query v5)

## Project Structure

```
client/
├── src/
│   ├── components/
│   │   ├── ui/           # Shadcn UI components
│   │   ├── context-selector.tsx    # Dialect context pills
│   │   ├── dialect-badge.tsx       # Dialect badges with colors
│   │   ├── quick-card.tsx          # Quick analysis popup
│   │   ├── deep-analysis-panel.tsx # Detailed analysis side panel
│   │   ├── saved-words-list.tsx    # Saved vocabulary list
│   │   ├── text-input-area.tsx     # Arabic text input with selection
│   │   └── theme-toggle.tsx        # Light/dark mode toggle
│   ├── pages/
│   │   ├── home.tsx      # Main page
│   │   └── not-found.tsx # 404 page
│   ├── hooks/
│   ├── lib/
│   ├── App.tsx
│   └── index.css
server/
├── index.ts              # Express server setup
├── routes.ts             # API routes
├── storage.ts            # In-memory storage + analysis logic
└── vite.ts               # Vite dev server integration
shared/
└── schema.ts             # Shared TypeScript types and Zod schemas
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/analyze/quick | Quick word analysis (romanization, meaning, dialects) |
| POST | /api/analyze/deep | Deep analysis with dialect comparison table |
| GET | /api/saved-words | Get all saved words |
| POST | /api/saved-words | Save a word to vocabulary list |
| DELETE | /api/saved-words/:id | Remove a saved word |

## Key Features

### Context System
- **Auto**: Infers dialect from text
- **Quran**: Classical Arabic bias
- **MSA**: Modern Standard Arabic
- **Egyptian**: Egyptian dialect
- **Levantine**: Syrian/Lebanese/Jordanian dialect

### Quick Card (Stage 1)
Fast popup showing:
- Arabic word as pasted
- Romanized pronunciation
- Primary English meaning
- Detected dialect badges

### Deep Analysis (Stage 2)
On-demand panel with:
- Dialect comparison table (Quranic, MSA, Egyptian, Levantine)
- Spelling, pronunciation, meaning for each
- Tashkeel analysis
- Usage notes

### Saved Words
- Save words from quick or deep view
- Track lookup frequency
- Remove words from list

## Design System

- **Fonts**: Inter (UI), Noto Sans Arabic (Arabic text)
- **Theme**: Light/dark mode support
- **Colors**: Blue primary (#0ea5e9), semantic dialect colors
- **Spacing**: Tailwind units (2, 3, 4, 6, 8, 12, 16)

## Development

```bash
npm run dev  # Start development server on port 5000
```

## Performance

- Quick Card: Optimized for <300ms perceived latency
- Caching: Previously analyzed words are cached
- Non-blocking: Deep analysis loads asynchronously

## User Preferences

- Context preference persists during session
- Theme preference saved to localStorage
- Saved words persist during session (in-memory)
