import { InterviewQuestion } from '../models/interview-question.model';
import { InterviewScript } from '../models/interview-script.model';
import { InterviewSetup } from '../models/interview-setup.model';

const ask = (
  id: string, skillId: string, text: string, expected: string, options: Partial<InterviewQuestion> = {},
): InterviewQuestion => ({ id, skillId, text, expected, followUp: 'none', followUpText: '', answerSeconds: 120, ...options });

const Q1 = ask(
  'q1', 'technical', 'Tell me about a Spring Boot service you built, and your part in it.',
  'Names a real service, says what they built themselves, and explains one design choice.',
  { followUp: 'ai' },
);
const Q2 = ask(
  'q2', 'problem', 'An API that normally takes 200 milliseconds now takes 4 seconds. How would you find the cause?',
  'Finds where the time goes first (trace, slow queries, recent releases) before changing anything.',
  { followUp: 'mine', followUpText: 'What would you check first if the database looks healthy?' },
);
const Q3 = ask(
  'q3', 'technical', 'How would you stop two guests from booking the same room at the same time?',
  'Uses a unique constraint or a lock in the database. A check only in code is not enough.',
);
const Q4 = ask(
  'q4', 'personality', 'Tell me about a time you disagreed with a teammate on a technical decision.',
  'Gives a real example, listens to the other side, and reaches a shared decision.',
);

/** Starting questions for a new job. HR can edit or remove them. */
const DEFAULT_QUESTIONS: InterviewQuestion[] = [
  ask('d1', 'technical', 'Tell me about a piece of work you are proud of, and your part in it.', 'Names real work, explains their own part, and says what the result was.'),
  ask('d2', 'problem', 'Tell me about a problem at work that was hard to solve.', 'Explains how they found the cause, not only the fix.'),
  ask('d3', 'personality', 'Tell me about a time you disagreed with someone at work.', 'Gives a real example and shows respect for the other view.'),
];

const FRONTEND_QUESTIONS: InterviewQuestion[] = [
  ask('f1', 'problem', 'A page with 5,000 table rows scrolls slowly. What would you do?', 'Measures first, then renders only visible rows or adds paging.'),
  ask('f2', 'technical', 'How do you make a custom dropdown work for people who use only a keyboard?', 'Covers focus, arrow keys, Escape, and labels for screen readers.'),
  ...DEFAULT_QUESTIONS.filter((question) => question.id !== 'd2'),
];

const videoScript = (questions: InterviewQuestion[]): InterviewScript => ({
  language: 'English',
  voice: 'asha',
  speed: 'normal',
  durationMinutes: 15,
  greeting: 'Hello {name}. Welcome to your video interview for the {job} role at {company}.',
  questions,
  closing: 'Thank you, {name}. That was my last question. The hiring team will review your interview and email you.',
  silenceSeconds: 8,
  silenceReply: 'Take your time. Shall I repeat the question?',
  timeUpReply: 'Thank you. Let us move to the next question.',
  candidateQuestionReply: 'I cannot answer that myself, but I will pass it to the hiring team.',
});

const phoneScript = (questions: InterviewQuestion[]): InterviewScript => ({
  ...videoScript(questions),
  voice: 'ravi',
  speed: 'slow',
  durationMinutes: 10,
  greeting: 'Hello, am I speaking with {name}? I am calling from {company} about your application for {job}.',
  closing: 'Thank you for your time, {name}. The hiring team will email you. Goodbye.',
  silenceSeconds: 6,
  silenceReply: 'Hello, can you hear me? Shall I repeat the question?',
});

const buildSetup = (jobId: string, video: InterviewQuestion[], phone: InterviewQuestion[]): InterviewSetup => ({
  jobId,
  modes: ['video', 'phone'],
  scripts: { video: videoScript(video), phone: phoneScript(phone) },
  calling: {
    fromHour: 10,
    toHour: 18,
    attempts: 3,
    retryHours: 4,
    voicemail: 'Hello {name}, this is {company} about your {job} application. We will call you again later today.',
  },
  skills: [
    { id: 'technical', name: 'Technical knowledge', description: 'Correct, specific and based on real work', weight: 40 },
    { id: 'communication', name: 'Communication', description: 'Clear, ordered and easy to follow', weight: 25 },
    { id: 'problem', name: 'Problem solving', description: 'Narrows down a problem before fixing it', weight: 20 },
    { id: 'personality', name: 'Personality and work style', description: 'How they work with others, from their examples', weight: 15 },
  ],
  neverAsk: 'Age, marriage, children, religion, caste, health, disability, politics',
  instructions: 'If they ask about salary, say that HR will discuss it later. Do not tell them their score.',
  integrityChecks: ['tab-switch', 'multiple-faces', 'second-voice', 'copy-paste'],
});

export const JAVA_INTERVIEW = buildSetup('java-developer', [Q1, Q2, Q3, Q4], [Q1, Q2, Q4]);

export const INTERVIEW_SETUPS: Record<string, InterviewSetup> = {
  'java-developer': JAVA_INTERVIEW,
  'frontend-engineer': { ...buildSetup('frontend-engineer', FRONTEND_QUESTIONS, DEFAULT_QUESTIONS), modes: ['video'] },
};

export const buildDefaultInterview = (jobId: string): InterviewSetup => buildSetup(jobId, DEFAULT_QUESTIONS, DEFAULT_QUESTIONS);

/** Added by the "Suggest questions" button until our AI service writes them. */
export const SUGGESTED_QUESTIONS: InterviewQuestion[] = [
  ask('sq1', 'technical', 'Which part of this job would be new to you, and how would you learn it?', 'Is honest about a gap and has a clear plan to close it.'),
  ask('sq2', 'problem', 'A nightly job has failed three times this week with no error in the logs. What do you do?', 'Checks what changed, adds logging, and runs the job again safely.'),
  ask('sq3', 'personality', 'Tell me about feedback that changed how you work.', 'Names real feedback and what they do differently now.'),
];

/** Stands in for the follow-up our AI would write from the answer. */
export const SAMPLE_AI_FOLLOW_UP = 'What would you do differently if you built it again?';
