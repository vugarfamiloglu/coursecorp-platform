import { db } from './db.ts';
import { config } from './config.ts';
import { log } from './logbus.ts';
import * as data from './data.ts';

const DAY = 86_400_000;

const LEARNERS = [
  ['Aysel Mammadova', 'aysel@coursecorp.test', 'Engineering'],
  ['David Chen', 'david@coursecorp.test', 'Engineering'],
  ['Lena Fischer', 'lena@coursecorp.test', 'Finance'],
  ['Omar Farid', 'omar@coursecorp.test', 'Operations'],
  ['Sara Quinn', 'sara@coursecorp.test', 'Sales'],
  ['Nina Patel', 'nina@coursecorp.test', 'People'],
];

// [title, category, level, pass, desc, lessons[[title,type,dur]], questions[[prompt,[opts],correct]]]
const COURSES: any[] = [
  ['Security Awareness Essentials', 'Security', 'Beginner', 70, 'Recognise phishing, handle data safely and keep company systems secure.',
    [['Why security matters', 'video', 480], ['Spotting phishing emails', 'video', 600], ['Handling sensitive data', 'pdf', 0], ['Passwords & MFA', 'video', 420]],
    [['What is the safest action for an unexpected attachment?', ['Open it to check', 'Report it to IT', 'Forward to a colleague', 'Reply asking if it is safe'], 1],
     ['Which makes the strongest password?', ['Your birthday', 'password123', 'A long unique passphrase', 'Your pet name'], 2],
     ['MFA protects you by…', ['Making login faster', 'Adding a second verification factor', 'Hiding your password', 'Encrypting your screen'], 1]]],
  ['GDPR & Data Compliance', 'Compliance', 'Intermediate', 75, 'Understand data-protection obligations and lawful processing of personal data.',
    [['Principles of GDPR', 'video', 540], ['Lawful bases for processing', 'pdf', 0], ['Data subject rights', 'video', 510]],
    [['How long can you keep personal data?', ['Forever', 'Only as long as necessary', 'Exactly 1 year', 'Until the person asks'], 1],
     ['A data subject can request…', ['A pay rise', 'Access to their data', 'Other people’s data', 'Nothing'], 1]]],
  ['Effective Team Leadership', 'Leadership', 'Intermediate', 70, 'Lead high-performing teams with clear goals, feedback and delegation.',
    [['Setting clear goals', 'video', 600], ['Giving feedback', 'video', 480], ['Delegation that works', 'pdf', 0], ['Running 1:1s', 'video', 450]],
    [['Good feedback is…', ['Vague and rare', 'Specific and timely', 'Only negative', 'Always public'], 1],
     ['Delegation means…', ['Doing it all yourself', 'Assigning ownership with support', 'Ignoring the task', 'Micromanaging'], 1]]],
  ['Clean Code Fundamentals', 'Engineering', 'Advanced', 80, 'Write readable, maintainable code your teammates will thank you for.',
    [['Naming things', 'video', 420], ['Small functions', 'video', 510], ['Refactoring safely', 'pdf', 0]],
    [['A function should ideally…', ['Do many things', 'Do one thing well', 'Be over 500 lines', 'Avoid names'], 1],
     ['Good names are…', ['Single letters', 'Self-descriptive', 'Random', 'All uppercase'], 1]]],
  ['New Hire Onboarding', 'Onboarding', 'Beginner', 60, 'Everything a new joiner needs in their first week at the company.',
    [['Welcome & values', 'video', 360], ['Tools & accounts', 'pdf', 0], ['Who’s who', 'video', 300]],
    [['Where do you request software access?', ['Slack DM the CEO', 'The IT portal', 'Sticky note', 'Nowhere'], 1]]],
  ['Consultative Selling', 'Sales', 'Intermediate', 70, 'Sell by understanding customer problems, not by pushing features.',
    [['Discovery questions', 'video', 540], ['Handling objections', 'video', 480], ['Closing with value', 'pdf', 0]],
    [['Discovery is about…', ['Talking non-stop', 'Understanding the customer', 'Discounting fast', 'Skipping to price'], 1],
     ['An objection is…', ['A dead end', 'A chance to clarify value', 'A reason to give up', 'An insult'], 1]]],
];

export function isEmpty(): boolean {
  return (db().prepare('SELECT COUNT(*) c FROM users').get() as { c: number }).c === 0;
}

export function ensureSeeded(): void {
  if (isEmpty()) seedDemo();
}

export function seedDemo(): void {
  data.createUser('Platform Admin', config.adminEmail, config.adminPassword, 'admin', 'People');
  const learners = LEARNERS.map(([n, e, d]) => data.createUser(n, e, 'Learn1234!', 'learner', d));

  const courses = COURSES.map(([title, cat, level, pass, desc, lessons, questions]) => {
    const c = data.createCourse(title, desc, cat, level, pass);
    (lessons as any[]).forEach(([lt, type, dur]) => data.addLesson(c.id, lt, type, '', dur));
    (questions as any[]).forEach(([p, opts, correct]) => data.addQuestion(c.id, p, opts, correct));
    return c;
  });

  // realistic progress: each learner enrolled in 2-4 courses, some completed
  learners.forEach((u, li) => {
    const picks = courses.filter((_, ci) => (ci + li) % 2 === 0 || ci === li % courses.length);
    picks.forEach((c, idx) => {
      data.enroll(u.id, c.id);
      const lessons = data.lessonsForCourse(c.id);
      const finish = (li + idx) % 3 !== 2; // ~2/3 complete the course
      const upTo = finish ? lessons.length : Math.max(1, Math.floor(lessons.length / 2));
      lessons.slice(0, upTo).forEach((l) => data.completeLesson(u.id, c.id, l.id));
      if (finish) {
        const qs = data.questionsForCourse(c.id);
        data.submitQuiz(u.id, c.id, qs.map((q) => q.correct_index)); // pass
        // backdate completion + certificate across recent months for the trend chart
        const back = Date.now() - ((li + idx) % 6) * 30 * DAY - DAY;
        const e = data.getEnrollment(u.id, c.id)!;
        db().prepare('UPDATE enrollments SET completed_at=? WHERE id=?').run(back, e.id);
        db().prepare('UPDATE certificates SET issued_at=? WHERE user_id=? AND course_id=?').run(back, u.id, c.id);
      }
    });
  });

  log('info', 'system', 'Demo workspace seeded');
}
