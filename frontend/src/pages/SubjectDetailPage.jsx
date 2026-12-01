import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import { useSyllabus } from '../context/SyllabusContext';
import {
  daysUntilDate,
  formatDate,
  todayInputDateValue,
  toInputDateValue,
} from '../utils/dateUtils';

function ScheduleStatusBadge({ topic }) {
  if (topic.scheduleState === 'overdue') {
    return (
      <span className="topic-badge topic-badge--overdue">
        Behind Schedule · {topic.delayDays}d overdue
      </span>
    );
  }
  if (topic.scheduleState === 'covered-late') {
    return (
      <span className="topic-badge topic-badge--late">
        Covered Late (+{topic.delayDays}d)
      </span>
    );
  }
  if (topic.scheduleState === 'covered-on-time') {
    return (
      <span className="topic-badge topic-badge--ontime">
        Covered On Time
      </span>
    );
  }
  return <span className="topic-badge topic-badge--upcoming">Planned / Upcoming</span>;
}

export default function SubjectDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const {
    fetchSubjectById,
    addTopic,
    deleteTopic,
    markTopicCovered,
    toggleTopicRevision,
  } = useSyllabus();

  const [subject, setSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Teacher per-topic date picker state
  const [coverDates, setCoverDates] = useState({});

  // Student filter
  const [studentViewFilter, setStudentViewFilter] = useState('all'); // 'all' | 'unrevised' | 'covered'

  // HOD add topic form
  const [newTopic, setNewTopic] = useState({
    unitNumber: 1,
    unitTitle: '',
    title: '',
    description: '',
    plannedDate: todayInputDateValue(),
  });
  const [addingTopic, setAddingTopic] = useState(false);

  const loadSubject = useCallback(async () => {
    setError('');
    try {
      const data = await fetchSubjectById(id);
      setSubject(data);
      const initialDates = {};
      for (const t of data.topics || []) {
        initialDates[t._id] = t.actualCoveredDate
          ? toInputDateValue(t.actualCoveredDate)
          : todayInputDateValue();
      }
      setCoverDates(initialDates);

      if (data.units?.length > 0) {
        setNewTopic((prev) => ({
          ...prev,
          unitNumber: prev.unitNumber || data.units[0].unitNumber,
          unitTitle: prev.unitTitle || data.units[0].unitTitle,
        }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load subject.');
    } finally {
      setLoading(false);
    }
  }, [fetchSubjectById, id]);

  useEffect(() => {
    loadSubject();
  }, [loadSubject]);

  async function handleAddTopic(e) {
    e.preventDefault();
    setAddingTopic(true);
    setError('');
    try {
      await addTopic({
        subjectId: id,
        unitNumber: Number(newTopic.unitNumber) || 1,
        unitTitle: newTopic.unitTitle.trim() || `Unit ${newTopic.unitNumber}`,
        title: newTopic.title,
        description: newTopic.description,
        plannedDate: newTopic.plannedDate,
      });
      setNewTopic((prev) => ({ ...prev, title: '', description: '' }));
      setFeedback('Topic added with planned date.');
      await loadSubject();
    } catch (err) {
      setError(err.message);
    } finally {
      setAddingTopic(false);
    }
  }

  async function handleDeleteTopic(topicId) {
    if (!window.confirm('Delete this topic from the syllabus?')) return;
    try {
      await deleteTopic(topicId);
      setFeedback('Topic removed.');
      await loadSubject();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMarkCovered(topic, isCovered) {
    setError('');
    try {
      const chosenDate = coverDates[topic._id] || todayInputDateValue();
      await markTopicCovered(topic._id, {
        isCovered,
        actualCoveredDate: isCovered ? chosenDate : null,
      });
      setFeedback(
        isCovered
          ? `Marked "${topic.title}" covered on ${chosenDate}.`
          : `Unmarked "${topic.title}".`
      );
      await loadSubject();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleRevision(topic, overrides = {}) {
    setError('');
    try {
      const current = Boolean(topic.studentProgress?.isRevised);
      const nextRevised =
        overrides.isRevised !== undefined ? overrides.isRevised : !current;
      await toggleTopicRevision(topic._id, {
        isRevised: nextRevised,
        ...overrides,
      });
      await loadSubject();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredUnits = useMemo(() => {
    if (!subject?.units) return [];
    if (user?.role !== 'student' || studentViewFilter === 'all') {
      return subject.units;
    }

    return subject.units
      .map((u) => ({
        ...u,
        topics: u.topics.filter((t) => {
          if (studentViewFilter === 'unrevised') {
            return !t.studentProgress?.isRevised;
          }
          if (studentViewFilter === 'covered') {
            return t.isCovered;
          }
          return true;
        }),
      }))
      .filter((u) => u.topics.length > 0);
  }, [subject, user?.role, studentViewFilter]);

  if (loading) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="container page-content">
          <div className="empty-state">Loading subject details…</div>
        </main>
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="app-shell">
        <Navbar />
        <main className="container page-content">
          <div className="alert alert-error">{error || 'Subject not found.'}</div>
          <Link to="/" className="btn btn-secondary">
            ← Back to Dashboard
          </Link>
        </main>
      </div>
    );
  }

  const stats = subject.stats || {};
  const examDays = daysUntilDate(subject.examDate);

  return (
    <div className="app-shell">
      <Navbar />

      <main className="container page-content">
        <div className="breadcrumb-row">
          <Link to="/" className="back-link">
            ← All Subjects
          </Link>
        </div>

        <section className={`detail-header ${stats.isBehindSchedule ? 'detail-header--behind' : ''}`}>
          <div className="detail-header-info">
            <div className="subject-badges">
              <span className="code-pill">{subject.code}</span>
              <span className="semester-pill">{subject.semester}</span>
              {stats.isBehindSchedule ? (
                <span className="status-flag status-flag--behind">Behind Schedule</span>
              ) : stats.scheduleStatus === 'completed' ? (
                <span className="status-flag status-flag--completed">Completed</span>
              ) : (
                <span className="status-flag status-flag--ontrack">On Track</span>
              )}
            </div>

            <h1>{subject.name}</h1>
            {subject.description && <p className="muted-text">{subject.description}</p>}

            <div className="detail-meta-strip">
              <span>
                <strong>Department:</strong> {subject.department}
              </span>
              <span>
                <strong>Assigned Teacher:</strong> {subject.assignedTeacher?.name || 'Unassigned'}
              </span>
              {subject.examDate && (
                <span>
                  <strong>Exam Date:</strong> {formatDate(subject.examDate)}
                  {examDays !== null && examDays >= 0 ? ` (${examDays} days left)` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="detail-bars-box">
            <ProgressBar
              label="Syllabus Coverage"
              percentage={stats.coveragePercentage}
              completed={stats.coveredTopics}
              total={stats.totalTopics}
              variant={stats.isBehindSchedule ? 'behind' : 'coverage'}
            />

            {user?.role === 'student' && (
              <ProgressBar
                label="Personal Revision Progress"
                percentage={stats.revisionPercentage}
                completed={stats.revisedTopics}
                total={stats.totalTopics}
                variant="revision"
                unitLabel="revised"
              />
            )}

            {stats.isBehindSchedule && (
              <p className="behind-note">
                Flagged behind schedule: {stats.overdueCount} overdue and {stats.lateCoveredCount}{' '}
                covered past planned date.
              </p>
            )}
          </div>
        </section>

        {error && <div className="alert alert-error">{error}</div>}
        {feedback && (
          <div className="alert alert-success">
            <span>{feedback}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setFeedback('')}
            >
              Dismiss
            </button>
          </div>
        )}

        {user?.role === 'hod' && (
          <section className="panel-card">
            <h2>Add Topic to Syllabus (HOD)</h2>
            <form onSubmit={handleAddTopic} className="add-topic-form">
              <label className="form-field">
                <span>Unit #</span>
                <input
                  type="number"
                  min={1}
                  required
                  value={newTopic.unitNumber}
                  onChange={(e) => {
                    const num = Number(e.target.value) || 1;
                    const match = subject.units?.find((u) => u.unitNumber === num);
                    setNewTopic((prev) => ({
                      ...prev,
                      unitNumber: num,
                      unitTitle: match ? match.unitTitle : prev.unitTitle,
                    }));
                  }}
                />
              </label>

              <label className="form-field">
                <span>Unit Title</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Memory Management"
                  value={newTopic.unitTitle}
                  onChange={(e) =>
                    setNewTopic((prev) => ({ ...prev, unitTitle: e.target.value }))
                  }
                />
              </label>

              <label className="form-field">
                <span>Topic Title *</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. Demand Paging & Thrashing"
                  value={newTopic.title}
                  onChange={(e) => setNewTopic((prev) => ({ ...prev, title: e.target.value }))}
                />
              </label>

              <label className="form-field">
                <span>Planned Date *</span>
                <input
                  type="date"
                  required
                  value={newTopic.plannedDate}
                  onChange={(e) =>
                    setNewTopic((prev) => ({ ...prev, plannedDate: e.target.value }))
                  }
                />
              </label>

              <button type="submit" className="btn btn-primary" disabled={addingTopic}>
                {addingTopic ? 'Adding…' : '+ Add Topic'}
              </button>
            </form>
          </section>
        )}

        {user?.role === 'student' && (
          <section className="toolbar">
            <div className="filter-tabs">
              <button
                type="button"
                className={`tab-btn ${studentViewFilter === 'all' ? 'tab-btn--active' : ''}`}
                onClick={() => setStudentViewFilter('all')}
              >
                All Topics ({stats.totalTopics})
              </button>
              <button
                type="button"
                className={`tab-btn ${studentViewFilter === 'unrevised' ? 'tab-btn--active' : ''}`}
                onClick={() => setStudentViewFilter('unrevised')}
              >
                Remaining to Revise ({(stats.totalTopics || 0) - (stats.revisedTopics || 0)})
              </button>
              <button
                type="button"
                className={`tab-btn ${studentViewFilter === 'covered' ? 'tab-btn--active' : ''}`}
                onClick={() => setStudentViewFilter('covered')}
              >
                Covered in Class ({stats.coveredTopics})
              </button>
            </div>
          </section>
        )}

        {filteredUnits.length === 0 ? (
          <div className="empty-state">
            <h3>No topics to display</h3>
            <p className="muted-text">
              {user?.role === 'hod'
                ? 'Use the form above to add units and topics with planned dates.'
                : 'No topics match the selected filter.'}
            </p>
          </div>
        ) : (
          <section className="units-stack">
            {filteredUnits.map((unit) => (
              <div key={unit.unitNumber} className="unit-card">
                <div className="unit-card-header">
                  <div>
                    <span className="unit-num-pill">Unit {unit.unitNumber}</span>
                    <h3>{unit.unitTitle}</h3>
                  </div>
                  <span className="muted-text">
                    {unit.topics.filter((t) => t.isCovered).length}/{unit.topics.length} covered
                  </span>
                </div>

                <div className="topics-list">
                  {unit.topics.map((topic) => {
                    const isRevised = Boolean(topic.studentProgress?.isRevised);
                    return (
                      <div
                        key={topic._id}
                        className={`topic-row ${
                          topic.isBehindSchedule ? 'topic-row--behind' : ''
                        } ${isRevised ? 'topic-row--revised' : ''}`}
                      >
                        <div className="topic-main">
                          <div className="topic-title-line">
                            {user?.role === 'student' && (
                              <label className="revise-check" title="Tick topic as revised">
                                <input
                                  type="checkbox"
                                  checked={isRevised}
                                  onChange={() => handleToggleRevision(topic)}
                                />
                                <span className="revise-check-label">
                                  {isRevised ? 'Revised' : 'Mark Revised'}
                                </span>
                              </label>
                            )}

                            <h4>{topic.title}</h4>
                            <ScheduleStatusBadge topic={topic} />
                          </div>

                          {topic.description && (
                            <p className="topic-desc">{topic.description}</p>
                          )}

                          <div className="topic-dates-row">
                            <span>
                              <strong>Planned:</strong> {formatDate(topic.plannedDate)}
                            </span>
                            <span>
                              <strong>Actual Covered:</strong>{' '}
                              {topic.isCovered ? formatDate(topic.actualCoveredDate) : 'Not yet'}
                            </span>
                            {topic.coveredBy?.name && (
                              <span>
                                <strong>By:</strong> {topic.coveredBy.name}
                              </span>
                            )}
                            {user?.role === 'student' && isRevised && topic.studentProgress?.revisedAt && (
                              <span className="revised-stamp">
                                Revised on {formatDate(topic.studentProgress.revisedAt)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="topic-actions">
                          {user?.role === 'teacher' && (
                            <div className="teacher-cover-controls">
                              <input
                                type="date"
                                aria-label={`Actual covered date for ${topic.title}`}
                                value={coverDates[topic._id] || todayInputDateValue()}
                                onChange={(e) =>
                                  setCoverDates((prev) => ({
                                    ...prev,
                                    [topic._id]: e.target.value,
                                  }))
                                }
                              />
                              {topic.isCovered ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => handleMarkCovered(topic, true)}
                                  >
                                    Update Date
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => handleMarkCovered(topic, false)}
                                  >
                                    Unmark
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleMarkCovered(topic, true)}
                                >
                                  Mark Covered
                                </button>
                              )}
                            </div>
                          )}

                          {user?.role === 'student' && (
                            <div className="student-confidence-controls">
                              <select
                                aria-label={`Confidence level for ${topic.title}`}
                                value={topic.studentProgress?.confidence || 'medium'}
                                onChange={(e) =>
                                  handleToggleRevision(topic, {
                                    isRevised: topic.studentProgress?.isRevised ?? true,
                                    confidence: e.target.value,
                                  })
                                }
                              >
                                <option value="low">Confidence: Low</option>
                                <option value="medium">Confidence: Medium</option>
                                <option value="high">Confidence: High</option>
                              </select>
                            </div>
                          )}

                          {user?.role === 'hod' && (
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => handleDeleteTopic(topic._id)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
