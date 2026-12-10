import { useState } from 'react';
import { Clipboard, History, Save, Sparkles } from 'lucide-react';
import Markdown from 'react-markdown';
import { DataState, Notice, PageTitle, Panel } from './components.jsx';
import { prettyDate, send, useApi } from './api.js';
const agents = {
  manager: 'AI Project Manager',
  planner: 'AI Task Planner',
  resource: 'AI Resource Manager',
  risk: 'AI Risk Analyst',
  docs: 'AI Documentation Agent',
  report: 'AI Report Generator',
  developer: 'AI Developer Assistant',
};
export function AIWorkspace({ user, readonly }) {
  const dev = user.role === 'DEVELOPER';
  const status = useApi('ai/status'),
    projects = useApi('projects?limit=200'),
    conversations = useApi('ai/conversations');
  const [agent, setAgent] = useState(dev ? 'developer' : 'manager'),
    [project, setProject] = useState(''),
    [prompt, setPrompt] = useState('');
  const [conversation, setConversation] = useState(null),
    [result, setResult] = useState(null),
    [historyId, setHistoryId] = useState(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [last, setLast] = useState(null);
  const [editTitle, setEditTitle] = useState(''),
    [editBody, setEditBody] = useState('');
  const history = useApi(historyId ? 'ai/conversations/' + historyId : null);
  const reset = () => {
    setConversation(null);
    setHistoryId(null);
    setResult(null);
    setError('');
    setLast(null);
  };
  async function generate(input) {
    setBusy(true);
    setError('');
    setMessage('');
    setLast(input);
    try {
      const data = await send('ai/generate', 'POST', input);
      setResult(data);
      setConversation(data.conversation_id);
      setHistoryId(data.conversation_id);
      history.refresh();
      conversations.refresh();
      setEditBody(data.answer.markdown || '');
      setEditTitle('');
      setPrompt('');
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  async function save(kind) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (kind === 'save') {
        await send('ai/messages/' + result.message_id + '/save', 'POST', {});
        setMessage('Answer saved.');
      } else {
        const { count } = await send(
          'ai/messages/' + result.message_id + '/import',
          'POST',
          kind === 'documents'
            ? { kind, title: editTitle, body: editBody }
            : { kind },
        );
        setMessage(count + ' record' + (count === 1 ? '' : 's') + ' imported.');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        title={dev ? 'AI Developer Assistant' : 'AI Intelligence'}
        subtitle="Gemini-powered assistance with your authorized project context."
        art="ai-intelligence-core"
      />
      <Notice>{status.error || error}</Notice>
      <Notice kind="success">{message}</Notice>
      {status.data?.available === false && (
        <Notice kind="info">
          Gemini is unavailable. An administrator can configure a server-side
          API key and Flash model.
        </Notice>
      )}
      <div className="ai-grid">
        <div>
          <Panel title="New request">
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                generate({
                  agent,
                  project_id: Number(project),
                  prompt,
                  ...(conversation ? { conversation_id: conversation } : {}),
                });
              }}
            >
              {!dev && (
                <label>
                  Assistant
                  <select
                    value={agent}
                    onChange={(e) => {
                      setAgent(e.target.value);
                      reset();
                    }}
                  >
                    {Object.entries(agents).map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Project
                <select
                  value={project}
                  onChange={(e) => {
                    setProject(e.target.value);
                    reset();
                  }}
                  required
                >
                  <option value="">Select project</option>
                  {projects.data?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Prompt
                <textarea
                  rows="5"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the outcome you want. Include any constraints or relevant details."
                  maxLength={4500}
                  minLength={5}
                  required
                />
              </label>
              <div className="report-actions">
                <button
                  className="button primary"
                  disabled={busy || readonly || !status.data?.available}
                >
                  <Sparkles size={17} />
                  {busy ? 'Working…' : 'Generate response'}
                </button>
                {last && error && (
                  <button
                    type="button"
                    className="button outline"
                    disabled={busy || readonly}
                    onClick={() => generate(last)}
                  >
                    Retry
                  </button>
                )}
              </div>
            </form>
          </Panel>
          {result && (
            <Panel title="Response preview">
              <div className="markdown">
                <Markdown>{result.answer.summary}</Markdown>
              </div>
              <p>Risk assessment: {result.answer.risk}</p>
              {['evidence', 'findings', 'actions'].map(
                (key) =>
                  result.answer[key].length > 0 && (
                    <div key={key}>
                      <h3>
                        {key === 'evidence'
                          ? 'Observed evidence'
                          : key === 'findings'
                            ? 'AI findings'
                            : 'Suggested actions'}
                      </h3>
                      <ul>
                        {result.answer[key].map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ),
              )}
              {result.answer.markdown && (
                <div className="markdown">
                  <Markdown>{result.answer.markdown}</Markdown>
                </div>
              )}
              {result.answer.tasks.map((task, index) => (
                <article className="comment" key={index}>
                  <strong>{task.title}</strong> · {task.hours}h ·{' '}
                  {task.priority}
                  <p>{task.description}</p>
                </article>
              ))}
              {result.answer.milestones.map((milestone, index) => (
                <article className="comment" key={index}>
                  <strong>{milestone.title}</strong> · Day {milestone.days} ·
                  Weight {milestone.weight}
                </article>
              ))}
              <div className="report-actions">
                <button
                  className="button outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        JSON.stringify(result.answer, null, 2),
                      );
                      setMessage('Response copied.');
                    } catch {
                      setError('Clipboard access is unavailable.');
                    }
                  }}
                >
                  <Clipboard size={15} /> Copy
                </button>
                <button
                  className="button outline"
                  disabled={busy || readonly}
                  onClick={() => save('save')}
                >
                  <Save size={15} /> Save output
                </button>
                {!dev &&
                  agent === 'planner' &&
                  Boolean(result.answer.tasks.length) && (
                    <button
                      className="button primary"
                      disabled={busy || readonly}
                      onClick={() => save('tasks')}
                    >
                      Import tasks
                    </button>
                  )}
                {!dev &&
                  agent === 'manager' &&
                  Boolean(result.answer.milestones.length) && (
                    <button
                      className="button primary"
                      disabled={busy || readonly}
                      onClick={() => save('milestones')}
                    >
                      Import milestones
                    </button>
                  )}
              </div>
              {!dev && agent === 'docs' && result.answer.markdown && (
                <form
                  className="form-grid detail-section"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save('documents');
                  }}
                >
                  <label>
                    Document title
                    <input
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                  </label>
                  <label>
                    Edit Markdown
                    <textarea
                      rows="6"
                      required
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                    />
                  </label>
                  <button
                    className="button primary"
                    disabled={busy || readonly}
                  >
                    Save document
                  </button>
                </form>
              )}
            </Panel>
          )}
        </div>
        <div>
          <Panel title="Conversations">
            <DataState resource={conversations} empty="No conversations yet.">
              {(rows) =>
                rows.map((row) => (
                  <button
                    key={row.id}
                    className="conversation"
                    onClick={() => {
                      setHistoryId(row.id);
                      setConversation(row.id);
                      setAgent(row.agent);
                      setProject(String(row.project_id));
                      setResult(null);
                      setLast(null);
                    }}
                  >
                    <History size={17} />
                    <span>
                      <strong>{agents[row.agent]}</strong>
                      <small>
                        {row.project} · {prettyDate(row.updated_at)}
                      </small>
                    </span>
                  </button>
                ))
              }
            </DataState>
            {conversation && (
              <button className="button outline" onClick={reset}>
                Start new conversation
              </button>
            )}
          </Panel>
          {historyId && (
            <Panel title="Conversation history">
              <DataState resource={history}>
                {(rows) =>
                  rows.map((row) => (
                    <article className="comment" key={row.id}>
                      <strong>{row.role === 'user' ? 'You' : 'Gemini'}</strong>
                      <p>{row.content.prompt || row.content.summary}</p>
                      {row.role === 'assistant' && (
                        <button
                          className="inline"
                          onClick={() => {
                            setResult({
                              message_id: row.id,
                              answer: row.content,
                            });
                            setEditBody(row.content.markdown || '');
                          }}
                        >
                          View full response
                        </button>
                      )}
                    </article>
                  ))
                }
              </DataState>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
