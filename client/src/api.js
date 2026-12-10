import { useCallback, useEffect, useState } from 'react';
export async function request(path, options = {}) {
  const response = await fetch('/api/' + path, {
    method: options.method || 'GET',
    credentials: 'same-origin',
    signal: options.signal,
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const payload = await response
    .json()
    .catch(() => ({ error: 'The server returned an unreadable response.' }));
  if (!response.ok)
    throw Object.assign(
      new Error(
        payload.details?.length
          ? payload.details
              .map((d) => [d.field, d.message].filter(Boolean).join(' — '))
              .join(' ')
          : payload.error || 'The request failed.',
      ),
      { status: response.status },
    );
  return payload;
}
export function useApi(path) {
  const [state, setState] = useState({
    data: null,
    error: '',
    loading: true,
    meta: null,
  });
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (!path) {
      setState({ data: null, error: '', loading: false, meta: null });
      return;
    }
    const controller = new AbortController();
    setState((previous) => ({ ...previous, error: '', loading: true }));
    request(path, { signal: controller.signal })
      .then(({ data, meta }) =>
        setState({ data, error: '', loading: false, meta }),
      )
      .catch((error) => {
        if (error.name !== 'AbortError')
          setState({
            data: null,
            error: error.message,
            loading: false,
            meta: null,
          });
      });
    return () => controller.abort();
  }, [path, revision]);
  return { ...state, refresh };
}
export const send = (path, method, body) =>
  request(path, { method, body }).then((response) => response.data);
export const prettyDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';
export const initials = (name) =>
  (name || '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
export const roles = {
  ADMIN: 'Administrator',
  PROJECT_LEAD: 'Project Lead',
  DEVELOPER: 'Developer',
};
export const demoAccounts = {
  ADMIN: 'admin@nexora.example',
  PROJECT_LEAD: 'lead@nexora.example',
  DEVELOPER: 'developer@nexora.example',
};
export const shortDate = (value) =>
  new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
