# Frame Studio

**Creative workspace for reviewing, annotating, and approving campaign assets — all in one place.**

Frame Studio replaces scattered chat threads, folders, and screenshots with a single pipeline: upload an asset, get pinned feedback, resolve it, approve it, ship it.

## Overview

Built for design, 3D, and creative production teams running multi-asset campaigns. Every project tracks its own assets, versions, and approval status, so anyone on the team can see exactly what's blocking a launch at a glance.

## Screenshots

**Dashboard** — overview of active projects, items needing attention, and team activity.

<img width="2944" height="1800" alt="Dashboard" src="https://github.com/user-attachments/assets/acf75b96-24ac-41c6-b3e9-045fe05d8f77" />

**Project view** — asset library with version tags and status breakdown.

<img width="2968" height="2444" alt="Project" src="https://github.com/user-attachments/assets/be552c3e-6d65-4473-8776-50b2ee4e84a9" />

**Reviewer** — pinned annotations and the approve / request changes workflow.

<img width="3182" height="1800" alt="Reviewer" src="https://github.com/user-attachments/assets/43946df6-d743-48df-a591-0e3065a00732" />

## Features

- **Dashboard** — Overview of active projects, items that need your attention, and a live team activity feed.
- **Project workspaces** — Each project (e.g. a seasonal campaign) tracks due dates, team members, and a full status breakdown: Draft, In Review, Changes Requested, Ready for Review, Approved.
- **Versioned asset library** — Assets are tagged by category (Web, Social, Packaging, Product Photography, etc.) and tracked by version (v2.1, v3.2...).
- **Visual annotations** — Reviewers pin comments directly on the asset itself, see open vs. resolved feedback, and mark items resolved inline.
- **Approval workflow** — One click to Approve or Request Changes moves an asset to its next state.
- **Activity feed** — Chronological log of uploads, approvals, and change requests across the whole team.

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router) + TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/) + [lucide-react](https://lucide.dev/)
<!-- add your DB / auth / storage layer here once decided -->

## Getting Started

```bash
git clone https://github.com/Gxbito/Frame-Studio.git
cd Frame-Studio
npm install
npm run dev
```

App runs at `http://localhost:3000`.

## Project Status

🚧 **In active development.** Core flows — dashboard, project view, asset review, and annotations — are functional. More features are on the way.

## License

_TBD_
