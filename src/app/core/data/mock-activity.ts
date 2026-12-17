import { Activity } from '../models/activity.model';
import { Candidate, CandidateStage } from '../models/candidate.model';
import { CandidateNote } from '../models/candidate-note.model';
import { ChatMessage, Conversation } from '../models/conversation.model';
import { ScheduledInterview } from '../models/scheduled-interview.model';
import { CANDIDATES } from './mock-candidates';
import { daysFromToday, minutesAgo } from './mock-dates';

const MEETING_STAGES: ReadonlySet<CandidateStage> = new Set(['shortlisted', 'interview-passed']);

type MeetingSlot = [number, string, number, string, string, ScheduledInterview['mode']];

/** Days from today, start time, minutes, round, interviewer and how they meet. */
const SLOTS: MeetingSlot[] = [
  [0, '10:30', 45, 'Technical round', 'Rakesh Menon', 'Video call'],
  [0, '12:00', 30, 'HR round', 'Priya Sharma', 'Phone call'],
  [0, '15:00', 45, 'Team round', 'Leena Thomas', 'Video call'],
  [0, '16:30', 30, 'Final round', 'Sanjay Kulkarni', 'In person'],
  [1, '10:00', 45, 'Technical round', 'Rakesh Menon', 'Video call'],
  [1, '14:00', 30, 'HR round', 'Priya Sharma', 'Phone call'],
  [2, '11:00', 60, 'Team round', 'Nisha Arora', 'In person'],
  [2, '15:30', 45, 'Final round', 'Sanjay Kulkarni', 'Video call'],
  [3, '10:30', 30, 'HR round', 'Priya Sharma', 'Phone call'],
  [5, '11:30', 45, 'Technical round', 'Rakesh Menon', 'Video call'],
  [6, '14:30', 45, 'Team round', 'Leena Thomas', 'Video call'],
  [-1, '11:00', 45, 'Technical round', 'Rakesh Menon', 'Video call'],
  [-1, '15:00', 30, 'HR round', 'Priya Sharma', 'Phone call'],
  [-2, '12:30', 60, 'Team round', 'Nisha Arora', 'In person'],
];

const byStage = (stage: CandidateStage): Candidate[] => CANDIDATES.filter((candidate) => candidate.stage === stage);
const meetingCandidates = CANDIDATES.filter((candidate) => MEETING_STAGES.has(candidate.stage) && candidate.interview?.risk !== 'high');

export const MEETINGS: ScheduledInterview[] = SLOTS.map(([days, time, minutes, round, interviewer, mode], index) => ({
  id: `m${index + 1}`,
  candidateId: meetingCandidates[index % meetingCandidates.length].id,
  date: daysFromToday(days),
  time,
  minutes,
  round,
  interviewer,
  mode,
  status: days < 0 ? 'done' : 'upcoming',
}));

const say = (from: ChatMessage['from'], minutes: number, text: string): ChatMessage => ({ from, text, at: minutesAgo(minutes) });

const CHATS: [CandidateStage, number, boolean, ChatMessage[]][] = [
  ['shortlisted', 0, true, [
    say('hr', 1500, 'Hi! You did really well in the interview. Are you free for a technical round this week?'),
    say('candidate', 1440, 'Thank you! Yes, any time after 10 am works for me.'),
    say('hr', 1390, 'Great. You will speak with Rakesh, who leads the team.'),
    say('candidate', 12, 'Should I prepare anything, or will we talk about my past projects?'),
  ]],
  ['shortlisted', 1, true, [
    say('hr', 2900, 'Congratulations, you are on our shortlist. Could you share your earliest joining date?'),
    say('candidate', 48, 'My notice period can be reduced by two weeks if I get the offer before the 25th.'),
  ]],
  ['selected', 0, false, [
    say('hr', 4400, 'We would like to offer you the role. The letter is on its way to your email.'),
    say('candidate', 4300, 'This is wonderful news. Thank you so much!'),
    say('hr', 300, 'Welcome to the team. Our HR team will call you about joining details.'),
  ]],
  ['interview-invited', 0, true, [
    say('hr', 1700, 'You passed the test. Your AI interview is open for the next five days.'),
    say('candidate', 130, 'My camera is not working. Can I take the interview by phone?'),
  ]],
  ['interview-passed', 1, false, [
    say('candidate', 800, 'Hello, is there any update on my application?'),
    say('hr', 720, 'Hi! You passed the interview. The team is making the shortlist, and we will write by Friday.'),
    say('candidate', 700, 'Perfect, thank you for the quick reply.'),
  ]],
  ['interview-invited', 2, false, [
    say('hr', 2600, 'A gentle reminder: your AI interview closes in two days.'),
    say('candidate', 2500, 'Thanks, I will finish it tonight.'),
  ]],
  ['shortlisted', 4, false, [
    say('hr', 5200, 'Could you send a link to your recent work?'),
    say('candidate', 5100, 'Sure, I have added it to my resume and sent the new version.'),
  ]],
];

export const CONVERSATIONS: Conversation[] = CHATS.map(([stage, position, unread, messages]) => ({
  candidateId: byStage(stage)[position].id,
  unread,
  messages,
}));

const toActivity = (
  id: string, icon: string, tone: Activity['tone'], minutes: number, candidate: Candidate, text: (name: string) => string,
): Activity => ({ id, icon, tone, text: text(candidate.name), at: minutesAgo(minutes), candidateId: candidate.id });

export const ACTIVITIES: Activity[] = [
  toActivity('a1', 'message', 'neutral', 12, byStage('shortlisted')[0], (name) => `${name} sent you a message`),
  toActivity('a2', 'audio', 'pass', 35, byStage('interview-passed')[1], (name) => `${name} passed the AI interview`),
  toActivity('a3', 'form', 'neutral', 64, byStage('interview-invited')[5], (name) => `${name} passed the test and was invited to interview`),
  toActivity('a4', 'warning', 'review', 110, byStage('interview-passed')[0], (name) => `${name}'s interview has cheating flags to review`),
  toActivity('a5', 'star', 'pass', 190, byStage('shortlisted')[2], (name) => `Leena Thomas added ${name} to a shortlist`),
  toActivity('a6', 'trophy', 'pass', 300, byStage('selected')[0], (name) => `${name} accepted the offer`),
  toActivity('a7', 'calendar', 'neutral', 420, meetingCandidates[1], (name) => `HR round booked with ${name}`),
  toActivity('a8', 'audio', 'reject', 560, byStage('interview-failed')[3], (name) => `${name} did not pass the AI interview`),
];

export const NOTES: Record<string, CandidateNote[]> = {
  'java-developer-1': [
    { author: 'Rakesh Menon', text: 'Liked the seat-hold example. Ask how they tested the expiry job.', at: minutesAgo(900) },
  ],
  'java-developer-2': [
    { author: 'Rakesh Menon', text: 'The strongest system design answer so far. Let us move quickly.', at: minutesAgo(1300) },
    { author: 'Priya Sharma', text: 'Expects a higher salary than our range. I will check with finance.', at: minutesAgo(700) },
  ],
};
