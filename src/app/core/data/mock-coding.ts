import { CodingQuestion } from '../models/coding-question.model';
import { CodingSetup } from '../models/coding-setup.model';
import { CodingTestCase } from '../models/coding-test-case.model';

const tests = (...rows: [input: string, expected: string, hidden?: boolean][]): CodingTestCase[] =>
  rows.map(([input, expected, hidden = false], index) => ({ id: `t${index + 1}`, input, expected, hidden }));

const TOP_SEARCHES: CodingQuestion = {
  id: 'top-searches', title: 'Most searched words', functionName: 'topSearches', marks: 6,
  prompt:
    'Guests search our site for hotels. You get a list of search words and a number.\n\nReturn the most searched words, most popular first. If two words are equally popular, put them in alphabetical order.',
  starterCode: 'function topSearches(words, count) {\n  // Write your code here\n}\n',
  solution:
    'function topSearches(words, count) {\n  const totals = new Map();\n  for (const word of words) {\n    totals.set(word, (totals.get(word) ?? 0) + 1);\n  }\n  return [...totals.keys()]\n    .sort((a, b) => totals.get(b) - totals.get(a) || a.localeCompare(b))\n    .slice(0, count);\n}\n',
  tests: tests(
    ['["goa", "ooty", "goa", "delhi", "ooty", "goa"], 2', '["goa", "ooty"]'],
    ['["pune", "agra", "pune", "agra"], 2', '["agra", "pune"]'],
    ['["leh"], 3', '["leh"]'],
    ['[], 2', '[]', true],
    ['["b", "a", "c", "a", "c", "b"], 1', '["a"]', true],
  ),
};

const BRACKETS: CodingQuestion = {
  id: 'brackets', title: 'Matching brackets', functionName: 'isBalanced', marks: 4,
  prompt:
    'Check that every bracket in a piece of text is closed in the right order. The brackets are (), [] and {}. Ignore every other character.\n\nReturn true or false.',
  starterCode: 'function isBalanced(text) {\n  // Write your code here\n}\n',
  solution:
    "function isBalanced(text) {\n  const pairs = { ')': '(', ']': '[', '}': '{' };\n  const open = [];\n  for (const letter of text) {\n    if ('([{'.includes(letter)) {\n      open.push(letter);\n    } else if (pairs[letter] && open.pop() !== pairs[letter]) {\n      return false;\n    }\n  }\n  return open.length === 0;\n}\n",
  tests: tests(['"(a + b) * [c]"', 'true'], ['"(]"', 'false'], ['"(("', 'false', true], ['"{[()]}"', 'true', true], ['""', 'true', true], ['")("', 'false', true]),
};

const ROOMS_NEEDED: CodingQuestion = {
  id: 'rooms-needed', title: 'Rooms needed', functionName: 'roomsNeeded', marks: 6,
  prompt:
    'Each booking has a start hour and an end hour, such as [10, 12]. A room is free again at the end hour.\n\nReturn the smallest number of rooms that fits every booking.',
  starterCode: 'function roomsNeeded(bookings) {\n  // Write your code here\n}\n',
  solution:
    'function roomsNeeded(bookings) {\n  const changes = bookings.flatMap(([start, end]) => [[start, 1], [end, -1]]);\n  changes.sort((a, b) => a[0] - b[0] || a[1] - b[1]);\n  let inUse = 0;\n  let most = 0;\n  for (const [, change] of changes) {\n    inUse += change;\n    most = Math.max(most, inUse);\n  }\n  return most;\n}\n',
  tests: tests(['[[10, 12], [11, 13], [12, 15]]', '2'], ['[[9, 10], [10, 11]]', '1'], ['[]', '0', true], ['[[1, 9], [2, 8], [3, 7]]', '3', true]),
};

const DUPLICATE_EMAILS: CodingQuestion = {
  id: 'duplicate-emails', title: 'Find repeated emails', functionName: 'repeatedEmails', marks: 4,
  prompt:
    'You get a list of email addresses. Return the ones that appear more than once, in lower case and alphabetical order.\n\nTreat Asha@mail.com and asha@mail.com as the same address.',
  starterCode: 'function repeatedEmails(emails) {\n  // Write your code here\n}\n',
  solution:
    'function repeatedEmails(emails) {\n  const seen = new Set();\n  const repeated = new Set();\n  for (const email of emails.map((value) => value.toLowerCase())) {\n    if (seen.has(email)) {\n      repeated.add(email);\n    }\n    seen.add(email);\n  }\n  return [...repeated].sort();\n}\n',
  tests: tests(['["a@x.com", "A@x.com", "b@x.com"]', '["a@x.com"]'], ['["a@x.com", "b@x.com"]', '[]'], ['["z@x.com", "c@x.com", "c@x.com", "z@x.com", "z@x.com"]', '["c@x.com", "z@x.com"]', true]),
};

/** Ready-made problems HR can add and change. */
export const CODING_LIBRARY: CodingQuestion[] = [TOP_SEARCHES, BRACKETS, ROOMS_NEEDED, DUPLICATE_EMAILS];

export const CODING_SETUPS: Record<string, CodingSetup> = {
  'frontend-engineer': { jobId: 'frontend-engineer', minutes: 30, blockPaste: true, questions: [TOP_SEARCHES, BRACKETS] },
};

/** Other ways to solve the sample problems, so sample candidates do not all send the same code. */
export const SAMPLE_CODE: Record<string, string[]> = {
  'top-searches': [
    'function topSearches(words, count) {\n  const seen = {};\n  words.forEach((w) => { seen[w] = (seen[w] || 0) + 1; });\n  const list = Object.entries(seen);\n  list.sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));\n  return list.slice(0, count).map((item) => item[0]);\n}\n',
    'function topSearches(words, count) {\n  const unique = [...new Set(words)].sort();\n  const times = (word) => words.filter((other) => other === word).length;\n  unique.sort((a, b) => times(b) - times(a));\n  return unique.slice(0, count);\n}\n',
  ],
  brackets: [
    "function isBalanced(text) {\n  let only = text.replace(/[^()[\\]{}]/g, '');\n  let before;\n  do {\n    before = only;\n    only = only.replace('()', '').replace('[]', '').replace('{}', '');\n  } while (only !== before);\n  return only === '';\n}\n",
    "function isBalanced(text) {\n  const stack = [];\n  const close = { '(': ')', '[': ']', '{': '}' };\n  for (let i = 0; i < text.length; i++) {\n    const c = text[i];\n    if (close[c]) stack.push(close[c]);\n    else if (')]}'.includes(c) && stack.pop() !== c) return false;\n  }\n  return !stack.length;\n}\n",
  ],
};
/** Common shortcuts that pass some tests and fail others. WEAK_OUTPUT has what they really return. */
export const WEAK_CODE: Record<string, string> = {
  'top-searches': 'function topSearches(words, count) {\n  return words.slice(0, count);\n}\n',
  brackets: "function isBalanced(text) {\n  return text.split('(').length === text.split(')').length;\n}\n",
};

/** By question id, then test id. Every other test passes. */
export const WEAK_OUTPUT: Record<string, Record<string, string>> = {
  'top-searches': { t2: '["pune","agra"]', t5: '["b"]' },
  brackets: { t6: 'true' },
};
