import { Candidate, CandidateStage } from '../models/candidate.model';
import { CodingAnswer, CodingResult } from '../models/coding-result.model';
import { CodingQuestion } from '../models/coding-question.model';
import { FormAnswer } from '../models/form-answer.model';
import { FormQuestion } from '../models/form-question.model';
import { IntegrityFlag } from '../models/integrity-flag.model';
import { InterviewAnswer } from '../models/interview-answer.model';
import { IntegrityRisk, InterviewMode, InterviewResult } from '../models/interview-result.model';
import { InterviewSetup } from '../models/interview-setup.model';
import { ResumeReport } from '../models/resume-report.model';
import { ResumeMatchService } from '../services/resume-match.service';
import { TestAnswer } from '../models/test-answer.model';
import { WorkHistory } from '../models/work-history.model';
import { ASSESSMENT_SETUPS } from './mock-assessments';
import { CODING_SETUPS, SAMPLE_CODE, WEAK_CODE, WEAK_OUTPUT } from './mock-coding';
import { CITIES } from './mock-data';
import { daysFromToday, steady } from './mock-dates';
import { FORM_SETUPS } from './mock-forms';
import { RESUME_SETUPS } from './mock-resumes';
import { INTERVIEW_SETUPS, SAMPLE_AI_FOLLOW_UP, buildDefaultInterview } from './mock-interviews';

type Band = 'strong' | 'average' | 'weak';

interface InterviewSeed {
  scores: [number, number, number, number];
  mode: InterviewMode;
  risk: IntegrityRisk;
}

interface PassedSeed {
  name: string;
  testScore: number | null;
  /** Ids of the coding questions they only half solved. Leave out when they have not taken the coding test. */
  weakCode?: string[];
  testFlags?: IntegrityFlag[];
  resumeMatch: number;
  stage: CandidateStage;
  interview: InterviewSeed | null;
}

interface AnswerSeed {
  answer: string;
  note: string;
}

const STARTS = [70, 225, 440, 650];
const COMPANIES = [
  'Finedge', 'CloudNest', 'Routely', 'MediTrack', 'ShopKart Labs', 'Kirana Connect', 'BluePeak', 'Saral Soft', 'UrbanThali', 'GreenGrid',
];
const NOTICE = ['30 days', '60 days', 'Immediate', '15 days', '30 days', '90 days'];

type AnswerSet = Record<string, AnswerSeed>;

/** Answers are matched to questions by id: q for Java, f for frontend, d for every other job. */
const ANSWERS: Record<Band, AnswerSet> = {
  strong: {
    q1: { answer: 'I built the refund service at my current company. I designed the tables, wrote the API, and moved the bank calls into a queue so a slow bank did not block customers.', note: 'Gives a clear personal role and a real design choice.' },
    q2: { answer: 'First I check whether it is every request or only some. Then I compare the trace with last week, look at slow queries, and check recent releases. Usually it is a missing index or a new call inside a loop.', note: 'Narrows the problem before changing anything.' },
    q3: { answer: 'I would put a unique rule on room and date in the database, so the second booking fails even if two servers try together. Then I show that guest a clear message.', note: 'Correct. Protects the data in the database, not only in code.' },
    q4: { answer: 'A teammate wanted microservices for a small product. I asked what problem it solved, and we listed the costs together. We kept one app and agreed on when to split it.', note: 'Listens, uses facts, and reaches a shared decision.' },
    f1: { answer: 'I record a profile first. Last time, drawing the rows was the slow part, so I rendered only the rows on screen. Scrolling went from jerky to smooth.', note: 'Measures before fixing, and gives a result.' },
    f2: { answer: 'It opens with Enter, moves with the arrow keys and closes with Escape. Focus returns to the button, and a screen reader hears the selected option.', note: 'Covers every key and the screen reader.' },
    d1: { answer: 'Our team lost hours every Monday copying figures by hand. I mapped the steps, built a simpler process, and trained everyone. It now takes ten minutes, and the other branch uses it too.', note: 'Real work, a clear personal part, and a measured result.' },
    d2: { answer: 'Customers complained at random, or so it seemed. I wrote down the time of each complaint and saw they all came after the evening update. We moved the update to 2 am and the complaints stopped.', note: 'Finds the cause with evidence, then fixes it.' },
    d3: { answer: 'My manager wanted to launch on Friday. I showed two risks and offered a smaller launch. We agreed on that, and added the rest a week later.', note: 'Disagrees with respect and offers another way.' },
  },
  average: {
    q1: { answer: 'I worked on an inventory service in Spring Boot. I mostly added endpoints and fixed bugs. A senior designed the main parts.', note: 'Honest, but the personal contribution is small.' },
    q2: { answer: 'I would look at the logs and then the database. Maybe add caching if the query is slow.', note: 'Reasonable start, but suggests a fix before finding the cause.' },
    q3: { answer: 'I would use a synchronized method, or check the room again before saving.', note: 'Works on one server only. Misses the case with several servers.' },
    q4: { answer: 'We disagreed on naming once. We asked the lead and followed what they said.', note: 'A small example, with little detail about their own part.' },
    f1: { answer: 'I would add paging so there are fewer rows.', note: 'A fair fix, but does not measure first.' },
    f2: { answer: 'I would add a tab index and some key events.', note: 'Right direction. Misses focus and labels.' },
    d1: { answer: 'I helped my team finish a large project on time. I did my tasks and supported others when they were busy.', note: 'Positive, but the personal part is not clear.' },
    d2: { answer: 'We had a problem with late work. We spoke to the team and after some time it got better.', note: 'Does not explain the cause.' },
    d3: { answer: 'I had a different opinion from a colleague, but we spoke and moved on.', note: 'A short example without the outcome.' },
  },
  weak: {
    q1: { answer: 'I have used Spring Boot in a course project. It had login and some pages.', note: 'No production experience described.' },
    q2: { answer: 'I would restart the server and see if it becomes faster.', note: 'Does not look for the cause.' },
    q3: { answer: 'The frontend can disable the button after one click.', note: 'Does not prevent two guests booking together.' },
    q4: { answer: 'I do not usually disagree with people.', note: 'No example given.' },
    f1: { answer: 'I would use a faster computer to test it.', note: 'Does not address the problem.' },
    f2: { answer: 'People can use the mouse for that.', note: 'Misses the point of the question.' },
    d1: { answer: 'I am proud of all my work.', note: 'No example given.' },
    d2: { answer: 'I usually ask my senior when something is hard.', note: 'Does not describe a problem or a solution.' },
    d3: { answer: 'I do not usually disagree with people.', note: 'No example given.' },
  },
};

