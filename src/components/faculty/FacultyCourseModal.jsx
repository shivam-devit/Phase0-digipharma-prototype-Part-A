import React, { useRef } from 'react';
import { DEPT_LABELS, DESIG_LABELS } from '../../constants/regulations';
import './FacultyCourseModal.css';

// ── Designation colour palette ─────────────────────────────────────────────────
const DESIG_COLORS = {
  hoi:        { bg: '#1a4f8a', light: '#e8f0fa' },
  professor:  { bg: '#1b6b42', light: '#e8f5ee' },
  assoc_prof: { bg: '#7a4d00', light: '#fef3da' },
  asst_prof:  { bg: '#911111', light: '#fef0f0' },
  lecturer:   { bg: '#4a3aaf', light: '#f0eeff' },
};

// ── Generate a deterministic dummy photo as an SVG data URL ──────────────────
// Each person gets unique colours derived from their name — looks like a real
// placeholder portrait (coloured background + large initials)
function getDummyPhoto(faculty) {
  const colors = DESIG_COLORS[faculty.designation] || DESIG_COLORS.lecturer;
  const initials = getInitials(faculty.name);
  // Slightly vary the background shade using name char codes
  const hueShift = (faculty.name.charCodeAt(0) + (faculty.name.charCodeAt(1) || 0)) % 20;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${colors.light}" rx="40"/>
    <rect width="80" height="80" fill="${colors.bg}" rx="40" opacity="0.15"/>
    <circle cx="40" cy="30" r="14" fill="${colors.bg}" opacity="0.9"/>
    <ellipse cx="40" cy="70" rx="22" ry="18" fill="${colors.bg}" opacity="0.9"/>
    <text x="40" y="36" text-anchor="middle" dominant-baseline="middle"
      font-family="Arial,sans-serif" font-size="13" font-weight="700"
      fill="white" opacity="0.95">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

function getInitials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

// ── Profile photo cell — shows dummy photo, replaces with real on upload ──────
function ProfilePhoto({ facultyId, photo, onUpload, onRemove }) {
  const inputRef = useRef(null);
  return (
    <div className="profile-photo-cell">
      <div className="profile-photo-wrap">
        <img
          src={photo}
          alt="faculty"
          className="profile-photo-img"
        />
        {/* Upload overlay — hover to replace */}
        <label className="profile-photo-overlay" title="Click to upload real photo">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={e => onUpload(facultyId, e.target.files[0])}
          />
          <span className="profile-overlay-icon">📷</span>
          <span className="profile-overlay-text">Replace</span>
        </label>
      </div>
    </div>
  );
}

function QualBadge({ faculty }) {
  if (faculty.qualification?.phd === 'Ph.D')
    return <span className="qual-badge qual-phd">Ph.D</span>;
  if (faculty.qualification?.phd === 'pursuing')
    return <span className="qual-badge qual-pursuing">Ph.D pursuing</span>;
  return null;
}

function StatusPill({ status }) {
  const cfg = {
    verified:    { label: 'Verified',     cls: 'status-ok' },
    qual_review: { label: 'Qual. review', cls: 'status-warn' },
    pending:     { label: 'Pending',      cls: 'status-pend' },
  };
  const c = cfg[status] || cfg.pending;
  return <span className={`status-pill ${c.cls}`}>{c.label}</span>;
}

export function FacultyCourseModal({ open, course, courseLabel, faculty, onClose }) {
  const printRef = useRef(null);
  // Overridden photos keyed by facultyId — when null, dummy photo is shown
  const [photoOverrides, setPhotoOverrides] = React.useState({});

  if (!open) return null;

  function handlePhotoUpload(facultyId, file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setPhotoOverrides(prev => ({ ...prev, [facultyId]: ev.target.result }));
    reader.readAsDataURL(file);
  }

  // Group faculty by department
  const byDept = {};
  faculty.forEach(f => {
    const dept = f.department || 'other';
    if (!byDept[dept]) byDept[dept] = [];
    byDept[dept].push(f);
  });

  // PDF export — uses current photos (real or dummy)
  function handlePrint() {
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head>
      <title>Faculty List — ${courseLabel}</title>
      <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:Arial,sans-serif;font-size:12px;color:#1a1916;padding:24px}
        h1{font-size:18px;font-weight:700;color:#1a4f8a;margin-bottom:4px}
        .sub{font-size:11px;color:#8a877e;margin-bottom:20px}
        .dept{margin-bottom:18px}
        .dept-label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#5a5850;padding:6px 0;border-bottom:1px solid #e2e0d8;margin-bottom:8px}
        .row{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid #f4f3ef}
        .photo{width:48px;height:48px;border-radius:50%;object-fit:cover;border:1px solid #e2e0d8;flex-shrink:0}
        .info{flex:1}
        .name{font-weight:700;font-size:12.5px}
        .council{font-size:10px;color:#8a877e;font-family:monospace;margin-top:1px}
        .desig{font-size:11px;color:#5a5850;margin-top:2px}
        .quals{display:flex;gap:5px;margin-top:3px;flex-wrap:wrap}
        .badge{font-size:9px;padding:1px 5px;border-radius:3px;font-weight:600}
        .phd{background:#e8f5ee;color:#1b6b42}
        .pg{background:#e8f0fa;color:#1a4f8a}
        .meta{text-align:right;flex-shrink:0}
        .exp{font-size:11px;color:#5a5850}
        .status{font-size:10px;padding:2px 6px;border-radius:20px;font-weight:600;margin-top:3px;display:inline-block}
        .s-ok{background:#e8f5ee;color:#1b6b42}
        .s-warn{background:#fef3da;color:#7a4d00}
        .footer{margin-top:24px;font-size:10px;color:#8a877e;border-top:1px solid #e2e0d8;padding-top:10px}
        @media print{body{padding:12px}}
      </style></head><body>
      <h1>Faculty List — ${courseLabel}</h1>
      <div class="sub">Seven Hills College of Pharmacy &nbsp;·&nbsp; SIF 2026–27 &nbsp;·&nbsp; ${faculty.length} faculty members</div>
      ${Object.entries(byDept).map(([dept, members]) => `
        <div class="dept">
          <div class="dept-label">${DEPT_LABELS[dept] || dept} (${members.length})</div>
          ${members.map(f => {
            const photo = photoOverrides[f.id] || getDummyPhoto(f);
            return `<div class="row">
              <img class="photo" src="${photo}" alt="${f.name}" />
              <div class="info">
                <div class="name">${f.name}</div>
                <div class="council">${f.councilNo}</div>
                <div class="desig">${DESIG_LABELS[f.designation] || f.designation}</div>
                <div class="quals">
                  ${f.qualification?.pg ? `<span class="badge pg">${f.qualification.pg}</span>` : ''}
                  ${f.qualification?.phd === 'Ph.D' ? `<span class="badge phd">Ph.D</span>` : ''}
                </div>
              </div>
              <div class="meta">
                <div class="exp">${f.experienceYears} yrs exp.</div>
                <span class="status ${f.status === 'verified' ? 's-ok' : 's-warn'}">${f.status === 'verified' ? 'Verified' : 'Review'}</span>
              </div>
            </div>`;
          }).join('')}
        </div>`).join('')}
      <div class="footer">Generated from DIGI-PHARMed SIF Portal &nbsp;·&nbsp; ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
    </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 400);
  }

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-panel">

        {/* Header */}
        <div className="modal-header">
          <div className="modal-header-left">
            <div className="modal-title">Faculty List — {courseLabel}</div>
            <div className="modal-sub">
              Seven Hills College of Pharmacy &nbsp;·&nbsp; {faculty.length} faculty members
              &nbsp;·&nbsp; Hover a photo to replace it
            </div>
          </div>
          <div className="modal-header-right">
            <button className="modal-btn" onClick={handlePrint}>⬇ Export PDF</button>
            <button className="modal-close-btn" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Body */}
        <div className="modal-body" ref={printRef}>
          {faculty.length === 0 ? (
            <div className="modal-empty">
              <div className="modal-empty-icon">👩‍🏫</div>
              <div className="modal-empty-text">No faculty assigned to {courseLabel}</div>
            </div>
          ) : (
            Object.entries(byDept).map(([dept, members]) => (
              <div key={dept} className="dept-group">
                <div className="dept-group-label">
                  {DEPT_LABELS[dept] || dept}
                  <span className="dept-count">{members.length}</span>
                </div>

                {members.map(f => {
                  const photo = photoOverrides[f.id] || getDummyPhoto(f);
                  return (
                    <div key={f.id} className="faculty-card">

                      {/* Profile photo — dummy SVG or real upload */}
                      <ProfilePhoto
                        facultyId={f.id}
                        photo={photo}
                        onUpload={handlePhotoUpload}
                        onRemove={() => setPhotoOverrides(prev => {
                          const n = { ...prev }; delete n[f.id]; return n;
                        })}
                      />

                      {/* Info */}
                      <div className="faculty-card-info">
                        <div className="faculty-card-name">{f.name}</div>
                        <div className="faculty-card-council">{f.councilNo}</div>
                        <div className="faculty-card-desig">
                          {DESIG_LABELS[f.designation] || f.designation}
                        </div>
                        <div className="faculty-card-quals">
                          {f.qualification?.pg && (
                            <span className="qual-badge qual-pg">{f.qualification.pg}</span>
                          )}
                          <QualBadge faculty={f} />
                          <span className={`qual-badge ${f.employmentType === 'full-time' ? 'qual-ft' : 'qual-pt'}`}>
                            {f.employmentType === 'full-time' ? 'Full-time' : 'Part-time'}
                          </span>
                        </div>
                      </div>

                      {/* Meta */}
                      <div className="faculty-card-meta">
                        <div className="faculty-card-exp">{f.experienceYears} yrs</div>
                        <StatusPill status={f.status} />
                        <div className="faculty-card-spc">
                          SPC:{' '}
                          <span className={f.spcRegistration === 'valid' ? 'spc-ok' : 'spc-warn'}>
                            {f.spcRegistration}
                          </span>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <span className="modal-footer-hint">
            Photos are auto-generated — hover to upload a real photo · Export PDF includes current photos
          </span>
          <button className="modal-btn" onClick={onClose}>Close</button>
        </div>

      </div>
    </div>
  );
}
