import React, { useState, useCallback } from 'react';
import { useFacultyStore }       from '../../hooks/useFacultyStore';
import { COURSES }               from '../../constants/regulations';
import { CourseIntakeSelector }  from './CourseIntakeSelector';
import { ComplianceSummary }     from './ComplianceSummary';
import { HOISection }            from './HOISection';
import { RequirementMatrix }     from './RequirementMatrix';
import { FacultyRoster }         from './FacultyRoster';
import { NonTeachingStaff }      from './NonTeachingStaff';
import { FacultyCourseModal }    from './FacultyCourseModal';
import { RegStrip, Toast }       from '../shared/Shared';
import './FacultyPage.css';

export function FacultyPage() {
  const store = useFacultyStore();

  const [modalOpen,        setModalOpen]       = useState(false);
  const [modalCourse,      setModalCourse]      = useState(null);
  const [modalCourseLabel, setModalCourseLabel] = useState('');
  const [toast, setToast] = useState({ visible: false, message: '', type: 'default' });

  const showToast = useCallback((message, type = 'default') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast(t => ({ ...t, visible: false })), 3200);
  }, []);

  function handleCourseChange(id) {
    store.setCourse(id);
    const courseObj = COURSES.find(c => c.id === id);
    setModalCourse(id);
    setModalCourseLabel(courseObj?.label || id.toUpperCase());
    setModalOpen(true);
  }

  const modalFaculty = store.faculty.filter(
    f => f.courses && f.courses.includes(modalCourse)
  );

  return (
    <div className="faculty-page">
      <RegStrip>
        <strong>Regulatory basis:</strong> B.Pharm Course Regulations 2014, Appendix-A, Clause 3 &amp; 4
        &nbsp;|&nbsp; MQT Regulations 2014 &nbsp;|&nbsp; All faculty must be <strong>full-time</strong>.
        &nbsp;|&nbsp; <em>Click any course tab to view the faculty list for that course.</em>
      </RegStrip>

      <CourseIntakeSelector
        course={store.course}
        intake={store.intake}
        onCourseChange={handleCourseChange}
        onIntakeChange={n => {
          store.setIntake(n);
          showToast(`Intake updated to ${n} seats — requirements recalculated`, 'success');
        }}
      />

      <ComplianceSummary compliance={store.compliance} />

      <HOISection
        faculty={store.filteredFaculty}
        onEdit={store.updateFaculty}
        onAddClick={() => {}}
      />

      <RequirementMatrix
        requirements={store.requirements}
        slotCounts={store.slotCounts}
        intake={store.intake}
        faculty={store.filteredFaculty}
        onAddClick={openDrawer}
        onEdit={store.updateFaculty}
      />

      <FacultyRoster
        faculty={store.filteredFaculty}
        onEdit={store.updateFaculty}
        onRemove={id => {
          store.removeFaculty(id);
          showToast('Faculty member removed', 'default');
        }}
      />

      <NonTeachingStaff
        ntCounts={store.ntCounts}
        onAdjust={store.adjustNtCount}
      />

      <FacultyCourseModal
        open={modalOpen}
        course={modalCourse}
        courseLabel={modalCourseLabel}
        faculty={modalFaculty}
        onClose={() => setModalOpen(false)}
      />

      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
    </div>
  );
}
