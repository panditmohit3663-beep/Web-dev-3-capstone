const mongoose = require('mongoose');

const unitSchema = new mongoose.Schema(
  {
    unitNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const subjectSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Subject code is required'],
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
    },
    semester: {
      type: String,
      required: [true, 'Semester is required'],
      trim: true,
      default: 'Semester 5',
    },
    department: {
      type: String,
      trim: true,
      default: 'Computer Science',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    examDate: {
      type: Date,
      default: null,
    },
    units: {
      type: [unitSchema],
      default: [],
    },
    assignedTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

subjectSchema.index({ code: 1, semester: 1 }, { unique: true });

module.exports = mongoose.model('Subject', subjectSchema);
