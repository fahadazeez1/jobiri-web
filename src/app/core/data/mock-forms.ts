import { FormQuestion } from '../models/form-question.model';
import { FormSetup } from '../models/form-setup.model';

const question = (id: string, label: string, type: FormQuestion['type'], extra: Partial<FormQuestion> = {}): FormQuestion => ({
  id, label, type, options: [], required: true, mustAnswer: null, ...extra,
});

const RIGHT_TO_WORK = question('work-rights', 'Can you legally work in India?', 'yes-no', { mustAnswer: 'Yes' });
const OFFICE_DAYS = question('office-days', 'Can you work from our Bengaluru office three days a week?', 'yes-no', { mustAnswer: 'Yes' });
const WHY = question('why', 'Why do you want this job?', 'long-text');
const START_DATE = question('start-date', 'When could you start?', 'date');

/** HR can add these with one click and then change them. */
export const SUGGESTED_FORM_QUESTIONS: FormQuestion[] = [
  RIGHT_TO_WORK,
  START_DATE,
  question('shift', 'Which shifts can you work?', 'multi-choice', { options: ['Morning', 'Evening', 'Night'], required: false }),
  question('portfolio', 'Link to your work or profile', 'short-text', { required: false }),
  WHY,
];

export const FORM_SETUPS: Record<string, FormSetup> = {
  'java-developer': {
    jobId: 'java-developer',
    questions: [
      RIGHT_TO_WORK,
      OFFICE_DAYS,
      question('java-years', 'How many years have you used Java at work?', 'number'),
      question('java-version', 'Which Java version do you use most?', 'single-choice', { options: ['8', '11', '17', '21 or newer'] }),
      WHY,
    ],
  },
  'frontend-engineer': {
    jobId: 'frontend-engineer',
    questions: [
      RIGHT_TO_WORK,
      question('angular-work', 'Have you built an Angular app that real people use?', 'yes-no', { mustAnswer: 'Yes' }),
      question('tools', 'Which of these have you used at work?', 'multi-choice', { options: ['RxJS', 'Signals', 'NgRx', 'Storybook', 'Playwright'], required: false }),
      question('github', 'Link to your GitHub or portfolio', 'short-text', { required: false }),
      WHY,
    ],
  },
};
