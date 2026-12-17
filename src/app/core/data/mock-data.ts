import { FlowStep } from '../models/flow-step.model';
import { Invoice } from '../models/invoice.model';
import { Job } from '../models/job.model';
import { LookupItem } from '../models/lookup-item.model';
import { Plan } from '../models/plan.model';
import { daysFromToday } from './mock-dates';

const toLookup = (values: string[]): LookupItem[] => values.map((value) => ({ label: value, value }));

export const DEPARTMENTS = toLookup(['Engineering', 'Data', 'Design', 'Quality', 'Sales', 'Marketing', 'Support', 'Finance']);
export const WORK_MODES = toLookup(['On-site', 'Hybrid', 'Remote']);
export const EMPLOYMENT_TYPES = toLookup(['Full-time', 'Part-time', 'Contract', 'Internship']);
export const EXPERIENCE_LEVELS = toLookup(['0–1 years', '1–3 years', '2–5 years', '5–8 years', '8+ years']);
export const NOTICE_PERIODS = toLookup(['Immediate', '15 days', '30 days', '60 days', '90 days']);
export const LANGUAGES = toLookup(['English', 'Hindi']);
export const VOICES = [
  { label: 'Asha (higher voice)', value: 'asha' },
  { label: 'Ravi (lower voice)', value: 'ravi' },
];
export const SKILLS = toLookup([
  'Java', 'Spring Boot', 'PostgreSQL', 'REST APIs', 'Docker', 'AWS', 'Kafka', 'JUnit',
  'Angular', 'TypeScript', 'RxJS', 'HTML & CSS', 'Kotlin', 'Jetpack Compose', 'SQLite', 'Selenium',
  'SQL', 'Excel', 'Power BI', 'Python', 'Figma', 'User research', 'Prototyping', 'Design systems',
  'Field sales', 'Negotiation', 'CRM tools', 'Email support', 'Problem solving', 'Social media', 'Content writing',
  'SEO', 'Canva', 'Tally', 'GST', 'Accounting', 'Technical writing', 'Communication',
]);

const FORM_STEP: FlowStep = { id: 's0', type: 'form', name: 'Screening form', description: 'Your own questions', passMark: 0 };
const RESUME_STEP: FlowStep = { id: 's4', type: 'resume-match', name: 'Resume match', description: 'Compares the resume with the job', passMark: 6 };
/** Passes today, gets the interview link tomorrow morning. */
const CODING_STEP: FlowStep = {
  id: 's3', type: 'coding-test', name: 'Coding test', description: 'Code that runs against your tests', passMark: 7,
  next: { goTo: null, when: 'at', amount: 1, unit: 'days', time: '09:00' },
};

const flow = (testName: string, testMark: number, interviewMark = 7.5): FlowStep[] => [
  { id: 's1', type: 'assessment', name: testName, description: '6 questions, 10 minutes', passMark: testMark },
  { id: 's2', type: 'ai-interview', name: 'AI interview', description: '15 minutes by video or phone', passMark: interviewMark },
];

export const SOURCES = toLookup(['LinkedIn', 'Naukri', 'Internshala', 'Referral', 'Career page', 'WhatsApp']);
export const CITIES = toLookup(['Bengaluru', 'Pune', 'Hyderabad', 'Chennai', 'Mumbai', 'Kochi', 'Delhi', 'Jaipur', 'Indore', 'Kolkata']);
export const PERKS = toLookup([
  'Health cover', 'Health cover for family', 'Flexible hours', 'Work from anywhere', 'Learning budget', 'Yearly bonus',
  'Laptop of your choice', 'Travel allowance', 'Paid training', 'Certificate',
]);
export const INTERVIEWERS = toLookup(['Rakesh Menon', 'Leena Thomas', 'Sanjay Kulkarni', 'Nisha Arora', 'Priya Sharma']);
export const INTERVIEW_ROUNDS = toLookup(['Technical round', 'Team round', 'HR round', 'Final round']);
export const MEETING_MODES = toLookup(['Video call', 'Phone call', 'In person']);

