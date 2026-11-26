# Orbit: AI-Powered Agile Sprint Management

Orbit is the React frontend for the dissertation project **AI-Powered Agile Sprint Management and Intelligent Sprint Planning Assistant**. Authentication, project/sprint data, backlog stories, team directory, reports, and planning actions are loaded from the FastAPI backend.

The application combines conventional Agile project management workflows with AI-assisted decision support. It is designed to help Scrum teams manage projects, backlog items, sprints, team capacity, and sprint reporting while keeping final decisions with human users.

## Dissertation Alignment

The frontend supports the following dissertation objectives and functional areas:

- Project and workspace management
- Backend user authentication with a future SSO integration point
- Product backlog and user story management
- Sprint progress and capacity monitoring
- Project team directory based on the configured roster
- AI-proposed story estimates and priorities in requirements planning
- Intelligent sprint planning interface
- Sprint analytics and velocity visualization
- Live sprint summary derived from sprint stories and impediments
- Project-grounded Retrieval-Augmented Generation (RAG) assistant

The application is a decision-support system. AI recommendations are intended to support discussion and planning; Scrum Masters, project managers, and developers remain responsible for final decisions.

## Current Frontend Features

- Login page with working demo credentials:
  - User ID: `suraj`
  - Password: `1234`
- Dummy SSO button ready for future identity-provider integration
- Live sprint overview with progress, capacity, delivery confidence, sprint summary, impediments, and velocity calculations
- Project backlog search, priority filtering, editing, and server-side pagination
- Backlog status filtering and inline status updates
- Project switching from the workspace selector
- Create-story dialog that persists stories in the active sprint
- Project and sprint administration, sprint history, resource allocation, and story assignment
- Sprint impediment creation and resolution
- Sprint review and retrospective notes
- Cross-project team administration for administrators
- Requirements document upload, AI story proposal review, team-capacity estimate, and approval to save proposed stories to the backlog
- Project-grounded RAG questions with retrieved source excerpts
- Project-scoped team members, roles, initials, and availability loaded from the API
- Project-level reports with delivery, status, priority, and velocity summaries
- Reusable dialogs for notifications, workspace information, settings, and member details
- Material UI theme and controls combined with module-scoped CSS
- API base URL and presentation defaults in `src/data/appConfig.json`

## Project Knowledge Assistant

The sidebar assistant opens a project-scoped RAG query panel. Answers display the backend confidence value and retrieved source titles, excerpts, and relevance scores. RAG generation requires a configured backend AI provider; failures are shown in the UI.

Users can ask project-specific questions. The panel displays loading and error states, the returned answer and confidence, and source excerpts with relevance scores. It does not currently provide conversation history or answer feedback.

Conversation history and answer feedback are not implemented. The current query uses `POST /api/rag/query` with `question` and the selected project UUID.

The API base URL is configured in `src/data/appConfig.json` and can be overridden with `VITE_API_URL`.

## Project Structure

```text
src/
├── App.jsx                         # Auth gate and application shell
├── App.module.css                  # Dashboard layout styling
├── main.jsx                        # React and Material UI entry point
├── theme.js                        # Material UI theme
├── index.css                       # Global styles and design tokens
├── data/
│   └── appConfig.json              # API base URL and presentation configuration
├── components/
│   ├── ActionDialog.jsx            # Reusable dialogs
│   ├── Icon.jsx                    # Lucide icon registry
│   ├── MetricCard.jsx
│   ├── ProjectSprintBrowser.jsx
│   ├── ScrumCeremonyView.jsx
│   ├── Sidebar.jsx
│   ├── StoryTable.jsx
│   ├── SummaryCard.jsx
│   └── VelocityCard.jsx
├── features/
│   ├── auth/
│   │   └── pages/
│   │       ├── LoginPage.jsx
│   │       └── LoginPage.module.css
│   ├── backlog/
│   │   └── BacklogPage.jsx
│   ├── planning/
│   │   ├── PlanningDialog.jsx
│   │   └── RequirementsPlanner.jsx
│   ├── reports/
│   │   └── ReportsPage.jsx
│   ├── rag/
│   │   └── RagDialog.jsx
│   └── team/
│       ├── TeamDirectory.jsx
│       ├── TeamDirectory.module.css
│       └── TeamManagement.jsx
└── assets/
```

## Technology Stack

- React 19
- Vite
- Material UI
- Emotion for Material UI styling support
- Lucide React for icons
- CSS Modules for reusable component styling
- ESLint

## Getting Started

From the frontend project directory:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually:

```text
http://localhost:5173
```

Sign in with:

```text
User ID: suraj
Password: 1234
```

The credentials are checked by the backend, so the API and seeded database must be running. For local setup, first start PostgreSQL from `ai-agile-management-db`, then from `ai-agile-mangement-be` run `alembic upgrade head` and `python -m app.seed`, and start the API with `uvicorn app.main:app --reload --port 8000`. Configure `AI_API_KEY` and the provider settings in the backend `.env` to enable generated plans; without a configured provider, the UI displays the API error instead of showing a mock plan. Never place the provider key in the frontend.

To generate a plan, select **Plan with AI**, upload an authorized `.docx` requirements document, set the target date and sprint length, then generate and review the proposed stories and capacity estimate. Select the stories to keep and approve them to save them in the project backlog. The plan is a draft recommendation and stories are not automatically assigned to a sprint.

## Available Scripts

```bash
npm run dev       # Start the Vite development server
npm run build     # Create a production build
npm run preview   # Preview the production build locally
npm run lint      # Run ESLint
```

## API Integration

The app loads the signed-in user and current project, then uses the project, sprint, story, team, report, impediment, planning, and RAG APIs for its main workflows. The planning flow uploads requirements, displays generated suggestions, and saves only user-approved stories. The dashboard summary is a live calculation from sprint stories and impediments, not a generated language-model response. SSO and settings that have no corresponding backend workflow remain explicitly unavailable. `VITE_API_URL` can override the API base URL.

```text
GET  /api/projects/current
GET  /api/sprints/current
GET  /api/projects/{project_id}/sprints
GET  /api/projects/{project_id}/reports
GET  /api/projects/{project_id}/stories
GET  /api/teams
POST /api/stories
PUT  /api/stories/{story_id}
POST /api/projects/{project_id}/sprints
PUT  /api/sprints/{sprint_id}
POST /api/sprints/{sprint_id}/impediments
PUT  /api/impediments/{impediment_id}
POST /api/rag/query
POST /api/planning/from-document  # generate proposed stories and resource plan
POST /api/planning/stories        # save user-approved stories to the backlog
```

Dashboard metrics and charts are derived from persisted sprint, story, team, impediment, and report data; the app does not substitute mock values if an API request fails.

## Academic and Technical Boundaries

This frontend demonstrates the feasibility of AI-assisted Agile planning. It does not claim autonomous project management or guaranteed prediction accuracy. The quality of story estimates, priority recommendations, sprint summaries, and future RAG answers will depend on the quality, size, relevance, and freshness of the historical project data supplied to the backend services.

Future evaluation should consider recommendation usefulness, estimation error, priority agreement with human reviewers, sprint-planning efficiency, answer grounding, citation quality, and user trust.

## Validation

The frontend currently passes:

```bash
npm run lint
npm run build
```