const RAHUL: AnswerSet = {
  q1: { answer: 'At Routely I built the seat-hold service. It keeps a seat for ten minutes while the customer pays. I wrote the API and the expiry job, and I was on call for it for a year.', note: 'Owned the service from design to support. Explains why it existed.' },
  q2: { answer: 'I would check if all endpoints are slow or only this one. Then I open a trace for a slow request. Last time it was an ORM change that ran one query per row, and a join fixed it.', note: 'Clear order of checks, backed by a real case.' },
  q3: { answer: 'A unique constraint on room and date. If the insert fails, the second guest sees that the room was just taken. I would not trust a check in code alone.', note: 'Correct, and explains why a check in code is not enough.' },
  q4: { answer: 'I wanted to rewrite our pricing code and a teammate did not. They showed me the edge cases it handled. We agreed to add tests first, then change it in parts.', note: 'Admits being partly wrong and describes the compromise.' },
};

const SNEHA: AnswerSet = {
  q1: { answer: 'I lead the payouts service at Finedge. It pays 3,000 merchants a day. I redesigned it so each payout has its own key, and a retry can never pay anyone twice.', note: 'Strong ownership and a precise technical reason.' },
  q2: { answer: 'I would first ask what changed. Then compare slow and normal requests by database time, outside calls and garbage collection. I only change something when I can explain the 3.8 extra seconds.', note: 'Very structured. Insists on explaining the whole delay.' },
  q3: { answer: 'The database should decide. A unique constraint for single nights, and for date ranges an exclusion constraint in PostgreSQL. Then I test it with parallel requests.', note: 'Goes beyond the expected answer and includes testing.' },
  q4: { answer: 'A colleague and I disagreed about using Kafka. I built a small test with our real volume. It showed a simple queue was enough, and they agreed.', note: 'Settles the disagreement with evidence.' },
};

const HIGH_RISK_FLAGS: IntegrityFlag[] = [
  { time: '03:52', label: 'Second voice', detail: 'Another voice was heard for 6 seconds before the answer began.' },
  { time: '07:31', label: 'Second voice', detail: 'Another voice was heard for 4 seconds.' },
  { time: '07:48', label: 'Left the window', detail: 'The interview window was in the background for 19 seconds.' },
];

const MEDIUM_RISK_FLAGS: IntegrityFlag[] = [
  { time: '05:10', label: 'Left the window', detail: 'The interview window was in the background for 5 seconds.' },
];

const SUMMARIES: Record<Band, string> = {
  strong: 'Gives specific examples from real work and explains the reasons behind each choice.',
  average: 'Understands the basics. Answers are often general and miss harder cases.',
  weak: 'Little hands-on experience shown. Most answers did not address the question fully.',
};

const CUSTOM_ANSWERS = new Map<string, AnswerSet>([
  ['Rahul Verma', RAHUL],
  ['Sneha Iyer', SNEHA],
]);

const FLAGS: Record<IntegrityRisk, IntegrityFlag[]> = {
  low: [],
  medium: MEDIUM_RISK_FLAGS,
  high: HIGH_RISK_FLAGS,
};

const round = (value: number): number => Math.round(value * 10) / 10;

const toBand = (overall: number): Band => (overall >= 7.5 ? 'strong' : overall >= 6 ? 'average' : 'weak');

const interviewFor = (jobId: string): InterviewSetup => INTERVIEW_SETUPS[jobId] ?? buildDefaultInterview(jobId);

