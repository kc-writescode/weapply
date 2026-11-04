import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { ApplicationSummary, StoredApplication } from '../types/application';

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function Rows({ items }: { items: Array<[string, string | undefined]> }) {
  const visible = items.filter((entry): entry is [string, string] => Boolean(entry[1] && entry[1].trim()));
  if (visible.length === 0) return null;
  return (
    <dl className="admin-dl">
      {visible.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function PasswordRow({ password }: { password: string }) {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <div className="admin-password">
      <span>Application password</span>
      <code>{visible ? password : '•'.repeat(Math.max(password.length, 8))}</code>
      <button type="button" className="btn btn-outline btn-sm" onClick={() => setVisible((current) => !current)}>
        {visible ? 'Hide' : 'Show'}
      </button>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={() => {
          void navigator.clipboard.writeText(password).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          });
        }}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}

function AdminFrame({ children }: { children: ReactNode }) {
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

function AdminLogin({ configured, onSuccess }: { configured: boolean; onSuccess: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSigningIn(true);
    setError('');
    try {
      const response = await fetch('/api/admin/login', {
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
      setError('Could not reach the admin login.');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <AdminFrame>
      <main className="admin-login">
        <form className="admin-login-card" onSubmit={submit}>
          <h1>Admin sign in</h1>
          <p>Applications, resumes, and portal passwords stay behind this login.</p>
          <div className="form-group">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={!configured || signingIn}
            />
          </div>
          {!configured ? <p className="field-error">Admin sign-in is not configured.</p> : null}
          {error ? <p className="field-error">{error}</p> : null}
          <button type="submit" className="btn btn-emerald w-full" disabled={!configured || signingIn || password.length === 0}>
            {signingIn ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </main>
    </AdminFrame>
  );
}

export default function AdminDashboard() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [configured, setConfigured] = useState(true);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [selectedId, setSelectedId] = useState(() => {
    const path = window.location.pathname;
    return path.startsWith('/admin/') ? path.slice('/admin/'.length) : '';
  });
  const [record, setRecord] = useState<StoredApplication | null>(null);
  const [listError, setListError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname;
      setSelectedId(path.startsWith('/admin/') ? path.slice('/admin/'.length) : '');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/session')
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
    fetch('/api/applications')
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as { applications?: ApplicationSummary[]; error?: string };
        if (response.status === 401) {
          if (!cancelled) setAuthed(false);
          return;
        }
        if (!response.ok) throw new Error(body.error || 'Could not load applications');
        if (!cancelled) {
          setApplications(body.applications ?? []);
          setListError('');
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setListError(error instanceof Error ? error.message : 'Could not load applications');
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
    fetch(`/api/applications/${selectedId}`)
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as StoredApplication & { error?: string };
        if (response.status === 401) {
          if (!cancelled) setAuthed(false);
          return;
        }
        if (!response.ok) throw new Error(body.error || 'Application not found');
        if (!cancelled) {
          setRecord(body);
          setDetailError('');
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setRecord(null);
          setDetailError(error instanceof Error ? error.message : 'Application not found');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authed, selectedId]);

  const openApplication = (id: string) => {
    window.history.pushState({}, '', `/admin/${id}`);
    setSelectedId(id);
  };

  const downloadJson = () => {
    if (!record) return;
    const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${record.personal.lastName}-${record.personal.firstName}-application.json`.replace(/\s+/g, '-');
    link.click();
    URL.revokeObjectURL(url);
  };

  const hideClient = async () => {
    if (!record) return;
    const response = await fetch(`/api/applications/${record.id}/hide`, { method: 'POST' });
    const body = await response.json().catch(() => ({})) as { error?: string };
    if (response.status === 401) {
      setAuthed(false);
      return;
    }
    if (!response.ok) throw new Error(body.error || 'Could not remove this client');
    const removedId = record.id;
    setApplications((current) => current.filter((item) => item.id !== removedId));
    setRecord(null);
    setSelectedId('');
    setDetailError('');
    window.history.pushState({}, '', '/admin');
  };

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthed(false);
    setApplications([]);
    setRecord(null);
    setSelectedId('');
    window.history.pushState({}, '', '/admin');
  };

  if (authed === null) {
    return (
      <AdminFrame>
        <p className="admin-empty">Checking sign-in…</p>
      </AdminFrame>
    );
  }

  if (!authed) return <AdminLogin configured={configured} onSuccess={() => setAuthed(true)} />;

  return (
    <div className="admin-page">
      <header className="navbar">
        <div className="container">
          <a href="/" className="logo">weapply<span className="logo-dot"></span></a>
          <div className="nav-cta">
            <a href="/master" className="nav-link">Backups</a>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => { void logout(); }}>Log out</button>
            <a href="/" className="nav-link">Back to site</a>
          </div>
        </div>
      </header>
      <main className="admin-shell">
        <div className="section-header">
          <h1 className="section-title">Applications</h1>
          <p className="section-subtitle">Each Get Started submission is saved as <code>data/applications/&lt;id&gt;/application.json</code> with the resume beside it.</p>
        </div>
        {listError ? <div className="form-alert">{listError}. Restart the dev server if this API is missing.</div> : null}
        <div className="admin-layout">
          <aside className="admin-list">
            {loadingList ? <p className="admin-empty">Loading…</p> : null}
            {!loadingList && applications.length === 0 ? <p className="admin-empty">No applications yet.</p> : null}
            {applications.map((item) => (
              <button
                key={item.id}
                type="button"
                className={item.id === selectedId ? 'admin-list-item active' : 'admin-list-item'}
                onClick={() => openApplication(item.id)}
              >
                <strong>{item.name || 'Unnamed applicant'}</strong>
                <span>{item.email}</span>
                <span className="admin-meta">{item.targetTitles}</span>
                <span className="admin-meta">{formatWhen(item.submittedAt)}</span>
              </button>
            ))}
          </aside>
          <section className="admin-detail">
            {!selectedId ? <p className="admin-empty">Select an application to read the saved answers.</p> : null}
            {loadingDetail ? <p className="admin-empty">Loading application…</p> : null}
            {detailError ? <div className="form-alert">{detailError}</div> : null}
            {record && !loadingDetail ? (
              <ApplicationDetail
                record={record}
                onDownload={downloadJson}
                onRemove={hideClient}
              />
            ) : null}
          </section>
        </div>
      </main>
    </div>
  );
}

export function ApplicationDetail({
  record,
  onDownload,
  onRemove,
  resumeHref,
}: {
  record: StoredApplication
  onDownload: () => void
  onRemove?: () => Promise<void>
  resumeHref?: string
}) {
  const person = record.personal ?? ({} as StoredApplication['personal']);
  const auth = record.authorization ?? ({} as StoredApplication['authorization']);
  const prefs = record.preferences ?? ({} as StoredApplication['preferences']);
  const eeo = record.eeo ?? ({} as StoredApplication['eeo']);
  const portal = record.portal ?? { email: '', password: '' };
  const experience = record.experience ?? [];
  const education = record.education ?? [];
  const languages = record.languages ?? [];
  const certifications = record.certifications ?? [];
  const references = record.references ?? [];
  const employmentTypes = prefs?.employmentTypes ?? [];
  return (
    <>
      <div className="admin-toolbar">
        <a className="btn btn-outline btn-sm" href={resumeHref ?? `/api/applications/${record.id}/resume`}>Download resume</a>
        <button type="button" className="btn btn-outline btn-sm" onClick={onDownload}>Download JSON</button>
      </div>
      <p className="admin-meta">Saved {formatWhen(record.submittedAt)} · data/applications/{record.id}/application.json</p>

      <section className="admin-section">
        <h3>Personal</h3>
        <Rows items={[
          ['Name', [person.namePrefix, person.firstName, person.middleName, person.lastName, person.nameSuffix].filter(Boolean).join(' ')],
          ['Preferred name', person.preferredName],
          ['Email', person.email],
          ['Phone', [person.phoneCountryCode, person.phone, person.phoneType].filter(Boolean).join(' ')],
          ['Date of birth', person.dateOfBirth],
          ['Address', [person.streetAddress, person.addressLine2, person.city, person.county, person.state, person.zipCode, person.country].filter(Boolean).join(', ')],
          ['LinkedIn', person.linkedIn],
          ['Website', person.website],
          ['GitHub', person.github],
        ]} />
      </section>

      <section className="admin-section">
        <h3>Portal login</h3>
        <Rows items={[['Portal email', portal.email]]} />
        <PasswordRow password={portal.password} />
      </section>

      <section className="admin-section">
        <h3>Work authorization</h3>
        <Rows items={[
          ['Authorized to work in the US', auth.workAuthorized],
          ['Sponsorship required', auth.sponsorshipRequired],
          ['Sponsorship type', auth.sponsorshipType],
          ['Sponsorship details', auth.sponsorshipDetails],
          ['Status', auth.status],
          ['Citizenship', auth.citizenship],
          ['Visa or EAD expiration', auth.visaExpiration],
          ['Limited to one employer', auth.employerSpecificAuthorization],
          ['Visa details', auth.visaDetails],
          ['18 or older', auth.over18],
          ['Background check', auth.backgroundCheck],
          ['Drug test', auth.drugScreen],
          ['Work from the US', auth.workFromUnitedStates],
          ['Non-compete', auth.nonCompete],
          ['Non-compete details', auth.nonCompeteDetails],
          ['Conviction disclosure', auth.felonyConviction],
          ['Conviction details', auth.felonyDetails],
          ["Driver's license", auth.driversLicense],
          ['License state', auth.driversLicenseState],
          ['Active clearance', auth.securityClearanceHeld],
          ['Clearance level', auth.securityClearance],
          ['Relatives at companies', auth.relativesAtCompanies],
        ]} />
      </section>

      <section className="admin-section">
        <h3>Experience</h3>
        {experience.map((job) => (
          <article className="admin-card" key={job.id}>
            <h4>{job.jobTitle} · {job.company}</h4>
            <p>{[job.location, job.startDate, job.current ? 'Present' : job.endDate].filter(Boolean).join(' · ')}</p>
            {job.description ? <p>{job.description}</p> : null}
          </article>
        ))}
        <h4 className="form-section-label">Education</h4>
        {education.map((school) => (
          <article className="admin-card" key={school.id}>
            <h4>{school.degree}{school.fieldOfStudy ? `, ${school.fieldOfStudy}` : ''} · {school.school}</h4>
            <p>{[school.startYear, school.endYear].filter(Boolean).join(' – ')}{school.gpa ? ` · GPA ${school.gpa}` : ''}</p>
          </article>
        ))}
        <Rows items={[
          ['Years of experience', prefs.yearsOfExperience],
          ['Skills', record.skills],
        ]} />
        {languages.length > 0 ? (
          <Rows items={languages.map((language) => [language.language || 'Language', [language.language, language.proficiency].filter(Boolean).join(' · ')] as [string, string])} />
        ) : null}
        {certifications.map((item) => (
          <article className="admin-card" key={item.id}>
            <h4>{item.name}</h4>
            <p>{[item.issuer, item.date].filter(Boolean).join(' · ')}</p>
          </article>
        ))}
      </section>

      <section className="admin-section">
        <h3>Preferences</h3>
        <Rows items={[
          ['Target titles', prefs.targetTitles],
          ['Employment type', employmentTypes.join(', ')],
          ['Work mode', prefs.workMode],
          ['Desired salary', prefs.desiredSalary ? `$${Number(prefs.desiredSalary).toLocaleString()}` : ''],
          ['Minimum salary', prefs.minimumSalary ? `$${Number(prefs.minimumSalary).toLocaleString()}` : ''],
          ['Current salary', prefs.currentSalary ? `$${Number(prefs.currentSalary).toLocaleString()}` : ''],
          ['Locations', prefs.preferredLocations],
          ['Willing to relocate', prefs.willingToRelocate],
          ['Travel', prefs.travel],
          ['Overtime', prefs.overtime],
          ['Earliest start', prefs.earliestStartDate],
          ['Notice period', prefs.noticePeriod],
          ['SMS opt-in', prefs.smsOptIn],
          ['Skip', prefs.blacklist],
          ['Notes', prefs.notes],
        ]} />
        {references.map((reference) => (
          <article className="admin-card" key={reference.id}>
            <h4>{reference.name} · {reference.relationship}</h4>
            <p>{[reference.company, reference.email, reference.phone].filter(Boolean).join(' · ')}</p>
          </article>
        ))}
      </section>

      <section className="admin-section">
        <h3>Voluntary disclosures</h3>
        <Rows items={[
          ['Gender', eeo.gender],
          ['Hispanic or Latino', eeo.hispanicLatino],
          ['Race / ethnicity', eeo.race],
          ['Veteran status', eeo.veteran],
          ['Disability', eeo.disability],
          ['Resume file', record.resumeFileName],
          ['Cover letter', record.coverLetter],
          ['Consent', record.consent ? 'Yes' : 'No'],
        ]} />
      </section>

      <details className="admin-json">
        <summary>Application JSON</summary>
        <pre>{JSON.stringify(record, null, 2)}</pre>
      </details>

      {onRemove ? (
        <DeleteClient
          name={[person.firstName, person.lastName].filter(Boolean).join(' ') || 'this client'}
          onRemove={onRemove}
        />
      ) : null}
    </>
  );
}

function DeleteClient({ name, onRemove }: { name: string; onRemove: () => Promise<void> }) {
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  const remove = async () => {
    setRemoving(true);
    setError('');
    try {
      await onRemove();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove this client');
      setRemoving(false);
    }
  };

  return (
    <section className="admin-section admin-delete">
      <h3>Delete client</h3>
      <p>Remove {name} from this list. The profile and resume stay saved for the master login.</p>
      {error ? <div className="form-alert">{error}</div> : null}
      {confirming ? (
        <div className="admin-toolbar">
          <button type="button" className="btn btn-danger btn-sm" disabled={removing} onClick={() => { void remove(); }}>
            {removing ? 'Removing…' : 'Remove from list'}
          </button>
          <button type="button" className="btn btn-outline btn-sm" disabled={removing} onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirming(true)}>
          Delete client
        </button>
      )}
    </section>
  );
}