export const JOBS: Job[] = [
  {
    id: 'java-developer', title: 'Java Developer', department: 'Engineering', location: 'Bengaluru',
    workMode: 'Hybrid', employmentType: 'Full-time', experience: '2–5 years', salary: '₹10–16 lakh a year',
    status: 'live', postedOn: daysFromToday(-16), closesOn: daysFromToday(14), openings: 2, hiringManager: 'Rakesh Menon',
    description:
      'You will build the payment and booking services that 400 hotels use every day. You will own features from design to production, and work with a team of six engineers.',
    responsibilities: [
      'Design and build REST services for bookings, payments and refunds',
      'Keep response times low as more hotels join',
      'Review code and help two junior engineers grow',
    ],
    requirements: [
      '2 or more years building backend services in Java',
      'Good working knowledge of Spring Boot and REST APIs',
      'Comfortable writing SQL and reading a query plan',
      'You write tests for your own code',
    ],
    skills: ['Java', 'Spring Boot', 'PostgreSQL', 'REST APIs'],
    perks: ['Health cover for family', 'Flexible hours', 'Learning budget', 'Yearly bonus'],
    steps: [FORM_STEP, ...flow('Java assessment', 8)], shortlistSize: 2,
  },
  {
    id: 'frontend-engineer', title: 'Frontend Engineer', department: 'Engineering', location: 'Pune',
    workMode: 'Remote', employmentType: 'Full-time', experience: '2–5 years', salary: '₹9–14 lakh a year',
    status: 'live', postedOn: daysFromToday(-8), closesOn: daysFromToday(22), openings: 1, hiringManager: 'Rakesh Menon',
    description:
      'You will build the screens hotel staff use at the front desk. Speed and clarity matter more here than decoration.',
    responsibilities: [
      'Build front desk screens in Angular and TypeScript',
      'Make every screen work with a keyboard and a screen reader',
      'Work with design to keep our component library tidy',
    ],
    requirements: [
      '2 or more years with Angular and TypeScript',
      'Strong HTML and CSS, including accessibility',
      'Experience with RxJS',
    ],
    skills: ['Angular', 'TypeScript', 'RxJS', 'HTML & CSS'],
    perks: ['Work from anywhere', 'Laptop of your choice', 'Learning budget'],
    steps: [FORM_STEP, RESUME_STEP, flow('Frontend assessment', 8)[0], CODING_STEP, flow('Frontend assessment', 8)[1]], shortlistSize: 2,
  },
  {
    id: 'product-designer', title: 'Product Designer', department: 'Design', location: 'Bengaluru',
    workMode: 'Hybrid', employmentType: 'Full-time', experience: '2–5 years', salary: '₹12–18 lakh a year',
    status: 'live', postedOn: daysFromToday(-21), closesOn: daysFromToday(4), openings: 1, hiringManager: 'Leena Thomas',
    description:
      'You will design how hotel teams check guests in, change rooms and take payments. Expect to spend a day each month behind a real front desk.',
    responsibilities: [
      'Turn messy front desk problems into simple flows',
      'Prototype, test with hotel staff, and improve',
      'Look after our design system in Figma',
    ],
    requirements: ['A portfolio with two shipped products', 'You test designs with real users', 'Confident in Figma'],
    skills: ['Figma', 'User research', 'Prototyping', 'Design systems'],
    perks: ['Health cover for family', 'Conference budget', 'Flexible hours'],
    steps: flow('Design assessment', 7), shortlistSize: 3,
  },
  {
    id: 'data-analyst', title: 'Data Analyst', department: 'Data', location: 'Hyderabad',
    workMode: 'Hybrid', employmentType: 'Full-time', experience: '1–3 years', salary: '₹7–11 lakh a year',
    status: 'live', postedOn: daysFromToday(-25), closesOn: daysFromToday(6), openings: 2, hiringManager: 'Sanjay Kulkarni',
    description:
      'You will help hotels understand why rooms stay empty. Your reports will go straight to the owners who set prices.',
    responsibilities: [
      'Build weekly occupancy and pricing reports',
      'Find patterns that explain empty rooms',
      'Present findings to people who do not read SQL',
    ],
    requirements: ['1 or more years working with data', 'Strong SQL', 'You explain numbers in plain words'],
    skills: ['SQL', 'Excel', 'Power BI', 'Python'],
    perks: ['Learning budget', 'Yearly bonus', 'Health cover'],
    steps: flow('Data assessment', 7), shortlistSize: 3,
  },
  {
    id: 'sales-executive', title: 'Sales Executive', department: 'Sales', location: 'Mumbai',
    workMode: 'On-site', employmentType: 'Full-time', experience: '1–3 years', salary: '₹5–8 lakh a year, plus incentives',
    status: 'live', postedOn: daysFromToday(-28), closesOn: daysFromToday(2), openings: 4, hiringManager: 'Nisha Arora',
    description:
      'You will meet hotel owners across Mumbai, show them our product, and help them get started in their first week.',
    responsibilities: ['Meet 15 hotel owners a week', 'Run product demos', 'Stay in touch through the first month'],
    requirements: ['1 or more years in field or inside sales', 'Fluent in Hindi and English', 'Own two-wheeler is useful'],
    skills: ['Field sales', 'Negotiation', 'CRM tools', 'Communication'],
    perks: ['Monthly incentives', 'Travel allowance', 'Health cover'],
    steps: flow('Sales assessment', 7), shortlistSize: 5,
  },
  {
    id: 'support-specialist', title: 'Customer Support Specialist', department: 'Support', location: 'Pune',
    workMode: 'Hybrid', employmentType: 'Full-time', experience: '0–1 years', salary: '₹3.5–5 lakh a year',
    status: 'live', postedOn: daysFromToday(-13), closesOn: daysFromToday(17), openings: 3, hiringManager: 'Nisha Arora',
    description:
      'You will be the calm voice hotel staff hear when something goes wrong at check-in. Full training in your first month.',
    responsibilities: ['Answer calls, chats and emails', 'Solve most problems in the first reply', 'Write help articles'],
    requirements: ['Clear spoken English and Hindi', 'Patient under pressure', 'Happy to work in shifts'],
    skills: ['Communication', 'Problem solving', 'CRM tools', 'Email support'],
    perks: ['Paid training', 'Shift allowance', 'Health cover'],
    steps: flow('Support assessment', 7), shortlistSize: 3,
  },
  {
    id: 'marketing-intern', title: 'Digital Marketing Intern', department: 'Marketing', location: 'Delhi',
    workMode: 'Remote', employmentType: 'Internship', experience: '0–1 years', salary: '₹20,000 a month',
    status: 'live', postedOn: daysFromToday(-11), closesOn: daysFromToday(9), openings: 3, hiringManager: 'Leena Thomas',
    description:
      'A six-month paid internship. You will run real campaigns for our hotel partners, with a full-time offer for interns who do well.',
    responsibilities: ['Write and schedule social posts', 'Set up small ad campaigns', 'Report what worked each week'],
    requirements: ['Any degree, final-year students welcome', 'You write well', 'Curious about numbers'],
    skills: ['Social media', 'Content writing', 'SEO', 'Canva'],
    perks: ['Certificate', 'Full-time offer possible', 'Flexible hours'],
    steps: flow('Marketing assessment', 7, 7), shortlistSize: 5,
  },
  {
    id: 'android-developer', title: 'Android Developer', department: 'Engineering', location: 'Chennai',
    workMode: 'Remote', employmentType: 'Contract', experience: '2–5 years', salary: '₹80,000–1,10,000 a month',
    status: 'live', postedOn: daysFromToday(-5), closesOn: daysFromToday(25), openings: 1, hiringManager: 'Rakesh Menon',
    description:
      'A nine-month contract to build our housekeeping app. It must work on low-cost phones and patchy hotel Wi-Fi.',
    responsibilities: ['Build the app in Kotlin', 'Make it work offline', 'Ship a new version every two weeks'],
    requirements: ['2 or more years with Kotlin', 'An app live on the Play Store', 'Experience with offline storage'],
    skills: ['Kotlin', 'Jetpack Compose', 'REST APIs', 'SQLite'],
    perks: ['Work from anywhere', 'Contract can become permanent'],
    steps: flow('Android assessment', 7), shortlistSize: 2,
  },
  {
    id: 'accounts-executive', title: 'Accounts Executive', department: 'Finance', location: 'Kochi',
    workMode: 'On-site', employmentType: 'Full-time', experience: '1–3 years', salary: '₹4–6 lakh a year',
    status: 'live', postedOn: daysFromToday(-3), closesOn: daysFromToday(27), openings: 1, hiringManager: 'Sanjay Kulkarni',
    description: 'You will look after hotel payouts, vendor bills and monthly GST returns with a team of three.',
    responsibilities: ['Check daily payouts', 'Prepare GST returns', 'Close the books each month'],
    requirements: ['B.Com or similar', '1 or more years in accounts', 'Good with Tally and Excel'],
    skills: ['Tally', 'GST', 'Excel', 'Accounting'],
    perks: ['Health cover', 'Yearly bonus'],
    steps: flow('Accounts assessment', 7), shortlistSize: 2,
  },
  {
    id: 'qa-engineer', title: 'QA Engineer', department: 'Quality', location: 'Bengaluru',
    workMode: 'On-site', employmentType: 'Full-time', experience: '1–3 years', salary: '₹6–9 lakh a year',
    status: 'draft', postedOn: null, closesOn: null, openings: 1, hiringManager: 'Rakesh Menon',
    description: 'You will test our booking app on web and mobile, and automate the checks we repeat every release.',
    responsibilities: ['Test each release on web and mobile', 'Automate repeated checks', 'Write clear bug reports'],
    requirements: ['1 or more years in software testing', 'Basic Selenium or Playwright', 'Clear bug reports'],
    skills: ['Selenium', 'Communication'],
    perks: ['Health cover', 'Learning budget'],
    steps: [{ id: 's1', type: 'assessment', name: 'Testing assessment', description: '5 questions on test design', passMark: 7 }],
    shortlistSize: 2,
  },
  {
    id: 'technical-writer', title: 'Technical Writer', department: 'Support', location: 'Pune',
    workMode: 'Remote', employmentType: 'Part-time', experience: '1–3 years', salary: '₹35,000 a month',
    status: 'closed', postedOn: daysFromToday(-34), closesOn: daysFromToday(-6), openings: 1, hiringManager: 'Nisha Arora',
    description: 'You will write the help centre that hotel staff read when they are in a hurry.',
    responsibilities: ['Write short, clear guides', 'Keep screenshots up to date'],
    requirements: ['A sample of your writing', 'You can explain software simply'],
    skills: ['Technical writing', 'Communication', 'HTML & CSS'],
    perks: ['Flexible hours', 'Work from anywhere'],
    steps: flow('Writing assessment', 7), shortlistSize: 1,
  },
];