const buildInterview = (jobId: string, name: string, seed: InterviewSeed, serial: number): InterviewResult => {
  const { skills, scripts } = interviewFor(jobId);
  const overall = round(skills.reduce((sum, skill, index) => sum + (seed.scores[index] * skill.weight) / 100, 0));
  const band = toBand(overall);
  const seeds = CUSTOM_ANSWERS.get(name) ?? ANSWERS[band];
  const scoreBySkill = new Map(skills.map((skill, index) => [skill.id, seed.scores[index]]));
  const evidence = new Map<string, string>([['communication', 'Rated from how clear and ordered the answers were.']]);
  const answers: InterviewAnswer[] = scripts[seed.mode].questions.map((question, index) => {
    const { answer, note } = seeds[question.id] ?? ANSWERS[band]['d1'];
    evidence.set(question.skillId, note);
    return {
      question: question.text,
      expected: question.expected,
      answer,
      note,
      score: scoreBySkill.get(question.skillId) ?? overall,
      startsAt: STARTS[index],
    };
  });
  return {
    mode: seed.mode,
    durationSeconds: (seed.mode === 'video' ? 780 : 540) + Math.floor(steady(serial, 21) * 110),
    overall,
    risk: seed.risk,
    flags: FLAGS[seed.risk],
    summary: SUMMARIES[band],
    answers,
    ratings: skills.map((skill, index) => ({
      skillId: skill.id,
      name: skill.name,
      score: seed.scores[index],
      evidence: evidence.get(skill.id) ?? '',
    })),
  };
};

const ORIGINAL_TEXT = new Map(
  [...Object.values(INTERVIEW_SETUPS), buildDefaultInterview('')]
    .flatMap((setup) => setup.scripts.video.questions)
    .map((question) => [question.id, question.text]),
);

/** What our sample candidate says. Questions that HR wrote or changed get a placeholder answer. */
const SAMPLE_ANSWERS = new Map<string, string>([
  ['q1', 'I built the booking reminder service at CloudNest. I wrote the API, the scheduler and the tests, and I look after it in production.'],
  ['q2', 'I would check if every request is slow or only some. Then I look at a trace to see whether the time goes to the database or an outside call.'],
  ['q3', 'I would add a unique constraint on room and date, so the database rejects the second booking even when both arrive together.'],
  ['q4', 'We disagreed about skipping tests for a deadline. I suggested testing only the payment part, and we both agreed to that.'],
  ['What would you check first if the database looks healthy?', 'The outside calls. I would look at their timings, and check that they have a timeout.'],
  [SAMPLE_AI_FOLLOW_UP, 'I would start smaller, and agree on how to measure the result before building anything.'],
  ['d1', 'I set up our reminder messages. I planned it, built it and measured it. Missed bookings went down by a fifth in two months.'],
  ['d2', 'Orders were sometimes sent twice. I compared the times of each case and found that a slow reply caused a second click.'],
  ['d3', 'A colleague wanted to skip testing to save time. I listened, and we agreed to test only the risky part.'],
  ['f1', 'I would record a profile first. If drawing the rows is the slow part, I would render only the rows on screen.'],
  ['f2', 'It needs to open with Enter, move with the arrow keys and close with Escape. Focus goes back to the button, and it needs a label.'],
].map(([id, answer]) => [ORIGINAL_TEXT.get(id) ?? id, answer]));

const PLACEHOLDER_ANSWER = 'This is a placeholder answer. In the real interview, the words you say will appear here.';

export const sampleAnswer = (questionText: string): string => SAMPLE_ANSWERS.get(questionText) ?? PLACEHOLDER_ANSWER;

/** Sample result for someone who takes the interview in the prototype, based on HR's own setup. */
export const buildSampleInterview = (setup: InterviewSetup, mode: InterviewMode, seconds: number): InterviewResult => {
  const questions = setup.scripts[mode].questions.flatMap((question) => {
    if (question.followUp === 'none') {
      return [question];
    }
    const text = question.followUp === 'mine' ? question.followUpText : SAMPLE_AI_FOLLOW_UP;
    return [question, { ...question, text }];
  });
  const scores = [8.1, 8.3, 7.8, 8.0];
  const ratings = setup.skills.map((skill, index) => ({
    skillId: skill.id,
    name: skill.name,
    score: scores[index % scores.length],
    evidence: 'Sample score. Our AI will explain it from the answers.',
  }));
  const overall = round(setup.skills.reduce((sum, skill, index) => sum + (ratings[index].score * skill.weight) / 100, 0));
  const spacing = Math.floor(seconds / (questions.length + 1));
  return {
    mode,
    durationSeconds: seconds,
    overall,
    risk: 'low',
    flags: [],
    summary: 'Sample result. The answers would be compared with the expected answers you wrote.',
    ratings,
    answers: questions.map((question, index) => ({
      question: question.text,
      expected: question.expected,
      answer: sampleAnswer(question.text),
      note: 'Sample score. Our AI will compare the answer with what you expect.',
      score: ratings.find((rating) => rating.skillId === question.skillId)?.score ?? overall,
      startsAt: spacing * (index + 1),
    })),
  };
};

