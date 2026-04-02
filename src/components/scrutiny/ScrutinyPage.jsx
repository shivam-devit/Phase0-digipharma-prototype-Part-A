import React, { useState, useMemo } from 'react';
import {
  BPHARM_INFRA_CHECKLIST, DPHARM_INFRA_CHECKLIST,
  BPHARM_ROOMS, BPHARM_LABS, BPHARM_LAB_FITTINGS,
  DPHARM_LABS, DPHARM_EQUIPMENT,
} from '../../constants/infrastructure';
import {
  BPHARM_REQUIREMENTS, NON_TEACHING_REQUIREMENTS,
  DEPARTMENTS, DESIGNATIONS, DEPT_LABELS, DESIG_LABELS,
  COURSES,
} from '../../constants/regulations';
import { SEED_FACULTY, SEED_NON_TEACHING_COUNTS } from '../../data/seedFaculty';
import { RegStrip } from '../shared/Shared';
import './ScrutinyPage.css';

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS = {
  compliant:     { label: 'Compliant',     cls: 'sc-ok',   icon: '✓' },
  non_compliant: { label: 'Non-Compliant', cls: 'sc-fail', icon: '✗' },
  partial:       { label: 'Partial',       cls: 'sc-warn', icon: '~' },
  not_entered:   { label: 'Not entered',   cls: 'sc-na',   icon: '—' },
};

// ── Derive faculty compliance per course ──────────────────────────────────────
function getFacultyScrutiny(course, intake) {
  const reqs    = BPHARM_REQUIREMENTS[intake] || BPHARM_REQUIREMENTS[60];
  const faculty = SEED_FACULTY.filter(f => f.courses?.includes(course));

  // Slot counts
  const slotCounts = {};
  faculty.forEach(f => {
    const desigKey = f.designation === DESIGNATIONS.ASSOC_PROF ? DESIGNATIONS.PROFESSOR : f.designation;
    const key = `${f.department}_${desigKey}`;
    slotCounts[key] = (slotCounts[key] || 0) + 1;
  });

  const hoi = faculty.find(f => f.designation === DESIGNATIONS.HOI);
  const items = [];

  // HOI
  items.push({
    id:     'hoi',
    label:  'Head of Institution / Director / Principal',
    ref:    'Appendix-A, Cl. 3(ii)',
    status: hoi ? 'compliant' : 'non_compliant',
    detail: hoi ? hoi.name : 'Not appointed',
  });

  // Teaching slots
  Object.entries(reqs).forEach(([key, req]) => {
    if (req === 0) return;
    const [dept, desig] = key.split('_').reduce((acc, part, i, arr) => {
      if (i < arr.length - 1) acc[0] = (acc[0] ? acc[0] + '_' : '') + part;
      else acc[1] = part;
      return acc;
    }, ['', '']);
    const filled  = slotCounts[key] || 0;
    const status  = filled >= req ? 'compliant' : filled > 0 ? 'partial' : 'non_compliant';
    items.push({
      id:     key,
      label:  `${DEPT_LABELS[dept] || dept} — ${DESIG_LABELS[desig] || desig}`,
      ref:    'Appendix-A, Cl. 3(iii)',
      status,
      detail: `${filled} of ${req} required`,
    });
  });

  // Qual checks
  faculty.forEach(f => {
    if (f.designation === DESIGNATIONS.PROFESSOR || f.designation === DESIGNATIONS.HOI) {
      if (!f.qualification?.phd || f.qualification.phd !== 'Ph.D') {
        items.push({
          id:     `phd-${f.id}`,
          label:  `Ph.D required — ${f.name}`,
          ref:    'MQT 2014, Table S-II',
          status: 'non_compliant',
          detail: 'Professor/Principal must hold PCI-recognized Ph.D',
        });
      }
    }
    if (f.employmentType !== 'full-time') {
      items.push({
        id:     `ft-${f.id}`,
        label:  `Full-time violation — ${f.name}`,
        ref:    'Appendix-A, Cl. 3(i)',
        status: 'non_compliant',
        detail: 'All faculty must be full-time',
      });
    }
  });

  // Non-teaching staff
  NON_TEACHING_REQUIREMENTS.forEach(r => {
    const actual = SEED_NON_TEACHING_COUNTS[r.id] || 0;
    items.push({
      id:     `nt-${r.id}`,
      label:  r.role,
      ref:    r.ref,
      status: actual >= r.minCount ? 'compliant' : 'non_compliant',
      detail: `${actual} present, ${r.minCount} required`,
    });
  });

  return items;
}

