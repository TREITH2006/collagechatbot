import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, "college.db");

declare global {
  // eslint-disable-next-line no-var
  var __collegeDb: Database.Database | undefined;
}

function createDb(): Database.Database {
  const database = new Database(dbPath);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  migrate(database);
  seed(database);
  return database;
}

function migrate(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
      semester INTEGER NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      faculty TEXT,
      room TEXT
    );

    CREATE TABLE IF NOT EXISTS timetable (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department_id INTEGER NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
      semester INTEGER NOT NULL,
      subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
      label TEXT,
      day INTEGER NOT NULL,
      period INTEGER NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      room TEXT,
      note TEXT
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      department_id INTEGER REFERENCES departments(id) ON DELETE CASCADE,
      semester INTEGER,
      title TEXT NOT NULL,
      body TEXT,
      category TEXT NOT NULL,
      event_date TEXT,
      location TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'processing',
      error TEXT,
      extracted_text TEXT,
      uploaded_at TEXT NOT NULL,
      department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
      semester INTEGER
    );

    CREATE TABLE IF NOT EXISTS chunks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      idx INTEGER NOT NULL,
      content TEXT NOT NULL,
      embedding TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_subjects_scope ON subjects(department_id, semester);
    CREATE INDEX IF NOT EXISTS idx_timetable_scope ON timetable(department_id, semester, day);
    CREATE INDEX IF NOT EXISTS idx_announcements_scope ON announcements(department_id, semester);
    CREATE INDEX IF NOT EXISTS idx_chunks_doc ON chunks(document_id);
  `);
}

/* ─────────────────────────── Seed data ─────────────────────────── */

const DEPARTMENTS = [
  { code: "CSE", name: "Computer Science & Engineering" },
  { code: "ISE", name: "Information Science & Engineering" },
  { code: "AIML", name: "Artificial Intelligence & Machine Learning" },
  { code: "ECE", name: "Electronics & Communication Engineering" },
  { code: "EEE", name: "Electrical & Electronics Engineering" },
  { code: "MBA", name: "Master of Business Administration" },
];

const PERIODS = [
  { period: 1, start: "09:00", end: "09:50" },
  { period: 2, start: "09:50", end: "10:40" },
  { period: 3, start: "10:50", end: "11:40" },
  { period: 4, start: "11:40", end: "12:30" },
  { period: 5, start: "13:10", end: "14:00" },
  { period: 6, start: "14:00", end: "15:00" },
  { period: 7, start: "15:00", end: "15:40" },
];

/** Real CSE Semester V subjects (BCET, academic year 2026-27). */
const CSE_SUBJECTS = [
  { code: "BCS501", name: "Software Engineering and Project Management", faculty: "Ms. Dhanalakshmi", room: "C-301" },
  { code: "BCS502", name: "Computer Network", faculty: "Mr. Pruthvi Raj", room: "C-301" },
  { code: "BCS503", name: "Theory of Computation", faculty: "Ms. Vijayalakshmi", room: "C-302" },
  { code: "BCSL504", name: "Web Lab", faculty: "Ms. Priya", room: "Lab-1" },
  { code: "BCS515D", name: "Distributed Systems", faculty: "Mrs. Shiva Kumar N", room: "C-302" },
  { code: "BCS508", name: "Environmental Studies and E-Waste", faculty: "Dr Naresh", room: "C-303" },
  { code: "BRMK557", name: "Research Methodology & IPR", faculty: "Ms S Akilandeswari / Ms. Kaviya J / Ms. Sandhya R", room: "C-303" },
];

/** Real CSE Semester V timetable: [day, period, subject code or activity]. */
const CSE_TIMETABLE: [number, number, string][] = [
  [1, 1, "BCS502"], [1, 2, "BCS515D"], [1, 3, "BCS508"], [1, 4, "LIB"], [1, 5, "BCS515D"], [1, 6, "BCS501"], [1, 7, "BRMK557"],
  [2, 1, "BCS503"], [2, 2, "BCS503"], [2, 3, "CN LAB"], [2, 4, "CN LAB"], [2, 5, "BCS515D"], [2, 6, "BCSL504"], [2, 7, "BCSL504"],
  [3, 1, "BCS503"], [3, 2, "BCS503"], [3, 3, "LIB"], [3, 4, "BCS515D"], [3, 5, "BCS501"], [3, 6, "BRMK557"], [3, 7, "PE"],
  [4, 1, "BCS503"], [4, 2, "BCS503"], [4, 3, "MINI PROJ"], [4, 4, "BCS501"], [4, 5, "LIB"], [4, 6, "BRMK557"], [4, 7, "BCS502"],
  [5, 1, "BCS515D"], [5, 2, "BCS508"], [5, 3, "LIB"], [5, 4, "BCS501"], [5, 5, "BCS502"], [5, 6, "BRMK557"], [5, 7, "MINI PROJ"],
  [6, 1, "BCS515D"], [6, 2, "BCS502"], [6, 3, "MINI PROJ"], [6, 4, "MINI PROJ"], [6, 5, "SPORTS"], [6, 6, "SPORTS"], [6, 7, "SPORTS"],
];

/** CSE subjects for every semester; Semester V uses the real BCET timetable. */
const CSE_SEMESTER_SUBJECTS: Record<
  number,
  { code: string; name: string; faculty: string; room: string }[]
> = {
  1: [
    { code: "BCS101", name: "Engineering Mathematics I", faculty: "Dr. S. Ramesh", room: "C-101" },
    { code: "BCS102", name: "Engineering Physics", faculty: "Prof. A. Kavitha", room: "C-101" },
    { code: "BCS103", name: "Basic Electrical Engineering", faculty: "Dr. M. Balaji", room: "C-102" },
  ],
  2: [
    { code: "BCS201", name: "Engineering Mathematics II", faculty: "Dr. S. Ramesh", room: "C-101" },
    { code: "BCS202", name: "Engineering Chemistry", faculty: "Prof. L. Meena", room: "C-101" },
    { code: "BCS203", name: "C Programming", faculty: "Prof. K. Arun", room: "Lab-1" },
  ],
  3: [
    { code: "BCS301", name: "Data Structures", faculty: "Dr. R. Meenakshi", room: "C-201" },
    { code: "BCS302", name: "Digital Logic Design", faculty: "Prof. H. Anitha", room: "C-201" },
    { code: "BCS303", name: "Object Oriented Programming", faculty: "Prof. M. Karthik", room: "C-202" },
  ],
  4: [
    { code: "BCS401", name: "Design and Analysis of Algorithms", faculty: "Dr. A. Nithya", room: "C-201" },
    { code: "BCS402", name: "Operating Systems", faculty: "Prof. K. Arun", room: "C-201" },
    { code: "BCS403", name: "Database Management Systems", faculty: "Dr. S. Priya", room: "C-202" },
  ],
  5: CSE_SUBJECTS,
  6: [
    { code: "BCS601", name: "Computer Networks", faculty: "Prof. V. Ganesh", room: "C-301" },
    { code: "BCS602", name: "Software Engineering", faculty: "Dr. A. Nithya", room: "C-301" },
    { code: "BCS603", name: "Web Technologies", faculty: "Prof. M. Karthik", room: "Lab-1" },
  ],
  7: [
    { code: "BCS701", name: "Machine Learning", faculty: "Dr. P. Divya", room: "C-401" },
    { code: "BCS702", name: "Cloud Computing", faculty: "Prof. S. Rahul", room: "C-401" },
    { code: "BCS703", name: "Big Data Analytics", faculty: "Dr. L. Shalini", room: "C-402" },
  ],
  8: [
    { code: "BCS801", name: "Major Project", faculty: "Project Guide", room: "Lab-2" },
    { code: "BCS802", name: "Internship", faculty: "Internship Coordinator", room: "C-401" },
    { code: "BCS803", name: "Professional Elective", faculty: "Dr. T. Kavya", room: "C-401" },
  ],
};

/** Activities that are not subjects. */
const ACTIVITY_LABELS: Record<string, string> = {
  LIB: "Library",
  PE: "Physical Education",
  "MINI PROJ": "Mini Project",
  SPORTS: "Sports",
  "CN LAB": "CN Lab",
};

/** Simple demo subjects for the other departments (Semester V). */
const SIMPLE_SUBJECTS: Record<string, { code: string; name: string; faculty: string; room: string }[]> = {
  ISE: [
    { code: "IS501", name: "Database Management Systems", faculty: "Prof. S. Rahul", room: "I-201" },
    { code: "IS502", name: "Computer Networks", faculty: "Dr. T. Kavya", room: "I-201" },
    { code: "IS503", name: "Software Engineering", faculty: "Prof. R. Deepak", room: "I-202" },
  ],
  AIML: [
    { code: "AI501", name: "Machine Learning", faculty: "Dr. P. Divya", room: "A-201" },
    { code: "AI502", name: "Deep Learning", faculty: "Prof. S. Rahul", room: "A-201" },
    { code: "AI503", name: "Natural Language Processing", faculty: "Dr. T. Kavya", room: "A-202" },
  ],
  ECE: [
    { code: "EC501", name: "Digital Signal Processing", faculty: "Dr. G. Suresh", room: "E-201" },
    { code: "EC502", name: "VLSI Design", faculty: "Prof. H. Anitha", room: "E-201" },
    { code: "EC503", name: "Communication Systems", faculty: "Dr. J. Prakash", room: "E-202" },
  ],
  EEE: [
    { code: "EE501", name: "Power Systems", faculty: "Dr. M. Balaji", room: "P-201" },
    { code: "EE502", name: "Control Systems", faculty: "Prof. R. Sangeetha", room: "P-201" },
    { code: "EE503", name: "Electrical Machines", faculty: "Dr. K. Vimal", room: "P-202" },
  ],
  MBA: [
    { code: "MB501", name: "Marketing Management", faculty: "Dr. S. Ramesh", room: "M-201" },
    { code: "MB502", name: "Financial Management", faculty: "Prof. A. Kavitha", room: "M-201" },
    { code: "MB503", name: "Business Analytics", faculty: "Prof. P. Nandini", room: "M-202" },
  ],
};

function dateOnly(d: Date) {
  return d.toISOString().slice(0, 10);
}

function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function seed(database: Database.Database) {
  const count = database.prepare("SELECT COUNT(*) AS n FROM departments").get() as { n: number };
  if (count.n > 0) return;

  const insertDept = database.prepare("INSERT INTO departments (code, name) VALUES (?, ?)");
  const insertSubject = database.prepare(
    "INSERT INTO subjects (department_id, semester, code, name, faculty, room) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const insertSlot = database.prepare(
    `INSERT INTO timetable (department_id, semester, subject_id, label, day, period, start_time, end_time, room, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertAnnouncement = database.prepare(
    `INSERT INTO announcements (department_id, semester, title, body, category, event_date, location, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const now = new Date();

  const seedTx = database.transaction(() => {
    const deptIds: Record<string, number> = {};
    for (const dept of DEPARTMENTS) {
      deptIds[dept.code] = Number(insertDept.run(dept.code, dept.name).lastInsertRowid);
    }

    /* ── CSE: every semester (Semester V uses the real timetable) ── */
    const cseId = deptIds["CSE"];
    for (let sem = 1; sem <= 8; sem++) {
      const subjects = CSE_SEMESTER_SUBJECTS[sem];
      const ids: Record<string, number> = {};
      for (const s of subjects) {
        ids[s.code] = Number(
          insertSubject.run(cseId, sem, s.code, s.name, s.faculty, s.room).lastInsertRowid
        );
      }

      if (sem === 5) {
        for (const [day, period, key] of CSE_TIMETABLE) {
          const slot = PERIODS.find((p) => p.period === period)!;
          const subjectId = ids[key] ?? null;
          const label = subjectId ? null : ACTIVITY_LABELS[key] ?? key;
          const room = subjectId
            ? subjects.find((s) => s.code === key)?.room ?? null
            : null;
          insertSlot.run(cseId, sem, subjectId, label, day, period, slot.start, slot.end, room, null);
        }
      } else {
        for (let day = 1; day <= 5; day++) {
          for (let p = 0; p < 3; p++) {
            const idx = (day + p) % subjects.length;
            const slot = PERIODS[p];
            insertSlot.run(
              cseId,
              sem,
              ids[subjects[idx].code],
              null,
              day,
              slot.period,
              slot.start,
              slot.end,
              subjects[idx].room,
              null
            );
          }
        }
      }
    }

    /* ── Other departments: simple Semester V demo ── */
    for (const [code, subjects] of Object.entries(SIMPLE_SUBJECTS)) {
      const deptId = deptIds[code];
      const ids: number[] = [];
      for (const s of subjects) {
        ids.push(
          Number(insertSubject.run(deptId, 5, s.code, s.name, s.faculty, s.room).lastInsertRowid)
        );
      }
      for (let day = 1; day <= 5; day++) {
        for (let p = 0; p < 3; p++) {
          const idx = (day + p) % subjects.length;
          const slot = PERIODS[p];
          insertSlot.run(
            deptId,
            5,
            ids[idx],
            null,
            day,
            slot.period,
            slot.start,
            slot.end,
            subjects[idx].room,
            null
          );
        }
      }
    }

    /* ── Announcements ── */
    const ann = (
      title: string,
      body: string,
      category: string,
      days: number,
      location: string | null,
      deptId: number | null,
      semester: number | null
    ) =>
      insertAnnouncement.run(
        deptId,
        semester,
        title,
        body,
        category,
        dateOnly(addDays(now, days)),
        location,
        new Date().toISOString()
      );

    ann(
      "Campus Placement Drive — TCS",
      "Pre-placement talk and interviews for final-year students. Carry your resume and college ID.",
      "event",
      2,
      "Placement Cell",
      null,
      null
    );
    ann(
      "BCET Tech Fest — Innovate 2026",
      "Paper presentations, project expo and coding contests. Open to all departments.",
      "event",
      4,
      "Main Auditorium",
      null,
      null
    );
    ann(
      "Annual Sports Meet",
      "Track and field events, volleyball, kabaddi and basketball. Register with the sports secretary.",
      "sports",
      6,
      "College Ground",
      null,
      null
    );
    ann(
      "Cultural Fest — Rhythm 2026",
      "Dance, music, drama and fashion show. Three days of performances.",
      "cultural",
      12,
      "Open Air Theatre",
      null,
      null
    );
    ann(
      "Internal Assessment II begins",
      "IA-II for all departments. Check the notice board for the detailed schedule.",
      "exam",
      7,
      null,
      null,
      null
    );
    ann(
      "Last date to pay semester fees",
      "Pay at the accounts office or online through the student portal.",
      "deadline",
      15,
      null,
      null,
      null
    );
    ann(
      "College Foundation Day",
      "No classes. Celebrations in the main auditorium from 10 AM.",
      "holiday",
      21,
      null,
      null,
      null
    );
    ann(
      "Semester-end examinations begin",
      "Timetable will be published two weeks in advance on the VTU portal.",
      "exam",
      30,
      null,
      null,
      null
    );
    ann(
      "Mini Project review — Phase 1",
      "Submit your project synopsis and progress report to your guide.",
      "deadline",
      5,
      null,
      cseId,
      5
    );
    ann(
      "CN Lab record submission",
      "Complete and submit the Computer Network lab record before Friday.",
      "deadline",
      3,
      "Lab-1",
      cseId,
      5
    );
  });

  seedTx();
}

/* Initialise after all seed constants above are defined (avoids TDZ). */
export const db: Database.Database = globalThis.__collegeDb ?? createDb();
if (!globalThis.__collegeDb) globalThis.__collegeDb = db;