/** Picks wrong answers so the marks add up to the given score. */
const buildTestAnswers = (jobId: string, score: number): TestAnswer[] => {
  const questions = ASSESSMENT_SETUPS[jobId].questions;
  let toLose = 10 - score;
  const missed = new Set<string>();
  [...questions].sort((first, second) => second.marks - first.marks).forEach((question) => {
    if (question.marks <= toLose) {
      toLose -= question.marks;
      missed.add(question.id);
    }
  });
  return questions.map((question) => {
    const answerIndex = question.answerIndex ?? 0;
    const isCorrect = !missed.has(question.id);
    return {
      question: question.text,
      correct: question.options[answerIndex],
      chosen: question.options[isCorrect ? answerIndex : (answerIndex + 1) % question.options.length],
      marks: question.marks,
      isCorrect,
    };
  });
};

const JAVA_PASSED: PassedSeed[] = [
  { name: 'Rahul Verma', testScore: 8.5, resumeMatch: 91, stage: 'shortlisted', interview: { scores: [8.6, 8.2, 8.5, 8.3], mode: 'video', risk: 'low' } },
  { name: 'Sneha Iyer', testScore: 9.5, resumeMatch: 94, stage: 'shortlisted', interview: { scores: [9.0, 8.6, 8.9, 8.5], mode: 'video', risk: 'low' } },
  { name: 'Vikram Rao', testScore: 9, resumeMatch: 82, stage: 'interview-passed', interview: { scores: [9.2, 8.0, 8.8, 8.1], mode: 'video', risk: 'high' } },
  { name: 'Meera Nair', testScore: 8.5, resumeMatch: 88, stage: 'interview-passed', interview: { scores: [8.0, 8.4, 7.9, 8.2], mode: 'phone', risk: 'low' } },
  { name: 'Arjun Mehta', testScore: 9, resumeMatch: 79, stage: 'interview-passed', interview: { scores: [8.3, 7.2, 8.0, 7.4], mode: 'video', risk: 'medium' } },
  { name: 'Farah Siddiqui', testScore: 8, resumeMatch: 85, stage: 'interview-passed', interview: { scores: [7.6, 8.3, 7.4, 7.9], mode: 'video', risk: 'low' } },
  ...(
    [
      ['Karan Malhotra', 10, 7.4, 6.5, 7.2, 6.8], ['Divya Pillai', 8.5, 7.0, 7.8, 6.9, 7.5], ['Rohan Das', 8, 6.8, 7.1, 6.6, 7.0],
      ['Ananya Bose', 9, 7.2, 6.9, 7.0, 7.3], ['Imran Sheikh', 8, 6.4, 7.4, 6.2, 7.6], ['Pooja Reddy', 8.5, 6.9, 6.7, 6.5, 7.1],
      ['Nikhil Joshi', 8, 6.1, 6.6, 6.0, 6.9], ['Tanvi Kulkarni', 8.5, 6.6, 7.5, 6.3, 7.2], ['Joseph Thomas', 8, 5.9, 6.8, 5.7, 7.0],
      ['Aditya Singh', 9, 6.7, 5.8, 6.9, 6.1], ['Lakshmi Menon', 8, 5.6, 7.0, 5.9, 7.4], ['Harish Gowda', 8, 5.4, 6.0, 5.5, 6.3],
      ['Neha Agarwal', 8.5, 5.8, 6.2, 5.6, 6.5], ['Sameer Qureshi', 8, 5.0, 5.9, 5.2, 6.0],
    ] as [string, number, number, number, number, number][]
  ).map(([name, testScore, ...scores], index): PassedSeed => ({
    name,
    testScore,
    resumeMatch: 80 - index * 2,
    stage: 'interview-failed',
    interview: { scores: scores as [number, number, number, number], mode: index % 3 === 0 ? 'phone' : 'video', risk: index === 4 ? 'medium' : 'low' },
  })),
];

const PASTE_FLAGS: IntegrityFlag[] = [
  { time: '06:12', label: 'Tried to paste', detail: 'Coding test: 248 characters, starting with "const totals = words.reduce(". It was blocked.' },
  { time: 'Total', label: 'Left the window', detail: '3 times during the coding test.' },
];

/** People who stopped at each step before the interview, so every kind of result has an example. */
const FRONTEND_STOPPED: Partial<PassedSeed>[] = [
  { stage: 'coding-failed', testScore: 8.5, weakCode: ['top-searches', 'brackets'] },
  { stage: 'coding-failed', testScore: 8, weakCode: ['top-searches', 'brackets'], testFlags: [PASTE_FLAGS[1]] },
  { stage: 'form-failed', testScore: null },
  { stage: 'form-failed', testScore: null },
  { stage: 'test-invited', testScore: 9 },
  { stage: 'resume-failed', testScore: null },
  { stage: 'resume-failed', testScore: null },
];

