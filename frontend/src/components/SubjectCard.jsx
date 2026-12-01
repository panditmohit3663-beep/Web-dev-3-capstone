import { Link } from 'react-router-dom';
import { daysUntilDate, formatDate } from '../utils/dateUtils';
import ProgressBar from './ProgressBar';

export default function SubjectCard({ subject, userRole, onDelete }) {
  const stats = subject.stats || {
    totalTopics: 0,
    coveredTopics: 0,
    revisedTopics: 0,
    coveragePercentage: 0,
    revisionPercentage: 0,
    overdueCount: 0,
    lateCoveredCount: 0,
    isBehindSchedule: false,
    scheduleStatus: 'on-track',
  };

  const daysLeft = daysUntilDate(subject.examDate);

  const behindParts = [];
  if (stats.overdueCount > 0) behindParts.push(`${stats.overdueCount} overdue`);
  if (stats.lateCoveredCount > 0) behindParts.push(`${stats.lateCoveredCount} covered late`);

  return (
    <article className={`subject-card ${stats.isBehindSchedule ? 'subject-card--behind' : ''}`}>
      <div className="subject-card-top">
        <div className="subject-badges">
          <span className="code-pill">{subject.code}</span>
          <span className="semester-pill">{subject.semester}</span>
        </div>

        {stats.isBehindSchedule ? (
          <span
            className="status-flag status-flag--behind"
            title="Planned vs actual topic dates show this subject is behind schedule"
          >
            Behind Schedule
          </span>
        ) : stats.scheduleStatus === 'completed' ? (
          <span className="status-flag status-flag--completed">Syllabus Completed</span>
        ) : (
          <span className="status-flag status-flag--ontrack">On Track</span>
        )}
      </div>

      <h3 className="subject-title">{subject.name}</h3>
      {subject.description && <p className="subject-desc">{subject.description}</p>}

      <div className="subject-meta-row">
        <span>
          <strong>Teacher:</strong> {subject.assignedTeacher?.name || 'Unassigned'}
        </span>
        {subject.examDate && (
          <span>
            <strong>Exam:</strong> {formatDate(subject.examDate)}
            {daysLeft !== null && daysLeft >= 0 ? ` (${daysLeft}d left)` : ''}
          </span>
        )}
      </div>

      {stats.isBehindSchedule && behindParts.length > 0 && (
        <div className="behind-alert">
          Schedule alert: {behindParts.join(' · ')}
          {stats.maxDelayDays > 0 ? ` (up to ${stats.maxDelayDays}d delay)` : ''}
        </div>
      )}

      <div className="subject-bars">
        <ProgressBar
          label="Syllabus Covered"
          percentage={stats.coveragePercentage}
          completed={stats.coveredTopics}
          total={stats.totalTopics}
          variant={stats.isBehindSchedule ? 'behind' : 'coverage'}
        />

        {userRole === 'student' && (
          <ProgressBar
            label="Your Revision Progress"
            percentage={stats.revisionPercentage}
            completed={stats.revisedTopics}
            total={stats.totalTopics}
            variant="revision"
            unitLabel="revised"
          />
        )}
      </div>

      <div className="subject-card-actions">
        <Link to={`/subjects/${subject._id}`} className="btn btn-primary btn-sm">
          {userRole === 'student'
            ? 'Plan & Tick Revision'
            : userRole === 'teacher'
              ? 'Mark Topic Coverage'
              : 'Manage Units & Topics'}
        </Link>

        {userRole === 'hod' && onDelete && (
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onDelete(subject)}
          >
            Delete
          </button>
        )}
      </div>
    </article>
  );
}