// ── Derive infra compliance ───────────────────────────────────────────────────
function getInfraScrutiny(course) {
  const items = [];

  if (course === 'bpharm') {
    BPHARM_ROOMS.filter(r => r.mandatory).forEach(r => {
      items.push({ id: r.id, label: r.label, ref: r.ref, status: 'not_entered', detail: 'Fill in rooms section to update' });
    });
    BPHARM_LABS.forEach(l => {
      items.push({ id: l.id, label: l.label, ref: l.ref, status: 'not_entered', detail: 'Fill in labs section to update' });
    });
    BPHARM_LAB_FITTINGS.forEach(f => {
      items.push({ id: f.id, label: f.label, ref: f.ref, status: 'not_entered', detail: 'Fill in lab fittings section' });
    });
    BPHARM_INFRA_CHECKLIST.forEach(c => {
      items.push({ id: `cl-${c.id}`, label: c.text.substring(0, 80) + (c.text.length > 80 ? '…' : ''), ref: c.ref, status: 'not_entered', detail: 'Mark status in infrastructure form' });
    });
  }

  if (course === 'dpharm') {
    DPHARM_LABS.forEach(l => {
      items.push({ id: l.id, label: l.label, ref: l.ref, status: 'not_entered', detail: 'Fill in labs section' });
    });
    Object.entries(DPHARM_EQUIPMENT).forEach(([labId, equipList]) => {
      equipList.slice(0, 3).forEach(e => {
        items.push({ id: e.id, label: e.label, ref: e.ref, status: 'not_entered', detail: `Min. ${e.minQty} required` });
      });
      if (equipList.length > 3) {
        items.push({ id: `more-${labId}`, label: `+ ${equipList.length - 3} more items in this lab`, ref: '', status: 'not_entered', detail: 'Enter quantities in equipment section' });
      }
    });
    DPHARM_INFRA_CHECKLIST.forEach(c => {
      items.push({ id: `cl-${c.id}`, label: c.text.substring(0, 80) + (c.text.length > 80 ? '…' : ''), ref: c.ref, status: 'not_entered', detail: 'Mark status in infrastructure form' });
    });
  }

  return items;
}