const FRONTEND_PASSED: PassedSeed[] = [
  { name: 'Ritika Sen', weakCode: [], testScore: 9, resumeMatch: 92, stage: 'shortlisted', interview: { scores: [8.7, 8.4, 8.2, 8.8], mode: 'video', risk: 'low' } },
  { name: 'Manav Kapoor', weakCode: ['brackets'], testScore: 8.5, resumeMatch: 86, stage: 'interview-passed', interview: { scores: [8.1, 7.6, 7.9, 7.8], mode: 'video', risk: 'low' } },
  { name: 'Asha Fernandes', weakCode: [], testFlags: PASTE_FLAGS, testScore: 9.5, resumeMatch: 84, stage: 'interview-passed', interview: { scores: [7.9, 8.3, 7.7, 8.0], mode: 'video', risk: 'medium' } },
  { name: 'Dev Chatterjee', weakCode: ['top-searches'], testScore: 8, resumeMatch: 75, stage: 'interview-failed', interview: { scores: [6.4, 6.9, 6.1, 7.2], mode: 'video', risk: 'low' } },
  ...['Zoya Ali', 'Pranav Hegde', 'Ishita Roy', 'Gaurav Saxena', 'Maria Dsouza'].map((name, index): PassedSeed => ({
    name,
    weakCode: index % 2 ? ['brackets'] : [],
    testScore: 8 + (index % 4) * 0.5,
    resumeMatch: 83 - index * 3,
    stage: 'interview-invited',
    interview: null,
  })),
];

/** How many people reached each stage. Everyone else did not pass the test. */
interface StagePlan {
  selected: number;
  shortlisted: number;
  passed: number;
  notSelected: number;
  failed: number;
  invited: number;
}

interface ApplicantPool {
  jobId: string;
  total: number;
  openDays: number;
  roles: string[];
  skills: string[];
  education: string[];
  ctc: [number, number];
  years: [number, number];
  task: string;
  people: PassedSeed[] | StagePlan;
}

const POOLS: ApplicantPool[] = [
  {
    jobId: 'java-developer', total: 100, openDays: 16, people: JAVA_PASSED, ctc: [6, 14], years: [2, 5],
    roles: ['Java Developer', 'Backend Engineer', 'Software Engineer'], task: 'Built and looked after backend services',
    skills: ['Java', 'Spring Boot', 'PostgreSQL', 'REST APIs', 'JUnit', 'Docker', 'Kafka'],
    education: ['B.Tech, Computer Science', 'MCA', 'B.E., Information Technology'],
  },
  {
    jobId: 'frontend-engineer', total: 42, openDays: 8, people: FRONTEND_PASSED, ctc: [5, 12], years: [2, 5],
    roles: ['Frontend Developer', 'UI Engineer', 'Web Developer'], task: 'Built customer-facing screens',
    skills: ['Angular', 'TypeScript', 'RxJS', 'HTML & CSS', 'REST APIs'],
    education: ['B.Tech, Computer Science', 'BCA', 'B.Sc., Computer Science'],
  },
  {
    jobId: 'product-designer', total: 56, openDays: 21, ctc: [8, 16], years: [2, 5],
    people: { selected: 0, shortlisted: 3, passed: 2, notSelected: 0, failed: 5, invited: 4 },
    roles: ['Product Designer', 'UX Designer', 'UI Designer'], task: 'Designed mobile and web screens from research to launch',
    skills: ['Figma', 'User research', 'Prototyping', 'Design systems', 'HTML & CSS'],
    education: ['B.Des', 'M.Des, Interaction Design', 'B.Arch'],
  },
  {
    jobId: 'data-analyst', total: 64, openDays: 25, ctc: [5, 9], years: [1, 3],
    people: { selected: 1, shortlisted: 2, passed: 3, notSelected: 0, failed: 6, invited: 3 },
    roles: ['Data Analyst', 'Business Analyst', 'Reporting Analyst'], task: 'Built weekly reports for the sales and finance teams',
    skills: ['SQL', 'Excel', 'Power BI', 'Python', 'Communication'],
    education: ['B.Sc., Statistics', 'B.Tech, Computer Science', 'MBA, Analytics'],
  },
  {
    jobId: 'sales-executive', total: 78, openDays: 28, ctc: [3, 7], years: [1, 3],
    people: { selected: 2, shortlisted: 3, passed: 2, notSelected: 1, failed: 7, invited: 5 },
    roles: ['Sales Executive', 'Field Sales Officer', 'Inside Sales Associate'], task: 'Met new customers and closed monthly targets',
    skills: ['Field sales', 'Negotiation', 'CRM tools', 'Communication'],
    education: ['BBA', 'B.Com', 'MBA, Marketing'],
  },
  {
    jobId: 'support-specialist', total: 48, openDays: 13, ctc: [2.5, 4.5], years: [0, 2],
    people: { selected: 1, shortlisted: 2, passed: 2, notSelected: 0, failed: 4, invited: 4 },
    roles: ['Support Associate', 'Customer Care Executive', 'Front Desk Associate'], task: 'Answered calls and chats, and solved customer problems',
    skills: ['Communication', 'Problem solving', 'CRM tools', 'Email support'],
    education: ['B.A., English', 'B.Com', 'Hotel Management Diploma'],
  },
  {
    jobId: 'marketing-intern', total: 88, openDays: 11, ctc: [1.2, 2.4], years: [0, 1],
    people: { selected: 2, shortlisted: 3, passed: 4, notSelected: 0, failed: 8, invited: 6 },
    roles: ['Student', 'Content Intern', 'Social Media Intern'], task: 'Wrote posts and tracked what worked',
    skills: ['Social media', 'Content writing', 'SEO', 'Canva', 'Communication'],
    education: ['BBA, final year', 'B.A., Mass Media', 'B.Com, final year'],
  },
  {
    jobId: 'android-developer', total: 31, openDays: 5, ctc: [8, 13], years: [2, 5],
    people: { selected: 0, shortlisted: 1, passed: 1, notSelected: 0, failed: 3, invited: 2 },
    roles: ['Android Developer', 'Mobile Engineer', 'App Developer'], task: 'Shipped Android apps used on low-cost phones',
    skills: ['Kotlin', 'Jetpack Compose', 'REST APIs', 'SQLite'],
    education: ['B.Tech, Computer Science', 'MCA', 'B.E., Electronics'],
  },
  {
    jobId: 'accounts-executive', total: 24, openDays: 3, ctc: [3, 5], years: [1, 3],
    people: { selected: 0, shortlisted: 0, passed: 1, notSelected: 0, failed: 2, invited: 3 },
    roles: ['Accounts Assistant', 'Junior Accountant', 'Accounts Executive'], task: 'Handled invoices, payouts and GST returns',
    skills: ['Tally', 'GST', 'Excel', 'Accounting'],
    education: ['B.Com', 'M.Com', 'CA Inter'],
  },
  {
    jobId: 'technical-writer', total: 40, openDays: 28, ctc: [3, 6], years: [1, 4],
    people: { selected: 1, shortlisted: 0, passed: 0, notSelected: 2, failed: 5, invited: 0 },
    roles: ['Technical Writer', 'Content Writer', 'Documentation Associate'], task: 'Wrote help articles and product guides',
    skills: ['Technical writing', 'Communication', 'HTML & CSS', 'Content writing'],
    education: ['B.A., English', 'B.Tech, Computer Science', 'M.A., Journalism'],
  },
];