export const INTEGRITY_CHECKS: LookupItem[] = [
  { label: 'Leaving the tab or window', value: 'tab-switch' },
  { label: 'More than one face, or no face', value: 'multiple-faces' },
  { label: 'A second voice in the room', value: 'second-voice' },
  { label: 'Copy and paste in the assessment', value: 'copy-paste' },
];

export const PLANS: Plan[] = [
  { id: 'starter', name: 'Starter', price: 4999, summary: 'For one or two roles at a time', features: ['2 live jobs', '300 assessments a month', '25 AI interviews a month', '2 team members'] },
  { id: 'growth', name: 'Growth', price: 14999, summary: 'For teams that hire every month', features: ['10 live jobs', '2,000 assessments a month', '150 AI interviews a month', '10 team members', 'Phone interviews'] },
  { id: 'scale', name: 'Scale', price: 39999, summary: 'For high-volume hiring', features: ['Unlimited live jobs', '10,000 assessments a month', '600 AI interviews a month', 'Unlimited team members', 'Priority support'] },
];

export const INVOICES: Invoice[] = [
  { id: 'JB-1042', date: daysFromToday(-15), plan: 'Growth', amount: 14999, status: 'Paid' },
  { id: 'JB-0987', date: daysFromToday(-45), plan: 'Growth', amount: 14999, status: 'Paid' },
  { id: 'JB-0931', date: daysFromToday(-76), plan: 'Starter', amount: 4999, status: 'Paid' },
];

/** Ready-made messages HR can send as they are or edit first. */
export const MESSAGE_TEMPLATES: LookupItem[] = [
  { label: 'Interview reminder', value: 'Hi! Your AI interview is open. It takes about 15 minutes, and you can take it at any time before Friday.' },
  { label: 'Ask for a time', value: 'Hi! We enjoyed your interview and would like you to meet the team. Which times work for you this week?' },
  { label: 'Good news', value: 'Good news! You are on our shortlist. We will call you within two working days.' },
  { label: 'Kind no', value: 'Thank you for your time and effort. We are moving forward with other people for this job, and we would be glad to see you apply again.' },
];
