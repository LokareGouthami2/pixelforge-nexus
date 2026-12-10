import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  Bug,
  ChartNoAxesCombined,
  ChevronRight,
  Code2,
  Columns3,
  Eye,
  EyeOff,
  GitBranch,
  Layers3,
  Menu,
  Shield,
  Sparkles,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { Art, Brand, Notice } from './components.jsx';
import { demoAccounts, roles, send, useApi } from './api.js';

const capabilities = [
  [
    Boxes,
    'Project management',
    'Manage scope, milestones, deadlines and project health in one place.',
  ],
  [
    Columns3,
    'Sprint planning',
    'Plan iterations, assign work and move tasks through a persistent Kanban board.',
  ],
  [
    Users,
    'Resource allocation',
    'Match skills to project needs and track capacity across the team.',
  ],
  [
    Bug,
    'Bug tracking',
    'Capture reproducible reports and follow fixes from triage through retesting.',
  ],
  [
    BookOpen,
    'Technical documentation',
    'Keep project knowledge searchable in a versioned Markdown library.',
  ],
  [
    ChartNoAxesCombined,
    'Engineering analytics',
    'Track delivery, workload and sprint performance from live project records.',
  ],
];
const portals = [
  [
    Shield,
    'Administrator',
    'Manage the organization, allocate resources and see the health of every project.',
  ],
  [
    Workflow,
    'Project Lead',
    'Plan sprints, keep delivery on schedule and review your team’s work.',
  ],
  [
    Code2,
    'Developer',
    'See assigned tasks, log work, report bugs and stay focused on the active sprint.',
  ],
];
const glimpses = {
  Projects: [
    Boxes,
    'Projects',
    'Follow delivery across the portfolio.',
    ['MediSync Cloud', 'FinEdge Analytics', 'ShopSphere Commerce'],
  ],
  Sprints: [
    Columns3,
    'Sprint planning',
    'Organize the work that moves delivery forward.',
    ['To Do', 'In Progress', 'Code Review'],
  ],
  Intelligence: [
    Sparkles,
    'AI intelligence',
    'Review the first draft before saving it to a project.',
    ['Project Manager', 'Risk Analyst', 'Documentation Agent'],
  ],
};
export function Landing() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('Projects');
  const demo = useApi('auth/demo');
  const [PreviewIcon, previewTitle, previewDescription, previewItems] =
    glimpses[tab];
  return (
    <div className="landing">
      <header className="public-header">
        <div className="wrap header-inner">
          <Brand />
          <button
            className="icon mobile-menu"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav aria-label="Main navigation" className={open ? 'nav-open' : ''}>
            <a href="#platform" onClick={() => setOpen(false)}>
              Platform
            </a>
            <a href="#roles" onClick={() => setOpen(false)}>
              Workspaces
            </a>
            <a href="#intelligence" onClick={() => setOpen(false)}>
              AI Intelligence
            </a>
          </nav>
          <Link className="button outline header-cta" to="/login">
            Sign in <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>
      <main>
        <section className="hero">
          <Art name="landing-studio" />
          <div className="hero-shade" />
          <div className="wrap hero-inner">
            <div className="hero-kicker">
              <Layers3 size={15} /> SOFTWARE ENGINEERING WORKSPACE
            </div>
            <h1>
              Build Better Software.
              <br />
              <em>Together.</em>
            </h1>
            <p>
              Manage projects, empower developers and transform ideas into
              successful software products with intelligent project management.
            </p>
            <div className="hero-actions">
              <Link className="button primary" to="/login">
                Explore Live Demo <ArrowRight size={18} />
              </Link>
              <a className="button glass" href="#platform">
                Discover Platform <ArrowDown size={16} />
              </a>
            </div>
          </div>
          <div className="wrap hero-footer">
            <span>
              <i /> WHERE IDEAS BECOME SOFTWARE.
            </span>
            <a href="#platform" aria-label="Scroll to platform">
              <ArrowDownRight size={19} />
            </a>
          </div>
        </section>
        <section className="platform wrap" id="platform">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE PLATFORM</span>
              <h2>
                One workspace.
                <br className="mobile-only" /> From idea to release.
              </h2>
            </div>
            <p>
              Bring project management, developer workflows and delivery
              insights together.
            </p>
          </div>
          <div className="features">
            {capabilities.map(([Icon, title, description]) => (
              <article className="feature" key={title}>
                <span className="feature-icon">
                  <Icon size={21} />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="roles-section" id="roles">
          <div className="wrap">
            <div className="section-heading">
              <div>
                <span className="eyebrow">ROLE-BASED WORKSPACES</span>
                <h2>Built for every seat on the team.</h2>
              </div>
            </div>
            <div className="role-grid">
              {portals.map(([Icon, name, detail], index) => (
                <Link
                  to={'/login?role=' + Object.keys(roles)[index]}
                  className="role-card"
                  key={name}
                >
                  <Icon size={23} />
                  <h3>{name}</h3>
                  <p>{detail}</p>
                  <ArrowUpRight className="role-arrow" size={17} />
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section className="showcase wrap" id="intelligence">
          <div className="showcase-copy">
            <span className="eyebrow">
              <Sparkles size={15} /> AI INTELLIGENCE
            </span>
            <h2>Go from a blank page to a plan.</h2>
            <p>
              Use Gemini-powered assistants to draft roadmaps, plan tasks, match
              skills, assess risks, write documentation, generate reports and
              get developer support.
            </p>
            <Link className="inline" to="/login">
              Explore the workspace <ArrowRight size={17} />
            </Link>
          </div>
          <div className="preview-card">
            <div className="preview-bar">
              <span />
              <span />
              <span />
              <div>PixelForge Nexus</div>
            </div>
            <div className="preview-tabs" aria-label="Product preview">
              {Object.keys(glimpses).map((label) => (
                <button
                  key={label}
                  onClick={() => setTab(label)}
                  className={label === tab ? 'selected' : ''}
                  aria-pressed={label === tab}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="preview-content">
              <PreviewIcon size={23} />
              <h3>{previewTitle}</h3>
              <p>{previewDescription}</p>
              {previewItems.map((item) => (
                <div className="preview-row" key={item}>
                  <span>{item}</span>
                  <ChevronRight size={15} />
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="tech wrap">
          <span>BUILT WITH</span>
          {[
            [Code2, 'React'],
            [GitBranch, 'Node.js'],
            [Layers3, 'PostgreSQL'],
            [Sparkles, 'Google Gemini'],
          ].map(([Icon, label]) => (
            <div key={label}>
              <Icon size={18} />
              {label}
            </div>
          ))}
        </section>
        <section className="demo-banner wrap">
          <div>
            <h2>Step into Nexora Digital Systems.</h2>
            <p>
              {demo.data?.enabled
                ? 'Try a public demo account at a fictional Bengaluru software development and AI company founded in 2021.'
                : 'Sign in to enter your engineering workspace.'}
            </p>
          </div>
          <Link className="button primary" to="/login">
            Open PixelForge Nexus <ArrowRight size={17} />
          </Link>
        </section>
      </main>
      <footer className="public-footer">
        <div className="wrap">
          <div>
            <Brand />
            <p>Where Ideas Become Software.</p>
          </div>
          <small>Developed by Ananta Bodha Tech.</small>
        </div>
      </footer>
    </div>
  );
}

export function Login({ user, setUser }) {
  const navigate = useNavigate();
  const selected = new URLSearchParams(location.search).get('role');
  const demo = useApi('auth/demo');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (user) return <Navigate to="/workspace" replace />;
  async function authenticate(email, password) {
    setBusy(true);
    setError('');
    try {
      setUser(await send('auth/login', 'POST', { email, password }));
      navigate('/workspace');
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <Art name="login-workspace" />
      <div className="login-overlay" />
      <div className="login-layout">
        <div className="login-brand">
          <Brand />
          <div>
            <span className="eyebrow">PIXELFORGE NEXUS</span>
            <h1>
              Where ideas
              <br />
              become software.
            </h1>
            <p>Your engineering workspace for projects, people and delivery.</p>
          </div>
          <small>Developed by Ananta Bodha Tech.</small>
        </div>
        <div className="login-card">
          <Link className="inline" to="/">
            ← Back to home
          </Link>
          <h2>Welcome back</h2>
          <p>Sign in to your engineering workspace.</p>
          <Notice>{error}</Notice>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              authenticate(email, password);
            }}
            className="form-grid"
          >
            <label>
              Email address
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                type="email"
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              Password
              <div className="password">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  type={visible ? 'text' : 'password'}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <button className="button primary" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} />
            </button>
          </form>
          <DataDemo
            demo={demo}
            selected={selected}
            busy={busy}
            onChoose={(role) =>
              authenticate(demoAccounts[role], 'NexusDemo@2026')
            }
          />
        </div>
      </div>
    </main>
  );
}
function DataDemo({ demo, selected, busy, onChoose }) {
  if (!demo.data?.enabled) return null;
  return (
    <div className="demo-options">
      <div>
        <Activity size={15} />
        <strong>Public demonstration accounts</strong>
      </div>
      <p>
        Explore Nexora Digital Systems, a fictional company.
        {demo.data.readOnly ? ' This demo is read-only.' : ''}
      </p>
      {Object.entries(roles).map(([role, label]) => (
        <button
          disabled={busy}
          className={'demo-option ' + (selected === role ? 'selected' : '')}
          key={role}
          onClick={() => onChoose(role)}
        >
          <span>{label}</span>
          <ArrowUpRight size={15} />
        </button>
      ))}
    </div>
  );
}