const CLOSED_DAYS = 6;
const FIRST_NAMES = [
  'Aman', 'Bhavna', 'Chetan', 'Deepa', 'Esha', 'Faisal', 'Gita', 'Hemant', 'Indu', 'Jatin', 'Kavya', 'Lokesh', 'Megha', 'Nitin', 'Ojas',
  'Payal', 'Qasim', 'Rekha', 'Suresh', 'Tara', 'Uday', 'Varsha', 'Wasim', 'Yamini', 'Zubin', 'Aditi', 'Bilal', 'Charu', 'Dinesh', 'Elena',
  'Farhan', 'Garima', 'Harsh', 'Isha', 'Jaya', 'Kunal', 'Leela', 'Mohit', 'Naina', 'Omkar',
];
const LAST_NAMES = [
  'Patel', 'Yadav', 'Mishra', 'Shetty', 'Banerjee', 'Chauhan', 'Naidu', 'George', 'Gupta', 'Kaur', 'Desai', 'Pandey', 'Nambiar', 'Sinha', 'Bhatt',
  'Khanna', 'Varma', 'Ansari', 'Ghosh', 'Pawar', 'Mathew', 'Rathore', 'Bhosale', 'Jain', 'Tiwari', 'Kamath', 'Lobo', 'Solanki', 'Barua', 'Negi',
];
const LAST_NAME_SHIFT = 7;

/** No two generated people share a name. */
const personName = (serial: number): string => {
  const round = Math.floor(serial / FIRST_NAMES.length);
  return `${FIRST_NAMES[serial % FIRST_NAMES.length]} ${LAST_NAMES[(serial + round * LAST_NAME_SHIFT) % LAST_NAMES.length]}`;
};

const pick = <T>(items: T[], index: number, salt: number): T => items[Math.floor(steady(index, salt) * items.length)];
const between = ([low, high]: [number, number], index: number, salt: number): number => low + steady(index, salt) * (high - low);

const PASSING_TEST_SCORES = [7, 7, 8, 8, 8, 9, 9, 10];
const PASSING_BASE = 7.9;
const FAILING_BASE = 5.4;
/** Most people talk better than they code. Small enough to keep everyone on the same side of the pass mark. */
const SKILL_SHIFTS = [-0.3, 0.4, -0.2, 0.2];

const planInterview = (serial: number, passed: boolean): InterviewSeed => {
  const base = passed ? PASSING_BASE : FAILING_BASE;
  const score = (index: number): number => round(base + SKILL_SHIFTS[index] + steady(serial, index + 3) * 1.3);
  const chance = steady(serial, 7);
  return {
    scores: [score(0), score(1), score(2), score(3)],
    mode: steady(serial, 8) < 0.7 ? 'video' : 'phone',
    risk: chance < 0.07 ? 'high' : chance < 0.22 ? 'medium' : 'low',
  };
};

