require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { User } = require('./models/User');
const Subject = require('./models/Subject');
const Topic = require('./models/Topic');
const Progress = require('./models/Progress');

function daysFromToday(offsetDays) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d;
}

async function seedDatabase() {
  await connectDB();

  await Progress.deleteMany({});
  await Topic.deleteMany({});
  await Subject.deleteMany({});
  await User.deleteMany({});

  const hod = await User.create({
    name: 'Dr. Meera Nair',
    email: 'hod@syllabustrack.edu',
    password: 'password123',
    role: 'hod',
    department: 'Computer Science',
  });

  const teacher1 = await User.create({
    name: 'Prof. Arjun Mehta',
    email: 'teacher@syllabustrack.edu',
    password: 'password123',
    role: 'teacher',
    department: 'Computer Science',
  });

  const teacher2 = await User.create({
    name: 'Prof. Kavita Rao',
    email: 'kavita@syllabustrack.edu',
    password: 'password123',
    role: 'teacher',
    department: 'Computer Science',
  });

  const student = await User.create({
    name: 'Rohan Sharma',
    email: 'student@syllabustrack.edu',
    password: 'password123',
    role: 'student',
    department: 'Computer Science',
  });

  // Subject 1: Operating Systems (Behind schedule: 1 covered late, 1 overdue)
  const osSubject = await Subject.create({
    code: 'CS501',
    name: 'Operating Systems',
    semester: 'Semester 5',
    department: 'Computer Science',
    description: 'Process management, scheduling, memory hierarchy, deadlocks, and file systems.',
    examDate: daysFromToday(22),
    assignedTeacher: teacher1._id,
    createdBy: hod._id,
    units: [
      { unitNumber: 1, title: 'Processes & Threads' },
      { unitNumber: 2, title: 'CPU Scheduling & Synchronization' },
      { unitNumber: 3, title: 'Memory Management' },
    ],
  });

  const osTopics = await Topic.insertMany([
    {
      subject: osSubject._id,
      unitNumber: 1,
      unitTitle: 'Processes & Threads',
      title: 'OS Architecture & System Calls',
      description: 'Kernel vs user mode, system call interface, interrupts.',
      plannedDate: daysFromToday(-20),
      isCovered: true,
      actualCoveredDate: daysFromToday(-20),
      coveredBy: teacher1._id,
      order: 1,
    },
    {
      subject: osSubject._id,
      unitNumber: 1,
      unitTitle: 'Processes & Threads',
      title: 'Process States & Multithreading Models',
      description: 'PCB structure, context switching, user vs kernel threads.',
      plannedDate: daysFromToday(-14),
      isCovered: true,
      actualCoveredDate: daysFromToday(-11), // 3 days late
      coveredBy: teacher1._id,
      order: 2,
    },
    {
      subject: osSubject._id,
      unitNumber: 2,
      unitTitle: 'CPU Scheduling & Synchronization',
      title: 'FCFS, SJF, Round Robin & Priority Scheduling',
      description: 'Turnaround time, waiting time, preemptive vs non-preemptive.',
      plannedDate: daysFromToday(-7),
      isCovered: true,
      actualCoveredDate: daysFromToday(-7),
      coveredBy: teacher1._id,
      order: 1,
    },
    {
      subject: osSubject._id,
      unitNumber: 2,
      unitTitle: 'CPU Scheduling & Synchronization',
      title: 'Semaphores, Mutexes & Deadlock Prevention',
      description: 'Critical section problem, Banker’s algorithm.',
      plannedDate: daysFromToday(-3), // Overdue (not covered yet)
      isCovered: false,
      order: 2,
    },
    {
      subject: osSubject._id,
      unitNumber: 3,
      unitTitle: 'Memory Management',
      title: 'Paging, Segmentation & Virtual Memory',
      description: 'Page tables, TLB, page replacement algorithms.',
      plannedDate: daysFromToday(6),
      isCovered: false,
      order: 1,
    },
  ]);

  // Subject 2: Database Management Systems (On track)
  const dbmsSubject = await Subject.create({
    code: 'CS502',
    name: 'Database Management Systems',
    semester: 'Semester 5',
    department: 'Computer Science',
    description: 'Relational algebra, SQL, normalization, transactions, and indexing.',
    examDate: daysFromToday(26),
    assignedTeacher: teacher2._id,
    createdBy: hod._id,
    units: [
      { unitNumber: 1, title: 'Relational Model & SQL' },
      { unitNumber: 2, title: 'Normalization & Transactions' },
    ],
  });

  const dbmsTopics = await Topic.insertMany([
    {
      subject: dbmsSubject._id,
      unitNumber: 1,
      unitTitle: 'Relational Model & SQL',
      title: 'ER Diagrams & Relational Schema Mapping',
      description: 'Entities, weak sets, cardinality constraints.',
      plannedDate: daysFromToday(-18),
      isCovered: true,
      actualCoveredDate: daysFromToday(-19),
      coveredBy: teacher2._id,
      order: 1,
    },
    {
      subject: dbmsSubject._id,
      unitNumber: 1,
      unitTitle: 'Relational Model & SQL',
      title: 'Joins, Subqueries & Window Functions',
      description: 'Inner/outer joins, aggregations, CTEs.',
      plannedDate: daysFromToday(-10),
      isCovered: true,
      actualCoveredDate: daysFromToday(-10),
      coveredBy: teacher2._id,
      order: 2,
    },
    {
      subject: dbmsSubject._id,
      unitNumber: 2,
      unitTitle: 'Normalization & Transactions',
      title: '1NF, 2NF, 3NF & BCNF Decomposition',
      description: 'Functional dependencies, lossless joins.',
      plannedDate: daysFromToday(-2),
      isCovered: true,
      actualCoveredDate: daysFromToday(-3),
      coveredBy: teacher2._id,
      order: 1,
    },
    {
      subject: dbmsSubject._id,
      unitNumber: 2,
      unitTitle: 'Normalization & Transactions',
      title: 'ACID Properties & Two-Phase Locking',
      description: 'Serializability, conflict graphs, isolation levels.',
      plannedDate: daysFromToday(5),
      isCovered: false,
      order: 2,
    },
  ]);

  // Subject 3: Computer Networks (Behind schedule: 2 overdue)
  const cnSubject = await Subject.create({
    code: 'CS503',
    name: 'Computer Networks',
    semester: 'Semester 5',
    department: 'Computer Science',
    description: 'OSI model, TCP/IP, routing protocols, congestion control, and DNS.',
    examDate: daysFromToday(30),
    assignedTeacher: teacher1._id,
    createdBy: hod._id,
    units: [
      { unitNumber: 1, title: 'Physical & Data Link Layer' },
      { unitNumber: 2, title: 'Network & Transport Layer' },
    ],
  });

  const cnTopics = await Topic.insertMany([
    {
      subject: cnSubject._id,
      unitNumber: 1,
      unitTitle: 'Physical & Data Link Layer',
      title: 'OSI vs TCP/IP Reference Models',
      description: 'Encapsulation, multiplexing, framing.',
      plannedDate: daysFromToday(-15),
      isCovered: true,
      actualCoveredDate: daysFromToday(-15),
      coveredBy: teacher1._id,
      order: 1,
    },
    {
      subject: cnSubject._id,
      unitNumber: 1,
      unitTitle: 'Physical & Data Link Layer',
      title: 'Sliding Window & Error Detection (CRC)',
      description: 'Stop-and-wait, Go-Back-N, Selective Repeat.',
      plannedDate: daysFromToday(-6), // Overdue
      isCovered: false,
      order: 2,
    },
    {
      subject: cnSubject._id,
      unitNumber: 2,
      unitTitle: 'Network & Transport Layer',
      title: 'IPv4 Subnetting & CIDR',
      description: 'Classless routing, NAT, Longest Prefix Match.',
      plannedDate: daysFromToday(-1), // Overdue
      isCovered: false,
      order: 1,
    },
    {
      subject: cnSubject._id,
      unitNumber: 2,
      unitTitle: 'Network & Transport Layer',
      title: 'TCP Congestion Control & Slow Start',
      description: 'AIMD, cwnd, Reno vs Tahoe.',
      plannedDate: daysFromToday(8),
      isCovered: false,
      order: 2,
    },
  ]);

  // Seed some student revision progress
  await Progress.insertMany([
    {
      student: student._id,
      subject: osSubject._id,
      topic: osTopics[0]._id,
      isRevised: true,
      revisedAt: daysFromToday(-5),
      confidence: 'high',
      notes: 'Reviewed system call flow diagram.',
    },
    {
      student: student._id,
      subject: osSubject._id,
      topic: osTopics[1]._id,
      isRevised: true,
      revisedAt: daysFromToday(-2),
      confidence: 'medium',
      notes: 'Practice thread scheduling differences.',
    },
    {
      student: student._id,
      subject: dbmsSubject._id,
      topic: dbmsTopics[0]._id,
      isRevised: true,
      revisedAt: daysFromToday(-4),
      confidence: 'high',
    },
    {
      student: student._id,
      subject: dbmsSubject._id,
      topic: dbmsTopics[1]._id,
      isRevised: true,
      revisedAt: daysFromToday(-1),
      confidence: 'high',
    },
    {
      student: student._id,
      subject: cnSubject._id,
      topic: cnTopics[0]._id,
      isRevised: true,
      revisedAt: daysFromToday(-3),
      confidence: 'medium',
    },
  ]);

  console.log('Seeded users, subjects, topics, and student progress successfully.');
  console.log('Demo credentials (password: password123):');
  console.log('  HOD:     hod@syllabustrack.edu');
  console.log('  Teacher: teacher@syllabustrack.edu');
  console.log('  Student: student@syllabustrack.edu');
  await mongoose.disconnect();
}

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
