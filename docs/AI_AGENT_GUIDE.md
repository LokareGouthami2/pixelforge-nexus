# AI agent guide

Set `GEMINI_API_KEY` to a server-side Google Gemini API key and `GEMINI_MODEL` to an available Gemini Flash or Flash-Lite model that accepts structured JSON responses. The app remains usable when these values are absent. The AI page displays the configuration status, and provider failures appear when a request runs.

| Assistant | Purpose |
| --- | --- |
| AI Project Manager | Draft phases, resources, timeline and milestone candidates |
| AI Task Planner | Draft tasks with estimated hours, priorities, acceptance criteria and dependency suggestions in each description |
| AI Resource Manager | Suggest potential assignees using active staff skills and capacity |
| AI Risk Analyst | Explain project evidence, risks and suggested mitigations |
| AI Documentation Agent | Draft editable technical documentation in Markdown |
| AI Report Generator | Summarize scoped project data without changing database metrics |
| AI Developer Assistant | Explain tasks and suggest safe implementation, debugging and test strategies |

Choose an assistant and project and describe the desired output. For planning, include project duration, team size, stack and requirements. Review the output before choosing to copy, save or import it. Imported tasks start unassigned in the backlog. Imported milestones use relative dates. A lead or admin can edit documentation drafts before saving. Resource recommendations remain text suggestions.

The backend validates request and response structures, bounds context and token limits, applies a per-account request limit and treats project text and history as untrusted input. Gemini receives project data selected for the current role, so use an account and provider configuration appropriate to the organization’s data policy.
