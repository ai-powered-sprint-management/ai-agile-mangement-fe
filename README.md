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
- Future Retrieval-Augmented Generation (RAG) assistant interface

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
- Planning assistant dialog placeholder
- Team directory with:
  - Frontend Development
  - Backend Development
  - DevOps
  - AI / ML
- Team member names, roles, initials, and availability status
- Reusable dialogs for notifications, workspace information, settings, and member details
- Material UI theme, controls, and MUI X Charts combined with module-scoped CSS
- Centralized mock data and API paths in `src/data/appConfig.json`

## RAG Assistant: Planned Frontend Integration

RAG, or Retrieval-Augmented Generation, will allow the assistant to answer Agile planning questions using project-specific context instead of relying only on a general language model.

### Intended User Experience

The future frontend should provide an **AI Planning Assistant** with:

1. A chat or question input for queries such as:
   - “Which backlog stories are suitable for the next sprint?”
   - “Why was this story estimated at 8 points?”
   - “Summarize the risks in the current sprint.”
   - “Find previous stories similar to this requirement.”
2. Source references for retrieved project documents, stories, sprint reports, and historical decisions.
3. Context badges showing the project, sprint, and documents used for the answer.
4. Clear loading, empty, error, and unavailable states.
5. Feedback controls so a user can mark a recommendation useful or incorrect.
6. Human approval before applying an AI-generated plan, priority, or estimate.

### Suggested Frontend API Contract

The backend can later expose endpoints such as:

```text
POST /api/rag/query
POST /api/rag/feedback
GET  /api/rag/sources/{responseId}
POST /api/rag/ingestion/preview
GET  /api/rag/health
```

Suggested request shape:

```json
{
  "question": "Which stories are suitable for the next sprint?",
  "projectId": "NSP",
  "sprintId": "sprint-24",
  "conversationId": "optional-conversation-id"
}
```

Suggested response shape:

```json
{
  "answer": "The strongest candidates are NSP-241 and NSP-238...",
  "responseId": "rag-response-id",
  "confidence": "medium",
  "sources": [
    { "id": "source-1", "title": "Sprint 23 report", "type": "sprint_report" }
  ],
  "recommendations": [
    { "storyId": "NSP-241", "reason": "Fits remaining capacity and has high priority" }
  ]
}
```

The frontend implementation can be added later without changing the dashboard structure. The API base URL and related endpoint placeholders are already centralized in `src/data/appConfig.json`.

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
