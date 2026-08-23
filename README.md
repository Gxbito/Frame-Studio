# Frame Studio

**Creative workspace for reviewing, annotating, and approving campaign assets — all in one place.**

![Status](https://img.shields.io/badge/status-in--development-orange)

---

> **In progress**
>
> Frame Studio is an active personal project, currently in development. Core flows — dashboard, project workspaces, asset review and annotations — are functional, but the app is not yet deployed and some features are still being built. Expect frequent changes.

## Overview

Frame Studio is a creative workspace for design, 3D, and creative production teams running multi-asset campaigns. It replaces scattered chat threads, folders, and screenshots with a single pipeline: upload an asset, get pinned feedback, resolve it, approve it, ship it.

Every project tracks its own assets, versions, and approval status, so anyone on the team can see exactly what's blocking a launch at a glance.

## Screenshots

**Dashboard** — overview of active projects, items needing attention, and team activity.

<img width="2944" height="1800" alt="Dashboard" src="https://github.com/user-attachments/assets/7b9e043f-54d3-4708-a6b9-5ea9dfba9ab1" />

**Project view** — asset library with version tags and status breakdown.

<img width="2968" height="2444" alt="Project" src="https://github.com/user-attachments/assets/a96c1ec2-bac0-42b8-a136-1fc49aafd4bd" />

**Reviewer** — pinned annotations and the approve / request changes workflow.

<img width="3182" height="1800" alt="Reviewer" src="https://github.com/user-attachments/assets/a3ab27a2-6976-4d94-9477-fb5da1d6a1d2" />

## Main sections

- **Dashboard** — Needs-attention queue, overview stats, and recent team activity.
- **Projects** — Per-project workspace with assets, due dates, members, and status breakdown.
- **Reviewer** — Visual annotation view with pinned feedback and the approve / request changes workflow.

## Features

- **Dashboard** — Overview of active projects, items that need your attention, and a live team activity feed.
- **Project workspaces** — Each project tracks due dates, team members, and a full status breakdown: Draft, In Review, Changes Requested, Ready for Review, Approved.
- **Versioned asset library** — Assets are tagged by category (Web, Social, Packaging, Product Photography, etc.) and tracked by version (v2.1, v3.2...).
- **Visual annotations** — Reviewers pin comments directly on the asset itself, see open vs. resolved feedback, and mark items resolved inline.
- **Approval workflow** — One click to Approve or Request Changes moves an asset to its next state.
- **Activity feed** — Chronological log of uploads, approvals, and change requests across the whole team.

## Tech stack

### Core

- Next.js (App Router)
- TypeScript

### UI and components

- Tailwind CSS
- shadcn/ui
- lucide-react

### Development

- ESLint
- Git
- GitHub

## Project structure

```
Frame-Studio/
├── src/
│   ├── app/
│   ├── components/
│   │   └── ui/
│   ├── features/
│   │   └── projects/
│   │       └── components/
│   ├── lib/
│   │   └── utils.ts
│   └── types/
│
├── components.json
├── next.config.ts
├── package.json
├── postcss.config.mjs
└── tsconfig.json
```

> Ajustá este árbol si tu estructura real difiere — lo armé en base a lo que se ve en tus capturas, no en base al repo completo.

## Running locally

### Requirements

- Node.js
- npm
- Git

### Installation

Clone the repository:

```
git clone https://github.com/Gxbito/Frame-Studio.git
```

Enter the project directory:

```
cd Frame-Studio
```

Install the dependencies:

```
npm install
```

Start the development server:

```
npm run dev
```

Open the local URL displayed in the terminal.

## Available scripts

| Command         | Description                            |
| --------------- | --------------------------------------- |
| `npm run dev`   | Starts the Next.js development server   |
| `npm run build` | Creates an optimized production build   |
| `npm run start` | Serves the production build             |
| `npm run lint`  | Runs ESLint across the project          |

## Project status

Frame Studio is under active development. Core flows (dashboard, project view, asset review, and annotations) are working end to end. Not yet deployed — a live demo link will be added here once it's live.

## Author

### Gabriel Martinez

Frontend Developer focused on building responsive, accessible and visually polished web interfaces.

- [Portfolio](https://www.gabydev.dev/)
- [GitHub](https://github.com/Gxbito)
- [LinkedIn](https://www.linkedin.com/in/gabriel-martinez-4713a629b)

---

Personal project — actively evolving.
