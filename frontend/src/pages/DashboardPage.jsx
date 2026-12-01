import { useEffect, useMemo, useState } from 'react';
import CreateSubjectModal from '../components/CreateSubjectModal';
import Navbar from '../components/Navbar';
import ProgressBar from '../components/ProgressBar';
import SubjectCard from '../components/SubjectCard';
import { useAuth } from '../context/AuthContext';
import { useSyllabus } from '../context/SyllabusContext';

const ROLE_SUMMARIES = {
  hod: 'Create subjects with units, topics, and planned completion dates. Monitor department pacing.',
  teacher: 'Mark syllabus topics as covered with actual completion dates and monitor schedule pacing.',
  student: 'Track syllabus coverage percentage, spot behind-schedule courses, and tick revised topics before exams.',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    subjects,
    teachers,
    loading,
    error,
    fetchSubjects,
    fetchTeachers,
    createSubject,
    deleteSubject,
  } = useSyllabus();

  const [filter, setFilter] = useState('all'); // 'all' | 'behind' | 'ontrack'
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    fetchSubjects();
    if (user?.role === 'hod') {
      fetchTeachers();
    }
  }, [fetchSubjects, fetchTeachers, user?.role]);

  const aggregate = useMemo(() => {
    let totalTopics = 0;
    let coveredTopics = 0;
    let revisedTopics = 0;
    let behindSubjects = 0;

    for (const s of subjects) {
      const st = s.stats || {};
      totalTopics += st.totalTopics || 0;
      coveredTopics += st.coveredTopics || 0;
      revisedTopics += st.revisedTopics || 0;
      if (st.isBehindSchedule) behindSubjects += 1;
    }

    return {
      totalSubjects: subjects.length,
      behindSubjects,
      totalTopics,
      coveredTopics,
      revisedTopics,
      coveragePercentage: totalTopics > 0 ? Math.round((coveredTopics / totalTopics) * 100) : 0,
      revisionPercentage: totalTopics > 0 ? Math.round((revisedTopics / totalTopics) * 100) : 0,
    };
  }, [subjects]);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter((s) => {
      if (filter === 'behind' && !s.stats?.isBehindSchedule) return false;
      if (filter === 'ontrack' && s.stats?.isBehindSchedule) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.assignedTeacher?.name || '').toLowerCase().includes(q)
      );
    });
  }, [subjects, filter, search]);

  async function handleCreateSubject(payload) {
    await createSubject(payload);
    setActionMessage(`Created subject ${payload.code.toUpperCase()} — ${payload.name}.`);
    await fetchSubjects();
  }

  async function handleDeleteSubject(subject) {
    if (!window.confirm(`Delete ${subject.code} (${subject.name}) and all its topics?`)) {
      return;
    }
    await deleteSubject(subject._id);
    setActionMessage(`Deleted ${subject.code}.`);
  }

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container page-content">
        <section className="hero-banner">
          <div>
            <p className="eyebrow">
              {user?.role?.toUpperCase()} WORKSPACE · {user?.department || 'Computer Science'}
            </p>
            <h1>Welcome back, {user?.name}</h1>
            <p className="muted-text">{ROLE_SUMMARIES[user?.role]}</p>
          </div>

          {user?.role === 'hod' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Create Subject
            </button>
          )}
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total Subjects</span>
            <strong className="stat-value">{aggregate.totalSubjects}</strong>
            <span className="stat-sub">{aggregate.totalTopics} planned topics</span>
          </div>

          <div className={`stat-card ${aggregate.behindSubjects > 0 ? 'stat-card--alert' : ''}`}>
            <span className="stat-label">Behind Schedule</span>
            <strong className="stat-value">{aggregate.behindSubjects}</strong>
            <span className="stat-sub">
              {aggregate.behindSubjects === 1 ? 'Subject needs catch-up' : 'Subjects flagged'}
            </span>
          </div>

          <div className="stat-card">
            <ProgressBar
              label="Overall Syllabus Covered"
              percentage={aggregate.coveragePercentage}
              completed={aggregate.coveredTopics}
              total={aggregate.totalTopics}
              variant="coverage"
            />
          </div>

          {user?.role === 'student' && (
            <div className="stat-card">
              <ProgressBar
                label="Overall Exam Revision"
                percentage={aggregate.revisionPercentage}
                completed={aggregate.revisedTopics}
                total={aggregate.totalTopics}
                variant="revision"
                unitLabel="revised"
              />
            </div>
          )}
        </section>

        {actionMessage && (
          <div className="alert alert-success">
            <span>{actionMessage}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setActionMessage('')}
            >
              Dismiss
            </button>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        <section className="toolbar">
          <div className="filter-tabs" role="tablist" aria-label="Schedule filter">
            <button
              type="button"
              className={`tab-btn ${filter === 'all' ? 'tab-btn--active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All Subjects ({subjects.length})
            </button>
            <button
              type="button"
              className={`tab-btn ${filter === 'behind' ? 'tab-btn--active' : ''}`}
              onClick={() => setFilter('behind')}
            >
              Behind Schedule ({aggregate.behindSubjects})
            </button>
            <button
              type="button"
              className={`tab-btn ${filter === 'ontrack' ? 'tab-btn--active' : ''}`}
              onClick={() => setFilter('ontrack')}
            >
              On Track ({subjects.length - aggregate.behindSubjects})
            </button>
          </div>

          <input
            type="search"
            className="search-input"
            placeholder="Search by subject name, code, or teacher…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </section>

        {loading && subjects.length === 0 ? (
          <div className="empty-state">Loading subjects…</div>
        ) : filteredSubjects.length === 0 ? (
          <div className="empty-state">
            <h3>No matching subjects</h3>
            <p className="muted-text">
              {user?.role === 'hod'
                ? 'Click "+ Create Subject" to add a syllabus with units, topics, and planned dates.'
                : 'Try adjusting your filter or search query.'}
            </p>
          </div>
        ) : (
          <section className="subjects-grid">
            {filteredSubjects.map((subject) => (
              <SubjectCard
                key={subject._id}
                subject={subject}
                userRole={user?.role}
                onDelete={user?.role === 'hod' ? handleDeleteSubject : null}
              />
            ))}
          </section>
        )}
      </main>

      {showCreateModal && (
        <CreateSubjectModal
          teachers={teachers}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateSubject}
        />
      )}
    </div>
  );
}