// ── Scrutiny row ──────────────────────────────────────────────────────────────
function ScrutinyRow({ item, onStatusChange, manual }) {
  const s = STATUS[item.status] || STATUS.not_entered;
  return (
    <div className={`scrutiny-row ${s.cls}`}>
      <div className={`scrutiny-icon ${s.cls}-icon`}>{s.icon}</div>
      <div className="scrutiny-row-body">
        <div className="scrutiny-row-label">{item.label}</div>
        <div className="scrutiny-row-detail">{item.detail}</div>
        {item.ref && <div className="scrutiny-row-ref">{item.ref}</div>}
      </div>
      {manual && (
        <div className="scrutiny-row-actions">
          {['compliant', 'non_compliant', 'not_entered'].map(opt => (
            <button
              key={opt}
              className={`sc-opt-btn ${item.status === opt ? `sc-opt-${opt}` : ''}`}
              onClick={() => onStatusChange(item.id, opt)}
            >
              {STATUS[opt].icon} {STATUS[opt].label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Summary bar ───────────────────────────────────────────────────────────────
function ScrutinySummary({ items }) {
  const compliant    = items.filter(i => i.status === 'compliant').length;
  const nonCompliant = items.filter(i => i.status === 'non_compliant').length;
  const partial      = items.filter(i => i.status === 'partial').length;
  const notEntered   = items.filter(i => i.status === 'not_entered').length;
  const total        = items.length;
  const pct          = total > 0 ? Math.round(((compliant + partial * 0.5) / total) * 100) : 0;

  const pctColor = pct >= 90 ? 'var(--green)' : pct >= 70 ? 'var(--amber)' : 'var(--red)';

  return (
    <div className="scrutiny-summary-bar">
      <div className="sc-sum-stat"><div className="sc-sum-val sc-ok-color">{compliant}</div><div className="sc-sum-lbl">Compliant</div></div>
      <div className="sc-sum-stat"><div className="sc-sum-val sc-fail-color">{nonCompliant}</div><div className="sc-sum-lbl">Non-compliant</div></div>
      <div className="sc-sum-stat"><div className="sc-sum-val sc-warn-color">{partial}</div><div className="sc-sum-lbl">Partial</div></div>
      <div className="sc-sum-stat"><div className="sc-sum-val sc-na-color">{notEntered}</div><div className="sc-sum-lbl">Not entered</div></div>
      <div className="sc-sum-stat"><div className="sc-sum-val" style={{ color: pctColor }}>{pct}%</div><div className="sc-sum-lbl">Compliance score</div></div>
    </div>
  );
}

// ── Section card ──────────────────────────────────────────────────────────────
function ScrutinySection({ title, subtitle, icon, items, manual, onStatusChange, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  const compliant    = items.filter(i => i.status === 'compliant').length;
  const nonCompliant = items.filter(i => i.status === 'non_compliant').length;
  const hasIssues    = nonCompliant > 0;

  return (
    <div className="scrutiny-section-card">
      <div className="scrutiny-section-hdr" onClick={() => setOpen(o => !o)}>
        <div className="sc-sec-left">
          <div className="sc-sec-icon">{icon}</div>
          <div>
            <div className="sc-sec-title">{title}</div>
            <div className="sc-sec-sub">{subtitle}</div>
          </div>
        </div>
        <div className="sc-sec-right">
          <span className={`sc-count ${hasIssues ? 'sc-count-fail' : 'sc-count-ok'}`}>
            {compliant} / {items.length}
          </span>
          {nonCompliant > 0 && (
            <span className="sc-deficiency-pill">{nonCompliant} deficiencie{nonCompliant !== 1 ? 's' : ''}</span>
          )}
          <span className="sc-chev">{open ? '▼' : '▶'}</span>
        </div>
      </div>

      {open && (
        <div className="scrutiny-section-body">
          {items.map(item => (
            <ScrutinyRow
              key={item.id}
              item={item}
              manual={manual}
              onStatusChange={onStatusChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export function ScrutinyPage() {
  const [course, setCourse]   = useState('bpharm');
  const [intake, setIntake]   = useState(60);
  const [infraStatuses, setInfraStatuses] = useState({});

  const facultyItems = useMemo(() => getFacultyScrutiny(course, intake), [course, intake]);
  const infraItems   = useMemo(() => {
    const base = getInfraScrutiny(course);
    return base.map(i => ({ ...i, status: infraStatuses[i.id] || i.status }));
  }, [course, infraStatuses]);

  const allItems = [...facultyItems, ...infraItems];

  function handleInfraStatusChange(id, status) {
    setInfraStatuses(prev => ({ ...prev, [id]: status }));
  }

  const courseLabel = COURSES.find(c => c.id === course)?.label || course.toUpperCase();

  return (
    <div className="scrutiny-page">

      <RegStrip>
        <strong>Scrutiny Module</strong> — Compliance status across all SIF sections for the selected course.
        Faculty items are auto-computed from the roster. Infrastructure items update when you fill in the
        Infrastructure form, or mark them manually here.
      </RegStrip>

      {/* Course + intake selector */}
      <div className="sc-selector-bar">
        <div className="sc-selector-group">
          <span className="sc-selector-label">Course</span>
          <div className="sc-course-tabs">
            {COURSES.map(c => (
              <button
                key={c.id}
                className={`sc-course-tab ${course === c.id ? 'active' : ''}`}
                onClick={() => setCourse(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="sc-selector-divider" />
        <div className="sc-selector-group">
          <span className="sc-selector-label">Intake</span>
          <div className="sc-intake-toggle">
            {[60, 100].map(n => (
              <button
                key={n}
                className={`sc-intake-btn ${intake === n ? 'active' : ''}`}
                onClick={() => setIntake(n)}
              >
                {n} seats
              </button>
            ))}
          </div>
        </div>
        <div className="sc-selector-spacer" />
        <div className="sc-course-badge">{courseLabel} · SIF 2026–27</div>
      </div>

      {/* Overall summary */}
      <ScrutinySummary items={allItems} />

      {/* Faculty sections */}
      <ScrutinySection
        icon="👩‍🏫"
        title="Teaching Faculty — Slot compliance"
        subtitle={`Appendix-A, Cl. 3 · ${courseLabel} · Intake ${intake} · Auto-computed from faculty roster`}
        items={facultyItems.filter(i => !i.id.startsWith('nt-'))}
        manual={false}
      />

      <ScrutinySection
        icon="🧑‍💼"
        title="Non-Teaching Staff — Count compliance"
        subtitle="Appendix-A, Cl. 4 · Auto-computed from current staff counts"
        items={facultyItems.filter(i => i.id.startsWith('nt-'))}
        manual={false}
      />

      {/* Infrastructure sections */}
      <ScrutinySection
        icon="🏗️"
        title="Infrastructure — Physical compliance"
        subtitle={`${course === 'bpharm' ? 'Appendix-A, Cl. 5 & 6' : 'Appendix-3, ER-2020'} · Mark status or fill Infrastructure form to auto-update`}
        items={infraItems.filter(i =>
          !i.id.startsWith('cl-') &&
          !Object.keys(DPHARM_EQUIPMENT).some(labId =>
            (DPHARM_EQUIPMENT[labId] || []).some(e => e.id === i.id)
          ) &&
          !i.id.startsWith('more-')
        )}
        manual
        onStatusChange={handleInfraStatusChange}
        defaultOpen={false}
      />

      {course === 'dpharm' && (
        <ScrutinySection
          icon="⚗️"
          title="D.Pharm Equipment — Sample items"
          subtitle="Appendix-3, ER-2020 · Enter quantities in Infrastructure module to auto-compute"
          items={infraItems.filter(i =>
            Object.keys(DPHARM_EQUIPMENT).some(labId =>
              (DPHARM_EQUIPMENT[labId] || []).some(e => e.id === i.id)
            ) || i.id.startsWith('more-')
          )}
          manual
          onStatusChange={handleInfraStatusChange}
          defaultOpen={false}
        />
      )}

      <ScrutinySection
        icon="📋"
        title="Compliance checklist"
        subtitle="First-level validation checklist — mark each item as Compliant / Non-Compliant / Not entered"
        items={infraItems.filter(i => i.id.startsWith('cl-'))}
        manual
        onStatusChange={handleInfraStatusChange}
        defaultOpen={false}
      />

      <div style={{ height: 48 }} />
    </div>
  );
}
