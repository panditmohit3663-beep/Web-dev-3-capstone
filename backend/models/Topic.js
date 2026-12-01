const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true,
    },
    unitNumber: {
      type: Number,
      required: [true, 'Unit number is required'],
      min: 1,
    },
    unitTitle: {
      type: String,
      required: [true, 'Unit title is required'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Topic title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    plannedDate: {
      type: Date,
      required: [true, 'Planned date is required'],
    },
    isCovered: {
      type: Boolean,
      default: false,
    },
    actualCoveredDate: {
      type: Date,
      default: null,
    },
    coveredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

topicSchema.index({ subject: 1, unitNumber: 1, order: 1 });

module.exports = mongoose.model('Topic', topicSchema);
