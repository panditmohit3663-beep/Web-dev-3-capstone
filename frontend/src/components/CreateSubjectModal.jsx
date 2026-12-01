import { useState } from 'react';
import { todayInputDateValue } from '../utils/dateUtils';

function createEmptyUnit(unitNumber) {
  return {
    unitNumber,
    title: '',
    topics: [{ title: '', plannedDate: todayInputDateValue(), description: '' }],
  };
}

export default function CreateSubjectModal({ teachers, onClose, onCreate }) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [semester, setSemester] = useState('Semester 5');
  const [department, setDepartment] = useState('Computer Science');
  const [description, setDescription] = useState('');
  const [examDate, setExamDate] = useState('');
  const [assignedTeacher, setAssignedTeacher] = useState('');
  const [units, setUnits] = useState([createEmptyUnit(1)]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleUnitChange(unitIdx, field, value) {
    setUnits((prev) =>
      prev.map((unit, idx) => (idx === unitIdx ? { ...unit, [field]: value } : unit))
    );
  }

  function handleTopicChange(unitIdx, topicIdx, field, value) {
    setUnits((prev) =>
      prev.map((unit, idx) => {
        if (idx !== unitIdx) return unit;
        return {
          ...unit,
          topics: unit.topics.map((t, tIdx) => (tIdx === topicIdx ? { ...t, [field]: value } : t)),
        };
      })
    );
  }

  function addUnit() {
    setUnits((prev) => [...prev, createEmptyUnit(prev.length + 1)]);
  }

  function removeUnit(unitIdx) {
    setUnits((prev) =>
      prev
        .filter((_, idx) => idx !== unitIdx)
        .map((u, idx) => ({ ...u, unitNumber: idx + 1 }))
    );
  }

  function addTopicToUnit(unitIdx) {
    setUnits((prev) =>
      prev.map((unit, idx) =>
        idx === unitIdx
          ? {
              ...unit,
              topics: [
                ...unit.topics,
                { title: '', plannedDate: todayInputDateValue(), description: '' },
              ],
            }
          : unit
      )
    );
  }

  function removeTopicFromUnit(unitIdx, topicIdx) {
    setUnits((prev) =>
      prev.map((unit, idx) =>
        idx === unitIdx
          ? { ...unit, topics: unit.topics.filter((_, tIdx) => tIdx !== topicIdx) }
          : unit
      )
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const cleanedUnits = units
        .filter((u) => u.title.trim() || u.topics.some((t) => t.title.trim()))
        .map((u, idx) => ({
          unitNumber: idx + 1,
          title: u.title.trim() || `Unit ${idx + 1}`,
          topics: u.topics
            .filter((t) => t.title.trim() && t.plannedDate)
            .map((t) => ({
              title: t.title.trim(),
              plannedDate: t.plannedDate,
              description: t.description.trim(),
            })),
        }));

      await onCreate({
        code,
        name,
        semester,
        department,
        description,
        examDate: examDate || null,
        assignedTeacher: assignedTeacher || null,
        units: cleanedUnits,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create subject.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Subject">
      <div className="modal-panel modal-panel--wide">
        <div className="modal-header">
          <div>
            <h2>Create New Subject</h2>
            <p className="muted-text">Define subject details, syllabus units, topics, and planned dates.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            ✕
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-grid-2">
            <label className="form-field">
              <span>Subject Code *</span>
              <input
                type="text"
                required
                placeholder="e.g. CS504"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Subject Name *</span>
              <input
                type="text"
                required
                placeholder="e.g. Software Engineering"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          </div>

          <div className="form-grid-3">
            <label className="form-field">
              <span>Semester</span>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Department</span>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </label>
            <label className="form-field">
              <span>Exam Date</span>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
              />
            </label>
          </div>

          <div className="form-grid-2">
            <label className="form-field">
              <span>Assign Teacher</span>
              <select
                value={assignedTeacher}
                onChange={(e) => setAssignedTeacher(e.target.value)}
              >
                <option value="">-- Optional: Select Teacher --</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.email})
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Description</span>
              <input
                type="text"
                placeholder="Brief course overview"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
          </div>

          <div className="units-builder">
            <div className="units-builder-head">
              <h3>Units &amp; Planned Topics</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addUnit}>
                + Add Unit
              </button>
            </div>

            {units.map((unit, uIdx) => (
              <div key={uIdx} className="unit-editor-box">
                <div className="unit-editor-top">
                  <span className="unit-num-pill">Unit {unit.unitNumber}</span>
                  <input
                    type="text"
                    placeholder={`Unit ${unit.unitNumber} title (e.g. Agile & SDLC)`}
                    value={unit.title}
                    onChange={(e) => handleUnitChange(uIdx, 'title', e.target.value)}
                  />
                  {units.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => removeUnit(uIdx)}
                    >
                      Remove Unit
                    </button>
                  )}
                </div>

                <div className="unit-topics-list">
                  {unit.topics.map((topic, tIdx) => (
                    <div key={tIdx} className="topic-draft-row">
                      <input
                        type="text"
                        placeholder="Topic title"
                        value={topic.title}
                        onChange={(e) =>
                          handleTopicChange(uIdx, tIdx, 'title', e.target.value)
                        }
                      />
                      <input
                        type="date"
                        title="Planned completion date"
                        value={topic.plannedDate}
                        onChange={(e) =>
                          handleTopicChange(uIdx, tIdx, 'plannedDate', e.target.value)
                        }
                      />
                      {unit.topics.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => removeTopicFromUnit(uIdx, tIdx)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => addTopicToUnit(uIdx)}
                  >
                    + Add Topic to Unit {unit.unitNumber}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating Subject…' : 'Create Subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
