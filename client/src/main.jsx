import React, { lazy, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { request, send, useApi } from './api.js';
import { Landing, Login } from './public.jsx';
const Workspace = lazy(() =>
  import('./workspace.jsx').then((module) => ({ default: module.Workspace })),
);
import './styles.css';

function App() {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [theme, setTheme] = useState('dark');
  const demo = useApi('auth/demo');
  useEffect(() => {
    request('auth/me')
      .then((response) => setUser(response.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (user)
      request('settings')
        .then((response) => setTheme(response.data.theme))
        .catch(() => {});
    else setTheme('dark');
  }, [user]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return (
    <BrowserRouter>
      <Suspense
        fallback={<div className="full-loading">Loading workspace…</div>}
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route
            path="/login"
            element={
              loading ? (
                <div className="full-loading">Checking your session…</div>
              ) : (
                <Login user={user} setUser={setUser} />
              )
            }
          />
          <Route
            path="/workspace/*"
            element={
              loading ? (
                <div className="full-loading">Loading workspace…</div>
              ) : user ? (
                <Workspace
                  user={user}
                  readonly={demo.data?.readOnly}
                  theme={theme}
                  setTheme={setTheme}
                  onLogout={async () => {
                    await send('auth/logout', 'POST', {});
                    setUser(null);
                  }}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
createRoot(document.getElementById('root')).render(<App />);
