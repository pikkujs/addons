# @pikku/addon-todoist

Todoist integration for Pikku.

## Use it

```bash
bun add @pikku/addon-todoist
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'todoist', package: '@pikku/addon-todoist' })
```

## Variables

- `TODOIST_BASE_URL` — The base URL for the Todoist API.

## Credentials

Each user connects their own.

- `todoist` — Todoist integration for Pikku.

## Functions

- `closeTask` — Closes a task. Regular tasks are marked complete and moved to history, along with their subtasks. Tasks with recurring due dates will be scheduled to their next occurrence. A successful response has 204 No Content status and an empty body.
- `createComment` — Creates a new comment on a project or task and returns it as a JSON object. Note that one of task_id or project_id arguments is required. A successful response has 200 OK status and application/json Content-Type.
- `createPersonalLabel` — Creates a new personal label and returns its object as JSON. A successful response has 200 OK status and application/json Content-Type.
- `createProject` — Creates a new project and returns it as a JSON object. A successful response has 200 OK status and application/json Content-Type.
- `createSection` — Creates a new section and returns it as a JSON object. A successful response has 200 OK status and application/json Content-Type.
- `createTask` — Creates a new task and returns it as a JSON object.
- `deleteComment` — Deletes a comment. A successful response has 204 No Content status and an empty body.
- `deletePersonalLabel` — Deletes a personal label, all instances of the label will be removed from tasks. A successful response has 204 No Content status and an empty body.
- `deleteProject` — Deletes a project. A successful response has 204 No Content status and an empty body.
- `deleteSection` — Deletes a section. A successful response has 204 No Content status and an empty body.
- `deleteTask` — Deletes a task. A successful response has 204 No Content status and an empty body.
- `getActiveTask` — Returns a single active (non-completed) task by ID as a JSON object. A successful response has 200 OK status and application/json Content-Type.
- `getActiveTasks` — Returns a JSON-encoded array containing all active tasks. A successful response has 200 OK status and application/json Content-Type.
- `getAllCollaborators` — Returns JSON-encoded array containing all collaborators of a shared project. A successful response has 200 OK status and application/json Content-Type.
- `getAllComments` — Returns a JSON-encoded array of all comments for a given task_id or project_id. Note that one of task_id or project_id arguments is required. A successful response has 200 OK status and application/json Content-Type.
- `getAllPersonalLabels` — Returns a JSON-encoded array containing all user labels. A successful response has 200 OK status and application/json Content-Type.
- `getAllProjects` — Returns JSON-encoded array containing all user projects. A successful response has 200 OK status and application/json Content-Type.
- `getAllSections` — Returns a JSON array of all sections. A successful response has 200 OK status and application/json Content-Type.
- `getComment` — Returns a single comment as a JSON object. A successful response has 200 OK status and application/json Content-Type.
- `getPersonalLabel` — Returns a personal label by ID. A successful response has 200 OK status and application/json Content-Type.
- `getProject` — Returns a JSON object containing a project object related to the given ID. A successful response has 200 OK status and application/json Content-Type.
- `getSingleSection` — Returns a single section as a JSON object. A successful response has 200 OK status and application/json Content-Type.
- `reopenTask` — Reopens a task. Any ancestor items or sections will also be marked as uncomplete and restored from history. The reinstated items and sections will appear at the end of the list within their parent, after any previously active items. A successful response has 204 No Content status...
- `updateComment` — Updates a comment and returns it as a JSON object. A successful response has 200 OK status and application/json Content-Type.
- `updatePersonalLabel` — Returns the updated label. A successful response has 200 OK status and application/json Content-Type.
- `updateProject` — Returns a JSON object containing the updated project object. A successful response has 200 OK status and application/json Content-Type.
- `updateSection` — Returns the updated section as a JSON object. A successful response has 200 OK status and application/json Content-Type.
- `updateTask` — Updates a specified task and returns it as a JSON object.
