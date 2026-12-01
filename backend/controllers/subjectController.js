const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const Progress = require('../models/Progress');
const { computeSubjectStats } = require('../utils/scheduleUtils');

async function getStudentProgressMap(user, subjectIds = null) {
  if (!user || user.role !== 'student') return new Map();

  const filter = { student: user._id };
  if (subjectIds) {
    filter.subject = Array.isArray(subjectIds) ? { $in: subjectIds } : subjectIds;
  }

  const records = await Progress.find(filter).lean();
  const map = new Map();
  for (const rec of records) {
    map.set(String(rec.topic), rec);
  }
  return map;
}

/**
 * GET /api/subjects
 * Accessible to all authenticated roles (Student, Teacher, HOD).
 */
async function getSubjects(req, res, next) {
  try {
    const subjects = await Subject.find()
      .populate('assignedTeacher', 'name email role')
      .populate('createdBy', 'name email role')
      .sort({ semester: 1, code: 1 })
      .lean();

    const subjectIds = subjects.map((s) => s._id);
    const allTopics = await Topic.find({ subject: { $in: subjectIds } })
      .populate('coveredBy', 'name email')
      .sort({ unitNumber: 1, order: 1, plannedDate: 1 })
      .lean();

    const progressMap = await getStudentProgressMap(req.user, subjectIds);

    const topicsBySubject = new Map();
    for (const topic of allTopics) {
      const key = String(topic.subject);
      if (!topicsBySubject.has(key)) topicsBySubject.set(key, []);
      topicsBySubject.get(key).push(topic);
    }

    const enrichedSubjects = subjects.map((subject) => {
      const subjectTopics = topicsBySubject.get(String(subject._id)) || [];
      const { stats, enrichedTopics } = computeSubjectStats(subjectTopics, progressMap);

      return {
        ...subject,
        stats,
        topics: req.query.includeTopics === 'true' ? enrichedTopics : undefined,
      };
    });

    res.json({ subjects: enrichedSubjects });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/subjects/:id
 * Accessible to all authenticated roles.
 */
async function getSubjectById(req, res, next) {
  try {
    const subject = await Subject.findById(req.params.id)
      .populate('assignedTeacher', 'name email role')
      .populate('createdBy', 'name email role')
      .lean();

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }

    const topics = await Topic.find({ subject: subject._id })
      .populate('coveredBy', 'name email')
      .sort({ unitNumber: 1, order: 1, plannedDate: 1 })
      .lean();

    const progressMap = await getStudentProgressMap(req.user, subject._id);
    const { stats, enrichedTopics } = computeSubjectStats(topics, progressMap);

    // Group topics by unit for clean rendering
    const unitMap = new Map();
    for (const u of subject.units || []) {
      unitMap.set(u.unitNumber, {
        unitNumber: u.unitNumber,
        unitTitle: u.title,
        topics: [],
      });
    }

    for (const t of enrichedTopics) {
      if (!unitMap.has(t.unitNumber)) {
        unitMap.set(t.unitNumber, {
          unitNumber: t.unitNumber,
          unitTitle: t.unitTitle,
          topics: [],
        });
      }
      unitMap.get(t.unitNumber).topics.push(t);
    }

    const units = Array.from(unitMap.values()).sort((a, b) => a.unitNumber - b.unitNumber);

    res.json({
      subject: {
        ...subject,
        stats,
        units,
        topics: enrichedTopics,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/subjects (HOD only)
 * Creates a subject along with optional initial units and topics with planned dates.
 */
async function createSubject(req, res, next) {
  try {
    const { code, name, semester, department, description, examDate, assignedTeacher, units } = req.body;

    if (!code || !name) {
      return res.status(400).json({ message: 'Subject code and name are required.' });
    }

    const normalizedUnits = [];
    const topicsToCreate = [];

    if (Array.isArray(units)) {
      units.forEach((unit, unitIdx) => {
        const unitNumber = Number(unit.unitNumber) || unitIdx + 1;
        const unitTitle = (unit.title || unit.unitTitle || `Unit ${unitNumber}`).trim();
        normalizedUnits.push({ unitNumber, title: unitTitle });

        if (Array.isArray(unit.topics)) {
          unit.topics.forEach((topic, topicIdx) => {
            if (topic.title && topic.plannedDate) {
              topicsToCreate.push({
                unitNumber,
                unitTitle,
                title: topic.title.trim(),
                description: topic.description ? topic.description.trim() : '',
                plannedDate: new Date(topic.plannedDate),
                order: topicIdx + 1,
              });
            }
          });
        }
      });
    }

    const subject = await Subject.create({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      semester: semester ? semester.trim() : 'Semester 5',
      department: department ? department.trim() : req.user.department || 'Computer Science',
      description: description ? description.trim() : '',
      examDate: examDate ? new Date(examDate) : null,
      assignedTeacher: assignedTeacher || null,
      units: normalizedUnits,
      createdBy: req.user._id,
    });

    let createdTopics = [];
    if (topicsToCreate.length > 0) {
      createdTopics = await Topic.insertMany(
        topicsToCreate.map((t) => ({
          ...t,
          subject: subject._id,
        }))
      );
    }

    const populated = await Subject.findById(subject._id)
      .populate('assignedTeacher', 'name email role')
      .populate('createdBy', 'name email role')
      .lean();

    const { stats, enrichedTopics } = computeSubjectStats(createdTopics);

    res.status(201).json({
      message: 'Subject created successfully.',
      subject: {
        ...populated,
        stats,
        topics: enrichedTopics,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'A subject with this code already exists in this semester.' });
    }
    next(err);
  }
}

/**
 * PUT /api/subjects/:id (HOD only)
 */
async function updateSubject(req, res, next) {
  try {
    const { code, name, semester, department, description, examDate, assignedTeacher, units } = req.body;
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }

    if (code !== undefined) subject.code = code.trim().toUpperCase();
    if (name !== undefined) subject.name = name.trim();
    if (semester !== undefined) subject.semester = semester.trim();
    if (department !== undefined) subject.department = department.trim();
    if (description !== undefined) subject.description = description.trim();
    if (examDate !== undefined) subject.examDate = examDate ? new Date(examDate) : null;
    if (assignedTeacher !== undefined) subject.assignedTeacher = assignedTeacher || null;
    if (Array.isArray(units)) {
      subject.units = units.map((u, idx) => ({
        unitNumber: Number(u.unitNumber) || idx + 1,
        title: (u.title || u.unitTitle || `Unit ${idx + 1}`).trim(),
      }));
    }

    await subject.save();

    const populated = await Subject.findById(subject._id)
      .populate('assignedTeacher', 'name email role')
      .populate('createdBy', 'name email role')
      .lean();

    res.json({ message: 'Subject updated successfully.', subject: populated });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Duplicate subject code for this semester.' });
    }
    next(err);
  }
}

/**
 * DELETE /api/subjects/:id (HOD only)
 */
async function deleteSubject(req, res, next) {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }

    await Progress.deleteMany({ subject: subject._id });
    await Topic.deleteMany({ subject: subject._id });
    await subject.deleteOne();

    res.json({ message: 'Subject and all associated topics deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
};
