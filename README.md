# Orbit: AI-Powered Agile Sprint Management

Orbit is the React frontend for the dissertation project **AI-Powered Agile Sprint Management and Intelligent Sprint Planning Assistant**. The sprint dashboard is demo data; sign-in and the requirements-to-plan workflow use the FastAPI backend.

The application combines conventional Agile project management workflows with AI-assisted decision support. It is designed to help Scrum teams manage projects, backlog items, sprints, team capacity, and sprint reporting while keeping final decisions with human users.

## Dissertation Alignment

The frontend supports the following dissertation objectives and functional areas:

- Project and workspace management
- Backend user authentication with a future SSO integration point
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

- Login page with working demo credentials:
  - User ID: `suraj`
  - Password: `1234`
- Dummy SSO button ready for future identity-provider integration
- Sprint overview dashboard
- Sprint progress, capacity, confidence, and velocity views
- Story search and priority filtering
- Create-story dialog with local state
- Requirements document upload, AI story proposal review, team-capacity estimate, and approval to save proposed stories to the backlog
- Team directory with:
  - Frontend Development
  - Backend Development
  - DevOps
  - AI / ML
- Team member names, roles, initials, and availability status
- Reusable dialogs for notifications, workspace information, settings, and member details
- Material UI theme and controls combined with module-scoped CSS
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

RAG query UI integration is not yet implemented. The API base URL is configured in `src/data/appConfig.json` and can be overridden with `VITE_API_URL`.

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

## API Integration Status

The dashboard still uses local JSON data for its metrics, stories, and team view. The login calls `POST /api/auth/login` and loads the current project from the backend. The planning workflow calls:

```text
POST /api/planning/from-document  # generate proposed stories and resource plan
POST /api/planning/stories        # save user-approved stories to the backlog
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
