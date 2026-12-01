const Subject = require('../models/Subject');
const Topic = require('../models/Topic');
const Progress = require('../models/Progress');
const { evaluateTopicSchedule } = require('../utils/scheduleUtils');

/**
 * POST /api/topics (HOD only)
 * Adds a topic with unit and plannedDate to an existing subject.
 */
async function createTopic(req, res, next) {
  try {
    const { subjectId, subject, unitNumber, unitTitle, title, description, plannedDate, order } = req.body;
    const targetSubjectId = subjectId || subject;

    if (!targetSubjectId || !title || !plannedDate) {
      return res.status(400).json({ message: 'Subject, topic title, and planned date are required.' });
    }

    const parentSubject = await Subject.findById(targetSubjectId);
    if (!parentSubject) {
      return res.status(404).json({ message: 'Subject not found.' });
    }

    const parsedUnitNumber = Number(unitNumber) || 1;
    const existingUnit = parentSubject.units.find((u) => u.unitNumber === parsedUnitNumber);
    const resolvedUnitTitle = (unitTitle || existingUnit?.title || `Unit ${parsedUnitNumber}`).trim();

    if (!existingUnit) {
      parentSubject.units.push({ unitNumber: parsedUnitNumber, title: resolvedUnitTitle });
      parentSubject.units.sort((a, b) => a.unitNumber - b.unitNumber);
      await parentSubject.save();
    }

    const existingCount = await Topic.countDocuments({
      subject: parentSubject._id,
      unitNumber: parsedUnitNumber,
    });

    const topic = await Topic.create({
      subject: parentSubject._id,
      unitNumber: parsedUnitNumber,
      unitTitle: resolvedUnitTitle,
      title: title.trim(),
      description: description ? description.trim() : '',
      plannedDate: new Date(plannedDate),
      order: order !== undefined ? Number(order) : existingCount + 1,
    });

    const schedule = evaluateTopicSchedule(topic);

    res.status(201).json({
      message: 'Topic added successfully.',
      topic: {
        ...topic.toObject(),
        ...schedule,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/topics/:id (HOD only)
 * Updates topic title, unit, description, or plannedDate.
 */
async function updateTopic(req, res, next) {
  try {
    const topic = await Topic.findById(req.params.id);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const { unitNumber, unitTitle, title, description, plannedDate, order } = req.body;
    if (unitNumber !== undefined) topic.unitNumber = Number(unitNumber);
    if (unitTitle !== undefined) topic.unitTitle = unitTitle.trim();
    if (title !== undefined) topic.title = title.trim();
    if (description !== undefined) topic.description = description.trim();
    if (plannedDate !== undefined) topic.plannedDate = new Date(plannedDate);
    if (order !== undefined) topic.order = Number(order);

    await topic.save();
    const schedule = evaluateTopicSchedule(topic);

    res.json({
      message: 'Topic updated successfully.',
      topic: {
        ...topic.toObject(),
        ...schedule,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/topics/:id (HOD only)
 */
async function deleteTopic(req, res, next) {
  try {
    const topic = await Topic.findById(req.params.id);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    await Progress.deleteMany({ topic: topic._id });
    await topic.deleteOne();

    res.json({ message: 'Topic deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/topics/:id/cover (Teacher only via RBAC)
 * Marks a topic as covered with an actualCoveredDate, or unmarks it.
 */
async function markTopicCovered(req, res, next) {
  try {
    const topic = await Topic.findById(req.params.id);
    if (!topic) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const { isCovered = true, actualCoveredDate } = req.body || {};

    if (Boolean(isCovered)) {
      const coveredDate = actualCoveredDate ? new Date(actualCoveredDate) : new Date();
      if (Number.isNaN(coveredDate.getTime())) {
        return res.status(400).json({ message: 'Invalid actualCoveredDate provided.' });
      }
      topic.isCovered = true;
      topic.actualCoveredDate = coveredDate;
      topic.coveredBy = req.user._id;
    } else {
      topic.isCovered = false;
      topic.actualCoveredDate = null;
      topic.coveredBy = null;
    }

    await topic.save();
    await topic.populate('coveredBy', 'name email');

    const schedule = evaluateTopicSchedule(topic);

    res.json({
      message: topic.isCovered ? 'Topic marked as covered.' : 'Topic coverage unmarked.',
      topic: {
        ...topic.toObject(),
        ...schedule,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createTopic,
  updateTopic,
  deleteTopic,
  markTopicCovered,
};