const expandPlan = (plan: StagePlan, firstSerial: number): PassedSeed[] => {
  const stages: [CandidateStage, number][] = [
    ['selected', plan.selected], ['shortlisted', plan.shortlisted], ['interview-passed', plan.passed],
    ['not-selected', plan.notSelected], ['interview-failed', plan.failed], ['interview-invited', plan.invited],
  ];
  return stages
    .flatMap(([stage, count]) => Array.from({ length: count }, () => stage))
    .map((stage, index): PassedSeed => {
      const serial = firstSerial + index;
      const passed = stage !== 'interview-failed' && stage !== 'not-selected';
      const interview = stage === 'interview-invited' ? null : planInterview(serial, passed);
      const isSafe = stage === 'selected' || stage === 'shortlisted';
      return {
        name: personName(serial),
        testScore: pick(PASSING_TEST_SCORES, serial, 9),
        resumeMatch: Math.round(between(passed ? [78, 96] : [62, 80], serial, 10)),
        stage,
        interview: interview && isSafe ? { ...interview, risk: 'low' } : interview,
      };
    });
};

const toEmail = (name: string): string => `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`;

const buildHistory = (pool: ApplicantPool, role: string, company: string, years: number, serial: number): WorkHistory[] => {
  const thisYear = new Date().getFullYear();
  const inCurrent = Math.max(1, Math.ceil(years / 2));
  const current = { role, company, period: `${thisYear - inCurrent} to now`, summary: pool.task };
  if (years <= inCurrent) {
    return [current];
  }
  const earlier = COMPANIES[(COMPANIES.indexOf(company) + 3) % COMPANIES.length];
  return [
    current,
    { role: `Junior ${pick(pool.roles, serial, 12)}`, company: earlier, period: `${thisYear - years} to ${thisYear - inCurrent}`, summary: 'Learned the basics and supported the wider team' },
  ];
};

/** More people apply in the days near the end, and few apply on Sundays. */
const appliedDaysAgo = (pool: ApplicantPool, seed: PassedSeed, serial: number): number => {
  const earliest = seed.interview ? 1 : 0;
  const daysAgo = earliest + Math.floor(steady(serial, 13) ** 1.15 * (pool.openDays - earliest));
  const isSunday = new Date(`${daysFromToday(-daysAgo)}T00:00`).getDay() === 0;
  const shift = Math.floor(steady(serial, 14) * 4);
  return isSunday && daysAgo - shift >= earliest ? daysAgo - shift : daysAgo;
};

const LOCAL_NAMES: [pattern: RegExp, names: string[]][] = [
  [/\b(totals|seen|times)\b/g, ['counts', 'tally', 'freq', 'popularity', 'byWord', 'hits']],
  [/\b(word|w|item|letter|c)\b/g, ['entry', 'x', 'value', 'current', 'ch', 'part']],
  [/\b(open|stack|only|list|unique)\b/g, ['pending', 'rest', 'queue', 'left', 'found', 'result']],
];

/** Each person names things their own way. */
const ownCode = (question: CodingQuestion, serial: number): string => {
  const versions = [question.solution, ...(SAMPLE_CODE[question.id] ?? [])];
  return LOCAL_NAMES.reduce((code, [pattern, names], index) => code.replace(pattern, pick(names, serial, 40 + index)), versions[serial % versions.length]);
};

const buildCoding = (jobId: string, weak: string[], serial: number): CodingResult => {
  const { questions, minutes } = CODING_SETUPS[jobId];
  const answers = questions.map((question): CodingAnswer => {
    const isWeak = weak.includes(question.id);
    const wrong = isWeak ? WEAK_OUTPUT[question.id] : {};
    const results = question.tests.map((test) => ({
      test, passed: !wrong[test.id], actual: wrong[test.id] ?? test.expected, error: null, logs: [],
    }));
    const passed = results.filter((result) => result.passed).length;
    return {
      title: question.title,
      prompt: question.prompt,
      code: isWeak ? WEAK_CODE[question.id] : ownCode(question, serial),
      solution: question.solution,
      marks: question.marks,
      earned: round((question.marks * passed) / results.length),
      run: { results, passed, total: results.length },
    };
  });
  const total = questions.reduce((sum, question) => sum + question.marks, 0);
  return {
    score: round((answers.reduce((sum, answer) => sum + answer.earned, 0) / total) * 10),
    minutesTaken: Math.round(between([minutes * 0.5, minutes * 0.95], serial, 43)),
    answers,
  };
};

const REASONS = [
  'I want to work on a product that people use every day, and to see my changes go live.',
  'A friend works at a hotel that uses your software. I would like to make it faster for them.',
  'I am looking for a smaller team where I can own a feature from start to finish.',
  'The role matches what I do now, and I want more responsibility.',
];

const buildFormAnswers = (jobId: string, qualified: boolean, years: number, serial: number): FormAnswer[] =>
  (FORM_SETUPS[jobId]?.questions ?? []).map((question, index) => {
    const choice = question.options.length ? pick(question.options, serial, 50 + index) : '';
    const missed = !qualified && question.id === 'angular-work';
    const samples: Record<FormQuestion['type'], string> = {
      'yes-no': missed ? 'No' : 'Yes', 'single-choice': choice, 'multi-choice': choice, number: String(years),
      date: daysFromToday(30), 'short-text': `https://example.com/work/${serial}`, 'long-text': pick(REASONS, serial, 60),
    };
    return { question: question.label, answer: samples[question.type], mustAnswer: question.mustAnswer, accepted: !missed };
  });

