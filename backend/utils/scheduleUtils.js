const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Normalizes a Date or date string to UTC midnight timestamp (ms) for clean date-only comparison.
 */
function toUtcDayTimestamp(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Computes schedule comparison status for a single topic by comparing plannedDate and actualCoveredDate.
 */
function evaluateTopicSchedule(topic, todayInput = new Date()) {
  const plannedDay = toUtcDayTimestamp(topic.plannedDate);
  const actualDay = toUtcDayTimestamp(topic.actualCoveredDate);
  const todayDay = toUtcDayTimestamp(todayInput);

  let scheduleState = 'upcoming';
  let delayDays = 0;

  if (topic.isCovered) {
    if (plannedDay !== null && actualDay !== null) {
      delayDays = Math.round((actualDay - plannedDay) / MS_PER_DAY);
      scheduleState = delayDays > 0 ? 'covered-late' : 'covered-on-time';
    } else {
      scheduleState = 'covered-on-time';
    }
  } else if (plannedDay !== null && todayDay !== null && plannedDay < todayDay) {
    delayDays = Math.round((todayDay - plannedDay) / MS_PER_DAY);
    scheduleState = 'overdue';
  }

  return {
    scheduleState,
    delayDays,
    isBehindSchedule: scheduleState === 'overdue' || scheduleState === 'covered-late',
  };
}

/**
 * Aggregates coverage, student revision progress, and behind-schedule metrics for a subject.
 */
function computeSubjectStats(topics, progressByTopicId = new Map(), todayInput = new Date()) {
  const totalTopics = topics.length;
  let coveredTopics = 0;
  let revisedTopics = 0;
  let overdueCount = 0;
  let lateCoveredCount = 0;
  let maxDelayDays = 0;

  const enrichedTopics = topics.map((rawTopic) => {
    const topicObj = typeof rawTopic.toObject === 'function' ? rawTopic.toObject() : { ...rawTopic };
    const schedule = evaluateTopicSchedule(topicObj, todayInput);
    const progress = progressByTopicId.get(String(topicObj._id)) || null;

    if (topicObj.isCovered) coveredTopics += 1;
    if (progress && progress.isRevised) revisedTopics += 1;
    if (schedule.scheduleState === 'overdue') overdueCount += 1;
    if (schedule.scheduleState === 'covered-late') lateCoveredCount += 1;
    if (schedule.delayDays > maxDelayDays) maxDelayDays = schedule.delayDays;

    return {
      ...topicObj,
      scheduleState: schedule.scheduleState,
      delayDays: schedule.delayDays,
      isBehindSchedule: schedule.isBehindSchedule,
      studentProgress: progress
        ? {
            isRevised: Boolean(progress.isRevised),
            revisedAt: progress.revisedAt || null,
            notes: progress.notes || '',
            confidence: progress.confidence || 'medium',
          }
        : {
            isRevised: false,
            revisedAt: null,
            notes: '',
            confidence: 'medium',
          },
    };
  });

  const coveragePercentage = totalTopics > 0 ? Math.round((coveredTopics / totalTopics) * 100) : 0;
  const revisionPercentage = totalTopics > 0 ? Math.round((revisedTopics / totalTopics) * 100) : 0;
  const isBehindSchedule = overdueCount > 0 || lateCoveredCount > 0;

  let scheduleStatus = 'on-track';
  if (isBehindSchedule) {
    scheduleStatus = 'behind';
  } else if (totalTopics > 0 && coveredTopics === totalTopics) {
    scheduleStatus = 'completed';
  }

  return {
    stats: {
      totalTopics,
      coveredTopics,
      revisedTopics,
      coveragePercentage,
      revisionPercentage,
      overdueCount,
      lateCoveredCount,
      behindCount: overdueCount + lateCoveredCount,
      maxDelayDays,
      isBehindSchedule,
      scheduleStatus,
    },
    enrichedTopics,
  };
}

module.exports = {
  toUtcDayTimestamp,
  evaluateTopicSchedule,
  computeSubjectStats,
};
