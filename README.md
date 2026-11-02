# Orbit: AI-Powered Agile Sprint Management

Orbit is the React frontend prototype for the dissertation project **AI-Powered Agile Sprint Management and Intelligent Sprint Planning Assistant**.

The application combines conventional Agile project management workflows with AI-assisted decision support. It is designed to help Scrum teams manage projects, backlog items, sprints, team capacity, and sprint reporting while keeping final decisions with human users.

## Dissertation Alignment

The frontend supports the following dissertation objectives and functional areas:

- Project and workspace management
- User authentication with a future SSO integration point
- Product backlog and user story management
- Sprint progress and capacity monitoring
- Team directory for frontend, backend, DevOps, and AI/ML roles
- AI-assisted story point estimation interface
- AI-assisted story priority recommendation interface
- Intelligent sprint planning interface
- Sprint analytics and velocity visualization
- AI-generated sprint summary interface
- Project-grounded Retrieval-Augmented Generation (RAG) assistant

The application is a decision-support system. AI recommendations are intended to support discussion and planning; Scrum Masters, project managers, and developers remain responsible for final decisions.

## Current Frontend Features

- Database-backed login through the FastAPI backend
- Development personas:
  - `tester` / `tester123` (`Sprint Tester`, Tester)
  - `suraj` / `1234` (`Suraj Maurya`, Admin)
- Authenticated profile information in the header
- Logout action with persisted browser session state
- Header dropdown for switching the displayed persona across all seeded team members
- Dummy SSO button ready for future identity-provider integration
- Sprint overview dashboard
- Sprint progress, capacity, confidence, and velocity views
- Story search and priority filtering
- Create-story dialog with local state
- Planning assistant dialog with source-grounded answers from the backend
- Requirements planner for Word `.docx` uploads, target delivery dates, proposed stories, capacity estimates, and reviewed backlog creation
- Team directory with:
  - Frontend Development
  - Backend Development
  - DevOps
  - AI / ML
- Team member names, roles, initials, and availability status
- Reusable dialogs for notifications, workspace information, settings, and member details
- Material UI theme, controls, and MUI X Charts combined with module-scoped CSS
- Centralized mock data and API paths in `src/data/appConfig.json`

## AI Planning and Requirements Planner

The planning assistant sends questions to the backend RAG endpoint and displays the generated answer. The Requirements planner accepts a Word business requirements document, a target completion date, and a sprint length; it shows proposed stories and a team/resource estimate before the user approves stories for the backlog.

The AI provider key belongs only in the backend `.env`. The backend sends requirement text and planning questions to the configured OpenAI-compatible provider. See the backend README for provider configuration, assumptions, and limitations.

The planner's estimate currently uses latest sprint capacity and member `Available` / `In a sprint` statuses. It does not account for individual allocation, holidays, leave, task dependencies, or historical velocity variance.

## Project Structure

```text
src/
├── App.jsx                         # Auth gate and application shell
├── App.module.css                  # Dashboard layout styling
├── main.jsx                        # React and Material UI entry point
├── theme.js                        # Material UI theme
├── index.css                       # Global styles and design tokens
├── data/
│   └── appConfig.json              # Mock data, credentials, and API paths
├── components/
│   ├── ActionDialog.jsx            # Reusable dialogs
│   ├── Icon.jsx                    # Lucide icon registry
│   ├── MetricCard.jsx
│   ├── Sidebar.jsx
│   ├── StoryTable.jsx
│   ├── SummaryCard.jsx
│   └── VelocityCard.jsx
├── features/
│   ├── auth/
│   │   └── pages/
│   │       ├── LoginPage.jsx
│   │       └── LoginPage.module.css
│   └── team/
│       ├── TeamDirectory.jsx
│       └── TeamDirectory.module.css
└── assets/
```

## Technology Stack

- React 19
- Vite
- Material UI
- MUI X Charts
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

Start the backend first, then sign in with either development account:

```text
User ID: tester
Password: tester123
```

The header shows the authenticated profile. The member selector changes the displayed working persona for UI testing; it does not change the logged-in account.

## Available Scripts

```bash
npm run dev       # Start the Vite development server
npm run build     # Create a production build
npm run preview   # Preview the production build locally
npm run lint      # Run ESLint
```

## API Integration

The frontend loads stories and teams from the FastAPI service after login. The default API URL is `http://localhost:8000/api`; override it with `VITE_API_URL` in a frontend `.env` file.

The remaining local JSON values provide fallback dashboard content and visual configuration. The current workflow is:

1. Login through `POST /api/auth/login`.
2. Load stories through `GET /api/stories`.
3. Load team members through `GET /api/teams`.
4. Create stories through `POST /api/stories`.
5. Preserve loading, error, empty, and permission states as more endpoints are connected.

Current endpoint placeholders:

```json
{
  "baseUrl": "http://localhost:8000/api",
  "project": "/projects/current",
  "sprint": "/sprints/current",
  "stories": "/stories",
  "summary": "/ai/sprint-summary",
  "planning": "/ai/sprint-plan"
}
```

## Academic and Technical Boundaries

This frontend demonstrates the feasibility of AI-assisted Agile planning. It does not claim autonomous project management or guaranteed prediction accuracy. The quality of story estimates, priority recommendations, sprint summaries, and future RAG answers will depend on the quality, size, relevance, and freshness of the historical project data supplied to the backend services.

Future evaluation should consider recommendation usefulness, estimation error, priority agreement with human reviewers, sprint-planning efficiency, answer grounding, citation quality, and user trust.

## Validation

The frontend currently passes:

```bash
npm run lint
npm run build
```
