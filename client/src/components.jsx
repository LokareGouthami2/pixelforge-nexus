import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, X, Inbox } from 'lucide-react';
export function Brand() {
  return (
    <Link className="brand" to="/">
      <img src="/brand.svg" alt="" />
      <span>
        PixelForge <strong>Nexus</strong>
      </span>
    </Link>
  );
}
export function Art({ name, className = '' }) {
  const element = useRef(null);
  const container = useRef(null);
  useEffect(() => {
    const parent = container.current?.parentElement;
    if (
      !parent ||
      matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches
    )
      return;
    const move = (event) => {
      const rect = parent.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * 8;
      element.current?.style.setProperty('--px', x + 'px');
      element.current?.style.setProperty('--py', y + 'px');
    };
    const reset = () => {
      element.current?.style.setProperty('--px', '0px');
      element.current?.style.setProperty('--py', '0px');
    };
    parent.addEventListener('pointermove', move, { passive: true });
    parent.addEventListener('pointerleave', reset);
    return () => {
      parent.removeEventListener('pointermove', move);
      parent.removeEventListener('pointerleave', reset);
    };
  }, []);
  return (
    <div className={'art ' + className} ref={container} aria-hidden="true">
      <div className="art-motion" ref={element}>
        <div
          className="art-image"
          style={{ backgroundImage: `url(/illustrations/${name}.webp)` }}
        />
      </div>
      <div className="art-glow" />
      <div className="art-particles">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
export function Badge({ value }) {
  if (!value) return <span>—</span>;
  const tone = [
    'Complete',
    'Done',
    'Healthy',
    'Active',
    'Closed',
    'Fixed',
    'Available',
  ].includes(value)
    ? 'good'
    : ['Critical', 'At risk', 'Overdue', 'Blocked'].includes(value)
      ? 'danger'
      : ['High', 'Watch', 'Testing', 'Retesting'].includes(value)
        ? 'warn'
        : [
              'In Progress',
              'Code Review',
              'Review',
              'Assigned',
              'PROJECT_LEAD',
            ].includes(value)
          ? 'accent'
          : 'neutral';
  return <span className={'badge ' + tone}>{value.replaceAll('_', ' ')}</span>;
}
export function Notice({ children, kind = 'error' }) {
  return children ? (
    <div
      className={'notice ' + kind}
      role={kind === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  ) : null;
}
export function DataState({
  resource,
  children,
  empty = 'No matching records.',
}) {
  if (resource.error)
    return (
      <Notice>
        {resource.error}{' '}
        <button className="inline" onClick={resource.refresh}>
          Retry
        </button>
      </Notice>
    );
  if (resource.loading && !resource.data)
    return (
      <div className="empty" role="status">
        <span className="spinner" />
        Loading…
      </div>
    );
  if (resource.data?.length === 0)
    return (
      <div className="empty">
        <Inbox size={22} />
        {empty}
      </div>
    );
  return resource.data ? children(resource.data) : null;
}
export function Modal({ title, children, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close dialog" onClick={onClose}>
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function PageTitle({ title, subtitle, art, children }) {
  return (
    <section className={'page-title' + (art ? ' with-art' : '')}>
      {art && <Art name={art} />}
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="title-actions">{children}</div>}
    </section>
  );
}
export function Panel({ title, children, link, className = '' }) {
  return (
    <section className={'panel ' + className}>
      <div className="panel-head">
        <h2>{title}</h2>
        {link && (
          <Link to={link} className="inline">
            View all <ArrowUpRight size={14} />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