const resumeMatcher = new ResumeMatchService();
/** Scores a sample resume with the real matcher, so the score and the evidence always agree. */
const buildResumeReport = (pool: ApplicantPool, seed: PassedSeed, role: string, skills: string[], years: number): ResumeReport | null => {
  const setup = RESUME_SETUPS[pool.jobId];
  return setup && seed.stage !== 'form-failed' ? resumeMatcher.match(resumeMatcher.sampleText(seed.name, role, skills, years), setup) : null;
};

const buildCandidate = (pool: ApplicantPool, seed: PassedSeed, index: number, serial: number): Candidate => {
  const role = pick(pool.roles, serial, 15);
  const company = pick(COMPANIES, serial, 16);
  const years = Math.round(between(pool.years, serial, 17));
  const currentCtc = round(between(pool.ctc, serial, 18));
  const closedFor = pool.jobId === 'technical-writer' ? CLOSED_DAYS : 0;
  const isStudent = role === 'Student';
  // With a resume step, people who got past it have at least three of the skills.
  const sureSkills = seed.stage === 'resume-failed' ? 0 : RESUME_SETUPS[pool.jobId] ? 3 : 2;
  const luck = seed.stage === 'resume-failed' ? 0.3 : 0.6;
  const skills = pool.skills.filter((_, position) => position < sureSkills || steady(serial, 30 + position) < luck);
  const resumeReport = buildResumeReport(pool, seed, role, skills, years);
  return {
    id: `${pool.jobId}-${index + 1}`,
    jobId: pool.jobId,
    name: seed.name,
    email: toEmail(seed.name),
    phone: `+91 90000 ${String(10000 + serial * 37).slice(-5)}`,
    city: pick(CITIES, serial, 19).value,
    currentRole: isStudent ? 'Student' : `${role} at ${company}`,
    experienceYears: isStudent ? 0 : years,
    noticePeriod: isStudent ? 'Immediate' : pick(NOTICE, serial, 20),
    skills,
    education: pick(pool.education, serial, 22),
    source: pick(SOURCE_WEIGHTS, serial, 23),
    currentCtc: isStudent ? null : currentCtc,
    expectedCtc: round(currentCtc * (1.15 + steady(serial, 24) * 0.25)),
    workHistory: isStudent ? [] : buildHistory(pool, role, company, years, serial),
    appliedOn: daysFromToday(-appliedDaysAgo(pool, seed, serial) - closedFor),
    formAnswers: buildFormAnswers(pool.jobId, seed.stage !== 'form-failed', years, serial),
    testScore: seed.testScore,
    testAnswers: seed.testScore === null ? [] : buildTestAnswers(pool.jobId, seed.testScore),
    coding: seed.weakCode ? buildCoding(pool.jobId, seed.weakCode, serial) : null,
    testFlags: seed.testFlags ?? [],
    resumeMatch: resumeReport ? Math.round(resumeReport.score * 10) : seed.resumeMatch || null,
    resumeReport,
    stage: seed.stage,
    movedByAdmin: false,
    interview: seed.interview ? buildInterview(pool.jobId, seed.name, seed.interview, serial) : null,
  };
};

const SOURCE_WEIGHTS = [
  'LinkedIn', 'LinkedIn', 'LinkedIn', 'LinkedIn', 'Naukri', 'Naukri', 'Naukri', 'Naukri', 'Internshala', 'Internshala',
  'Career page', 'Career page', 'Referral', 'WhatsApp',
];

/** Half marks exist only in the Java and frontend tests. */
const failedScore = (jobId: string, serial: number): number =>
  Array.isArray(POOLS.find((pool) => pool.jobId === jobId)?.people) ? 2.5 + (Math.floor(steady(serial, 25) * 11) * 0.5) : 2 + Math.floor(steady(serial, 25) * 5);

const buildPool = (pool: ApplicantPool, firstSerial: number): Candidate[] => {
  const passed = Array.isArray(pool.people) ? pool.people : expandPlan(pool.people, firstSerial);
  const failed = Array.from({ length: pool.total - passed.length }, (_, index): PassedSeed => {
    const serial = firstSerial + passed.length + index;
    const isAmit = pool.jobId === 'java-developer' && index === 0;
    return {
      name: isAmit ? 'Amit Khan' : personName(serial),
      testScore: isAmit ? 6 : failedScore(pool.jobId, serial),
      resumeMatch: 0,
      stage: 'assessment-failed',
      interview: null,
      ...(pool.jobId === 'frontend-engineer' ? FRONTEND_STOPPED[index] : {}),
    };
  });
  return [...passed, ...failed].map((seed, index) => buildCandidate(pool, seed, index, firstSerial + index));
};

export const CANDIDATES: Candidate[] = POOLS.reduce<Candidate[]>((all, pool) => [...all, ...buildPool(pool, all.length)], []);
