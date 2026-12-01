const Topic = require('../models/Topic');
const Subject = require('../models/Subject');
const Progress = require('../models/Progress');
const { computeSubjectStats } = require('../utils/scheduleUtils');

/**
 * PATCH /api/progress/:topicId/revise (Student only)
 * Ticks or updates a topic's revision status for the logged-in student.
 */
async function toggleTopicRevision(req, res, next) {
  try {
    const { topicId } = req.params;
    const topic = await Topic.findById(topicId);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const existing = await Progress.findOne({
      student: req.user._id,
      topic: topic._id,
    });

    const hasExplicitFlag = req.body && typeof req.body.isRevised === 'boolean';
    const nextRevised = hasExplicitFlag ? req.body.isRevised : !(existing && existing.isRevised);

    const updateFields = {
      student: req.user._id,
      subject: topic.subject,
      topic: topic._id,
      isRevised: nextRevised,
      revisedAt: nextRevised ? new Date() : null,
    };

    if (req.body && req.body.notes !== undefined) {
      updateFields.notes = String(req.body.notes).trim();
    }
    if (req.body && ['low', 'medium', 'high'].includes(req.body.confidence)) {
      updateFields.confidence = req.body.confidence;
    }

    const progress = await Progress.findOneAndUpdate(
      { student: req.user._id, topic: topic._id },
      { $set: updateFields },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    res.json({
      message: nextRevised ? 'Topic marked as revised.' : 'Topic revision unmarked.',
      progress,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/progress/summary (Student only)
 * Returns aggregate coverage and revision progress across all subjects for the student.
 */
async function getStudentSummary(req, res, next) {
  try {
    const subjects = await Subject.find().lean();
    const topics = await Topic.find().lean();
    const progressDocs = await Progress.find({ student: req.user._id }).lean();

    const progressMap = new Map(progressDocs.map((p) => [String(p.topic), p]));
    const topicsBySubject = new Map();

    for (const t of topics) {
      const key = String(t.subject);
      if (!topicsBySubject.has(key)) topicsBySubject.set(key, []);
      topicsBySubject.get(key).push(t);
    }

    let totalTopics = 0;
    let totalCovered = 0;
    let totalRevised = 0;
    let behindScheduleSubjects = 0;

    const subjectSummaries = subjects.map((subject) => {
      const subjectTopics = topicsBySubject.get(String(subject._id)) || [];
      const { stats } = computeSubjectStats(subjectTopics, progressMap);
      totalTopics += stats.totalTopics;
      totalCovered += stats.coveredTopics;
      totalRevised += stats.revisedTopics;
      if (stats.isBehindSchedule) behindScheduleSubjects += 1;

      return {
        subjectId: subject._id,
        code: subject.code,
        name: subject.name,
        examDate: subject.examDate,
        ...stats,
      };
    });

    res.json({
      overall: {
        totalSubjects: subjects.length,
        behindScheduleSubjects,
        totalTopics,
        totalCovered,
        totalRevised,
        overallCoveragePercentage: totalTopics > 0 ? Math.round((totalCovered / totalTopics) * 100) : 0,
        overallRevisionPercentage: totalTopics > 0 ? Math.round((totalRevised / totalTopics) * 100) : 0,
      },
      subjects: subjectSummaries,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  toggleTopicRevision,
  getStudentSummary,
};
