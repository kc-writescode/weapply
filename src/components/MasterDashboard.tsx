import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { ApplicationDetail } from './AdminDashboard';
import type { ApplicationSummary, StoredApplication } from '../types/application';

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function backupIdFromPath(): string {
  const path = window.location.pathname;
  if (!path.startsWith('/master/')) return '';
  return decodeURIComponent(path.slice('/master/'.length));
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="admin-page">
      <header className="navbar">
        <div className="container">
          <a href="/" className="logo">weapply<span className="logo-dot"></span></a>
          <a href="/" className="nav-link">Back to site</a>
        </div>
      </header>
      {children}
    </div>
  );
}

function MasterLogin({ configured, onSuccess }: { configured: boolean; onSuccess: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSigningIn(true);
    setError('');
    try {
      const response = await fetch('/api/master/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        setError(body.error || 'Could not sign in');
        return;
      }
      onSuccess();
    } catch {
      setError('Could not reach the master login.');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <Frame>
      <main className="admin-login">
        <form className="admin-login-card" onSubmit={submit}>
          <h1>Master sign in</h1>
          <p>Backups removed from the admin list can be reviewed or deleted here.</p>
          <div className="form-group">
            <label htmlFor="master-password">Password</label>
            <input
              id="master-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={!configured || signingIn}
            />
          </div>
          {!configured ? <p className="field-error">Master sign-in is not configured.</p> : null}
          {error ? <p className="field-error">{error}</p> : null}
          <button type="submit" className="btn btn-emerald w-full" disabled={!configured || signingIn || password.length === 0}>
            {signingIn ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </main>
    </Frame>
  );
}

function PermanentDelete({ name, onDelete }: { name: string; onDelete: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const remove = async () => {
    setDeleting(true);
    setError('');
    try {
      await onDelete();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete this backup');
      setDeleting(false);
    }
  };

  return (
    <section className="admin-section admin-delete">
      <h3>Delete permanently</h3>
      <p>Delete {name} and the resume from storage. This cannot be restored.</p>
      {error ? <div className="form-alert">{error}</div> : null}
      {confirming ? (
        <div className="admin-toolbar">
          <button type="button" className="btn btn-danger btn-sm" disabled={deleting} onClick={() => { void remove(); }}>
            {deleting ? 'Deleting…' : 'Delete permanently'}
          </button>
          <button type="button" className="btn btn-outline btn-sm" disabled={deleting} onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirming(true)}>
          Delete permanently
        </button>
      )}
    </section>
  );
}

export default function MasterDashboard() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [configured, setConfigured] = useState(true);
  const [backups, setBackups] = useState<ApplicationSummary[]>([]);
  const [selectedId, setSelectedId] = useState(backupIdFromPath);
  const [record, setRecord] = useState<StoredApplication | null>(null);
  const [listError, setListError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    const onPop = () => setSelectedId(backupIdFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/master/session')
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as { ok?: boolean; configured?: boolean };
        if (cancelled) return;
        setConfigured(body.configured !== false);
        setAuthed(Boolean(body.ok));
      })
      .catch(() => {
        if (!cancelled) setAuthed(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authed) return;
    let cancelled = false;
    setLoadingList(true);
    fetch('/api/master/backups')
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as { backups?: ApplicationSummary[]; error?: string };
        if (response.status === 401) {
          if (!cancelled) setAuthed(false);
          return;
        }
        if (!response.ok) throw new Error(body.error || 'Could not load backups');
        if (!cancelled) {
          setBackups(body.backups ?? []);
          setListError('');
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setListError(error instanceof Error ? error.message : 'Could not load backups');
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authed]);

  useEffect(() => {
    if (!authed || !selectedId) {
      if (!selectedId) setRecord(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    fetch(`/api/master/backups/${selectedId}`)
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as StoredApplication & { error?: string };
        if (response.status === 401) {
          if (!cancelled) setAuthed(false);
          return;
        }
        if (!response.ok) throw new Error(body.error || 'Backup not found');
        if (!cancelled) {
          setRecord(body);
          setDetailError('');
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setRecord(null);
          setDetailError(error instanceof Error ? error.message : 'Backup not found');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authed, selectedId]);

  const openBackup = (id: string) => {
    window.history.pushState({}, '', `/master/${id}`);
    setSelectedId(id);
  };

  const downloadJson = () => {
    if (!record) return;
    const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${record.personal.lastName}-${record.personal.firstName}-backup.json`.replace(/\s+/g, '-');
    link.click();
    URL.revokeObjectURL(url);
  };

  const deleteBackup = async () => {
    if (!record) return;
    const response = await fetch(`/api/master/backups/${record.id}`, { method: 'DELETE' });
    const body = await response.json().catch(() => ({})) as { error?: string };
    if (response.status === 401) {
      setAuthed(false);
      return;
    }
    if (!response.ok) throw new Error(body.error || 'Could not delete this backup');
    const removedId = record.id;
    setBackups((current) => current.filter((item) => item.id !== removedId));
    setRecord(null);
    setSelectedId('');
    setDetailError('');
    window.history.pushState({}, '', '/master');
  };

  const logout = async () => {
    await fetch('/api/master/logout', { method: 'POST' });
    setAuthed(false);
    setBackups([]);
    setRecord(null);
    setSelectedId('');
    window.history.pushState({}, '', '/master');
  };

  if (authed === null) {
    return (
      <Frame>
        <p className="admin-empty">Checking sign-in…</p>
      </Frame>
    );
  }

  if (!authed) return <MasterLogin configured={configured} onSuccess={() => setAuthed(true)} />;

  const removedAt = backups.find((item) => item.id === selectedId)?.hiddenAt;

  return (
    <div className="admin-page">
      <header className="navbar">
        <div className="container">
          <a href="/" className="logo">weapply<span className="logo-dot"></span></a>
          <div className="nav-cta">
            <a href="/admin" className="nav-link">Admin</a>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => { void logout(); }}>Log out</button>
            <a href="/" className="nav-link">Back to site</a>
          </div>
        </div>
      </header>
      <main className="admin-shell">
        <div className="section-header">
          <h1 className="section-title">Backups</h1>
          <p className="section-subtitle">Clients removed from the admin list stay here until they are deleted permanently.</p>
        </div>
        {listError ? <div className="form-alert">{listError}</div> : null}
        <div className="admin-layout">
          <aside className="admin-list">
            {loadingList ? <p className="admin-empty">Loading…</p> : null}
            {!loadingList && backups.length === 0 ? <p className="admin-empty">No backups yet.</p> : null}
            {backups.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === selectedId ? 'admin-list-item active' : 'admin-list-item'}
                onClick={() => openBackup(item.id)}
              >
                <strong>{item.name || 'Unnamed applicant'}</strong>
                <span>{item.email}</span>
                <span className="admin-meta">{item.targetTitles}</span>
                <span className="admin-meta">Removed {formatWhen(item.hiddenAt || item.submittedAt)}</span>
              </button>
            ))}
          </aside>
          <section className="admin-detail">
            {!selectedId ? <p className="admin-empty">Select a backup to review it.</p> : null}
            {loadingDetail ? <p className="admin-empty">Loading backup…</p> : null}
            {detailError ? <div className="form-alert">{detailError}</div> : null}
            {record && !loadingDetail ? (
              <>
                {removedAt ? <p className="admin-meta">Removed from the admin list {formatWhen(removedAt)}</p> : null}
                <ApplicationDetail
                  record={record}
                  onDownload={downloadJson}
                  resumeHref={`/api/master/backups/${record.id}/resume`}
                />
                <PermanentDelete
                  name={[record.personal.firstName, record.personal.lastName].filter(Boolean).join(' ') || 'this backup'}
                  onDelete={deleteBackup}
                />
              </>
            ) : null}
          </section>
        </div>
      </main>
    </div>
  );
}
