import { AssessmentQuestion } from '../models/assessment-question.model';
import { AssessmentSetup } from '../models/assessment-setup.model';

const JAVA_QUESTIONS: AssessmentQuestion[] = [
  { id: 'java-1', marks: 0.5, answerIndex: 1, text: 'Which collection keeps unique values and no fixed order?', options: ['ArrayList', 'HashSet', 'LinkedList', 'TreeMap'] },
  { id: 'java-2', marks: 0.5, answerIndex: 2, text: 'Which keyword stops a class from being extended?', options: ['static', 'private', 'final', 'abstract'] },
  { id: 'java-3', marks: 1, answerIndex: 0, text: 'What does @RestController add to @Controller?', options: ['It writes the return value to the response body', 'It makes the class a singleton', 'It opens a database transaction', 'It enables caching'] },
  { id: 'java-4', marks: 1, answerIndex: 3, text: 'You load 50 orders, then run one query per order to get its items. What is this problem called?', options: ['Deadlock', 'Dirty read', 'Cache miss', 'N+1 queries'] },
  { id: 'java-5', marks: 2, answerIndex: 1, text: 'Two requests read the same stock count and both save a new value. One update is lost. Which approach detects this without holding a lock?', options: ['Read uncommitted isolation', 'Optimistic locking with a version column', 'A larger connection pool', 'Lazy loading'] },
  { id: 'java-6', marks: 0.5, answerIndex: 2, text: 'Which HTTP status fits a request with invalid input?', options: ['200', '301', '400', '503'] },
  { id: 'java-7', marks: 1, answerIndex: 0, text: 'Why is constructor injection preferred over field injection?', options: ['Dependencies can be final and are easy to test', 'It starts the app faster', 'It avoids using beans', 'It is the only type Spring supports'] },
  { id: 'java-8', marks: 1, answerIndex: 1, text: 'Which SQL clause filters groups after GROUP BY?', options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'] },
  { id: 'java-9', marks: 0.5, answerIndex: 3, text: 'What does Optional.empty() represent?', options: ['A null pointer', 'An empty string', 'Zero', 'No value present'] },
  { id: 'java-10', marks: 2, answerIndex: 2, text: 'A method marked @Transactional is called from another method in the same class, and no transaction starts. Why?', options: ['The method must be static', 'The database is read-only', 'The call does not go through the Spring proxy', 'Transactions need two beans'] },
];

const FRONTEND_QUESTIONS: AssessmentQuestion[] = [
  { id: 'frontend-1', marks: 0.5, answerIndex: 1, text: 'Which CSS property adds space inside an element, between its content and its border?', options: ['margin', 'padding', 'gap', 'outline'] },
  { id: 'frontend-2', marks: 0.5, answerIndex: 2, text: 'Which HTML element should a clickable action use?', options: ['div', 'span', 'button', 'p'] },
  { id: 'frontend-3', marks: 1, answerIndex: 0, text: 'What does the async pipe do when a component is removed?', options: ['It unsubscribes for you', 'It repeats the request', 'It saves the last value', 'Nothing'] },
  { id: 'frontend-4', marks: 1, answerIndex: 3, text: 'Which TypeScript type forces you to check a value before you use it?', options: ['any', 'object', 'void', 'unknown'] },
  { id: 'frontend-5', marks: 2, answerIndex: 1, text: 'A user types quickly in a search box and old results replace newer ones. Which RxJS operator fixes this?', options: ['mergeMap', 'switchMap', 'concatMap', 'tap'] },
  { id: 'frontend-6', marks: 0.5, answerIndex: 0, text: 'Which attribute gives an image a text description?', options: ['alt', 'title', 'label', 'name'] },
  { id: 'frontend-7', marks: 1, answerIndex: 2, text: 'In Angular, what does a computed signal do?', options: ['Sends an HTTP request', 'Runs once at start', 'Updates when the signals it reads change', 'Stores data on the server'] },
  { id: 'frontend-8', marks: 1, answerIndex: 1, text: 'Which unit grows with the root font size?', options: ['px', 'rem', 'vh', 'deg'] },
  { id: 'frontend-9', marks: 0.5, answerIndex: 3, text: 'Which status code means the page was not found?', options: ['200', '302', '500', '404'] },
  { id: 'frontend-10', marks: 2, answerIndex: 2, text: 'A list of 5,000 rows scrolls slowly. What helps most?', options: ['A bigger server', 'More CSS animations', 'Rendering only the visible rows', 'Using inline styles'] },
];

const QA_QUESTIONS: AssessmentQuestion[] = [
  { id: 'qa-1', marks: 2, answerIndex: 1, text: 'What should a good bug report always include?', options: ['The name of the developer', 'Steps to repeat the problem', 'A suggested fix', 'A video'] },
  { id: 'qa-2', marks: 2, answerIndex: 0, text: 'An age field accepts 18 to 60. Which values test the limits best?', options: ['17, 18, 60 and 61', '20, 30 and 40', '0 and 100', '18 only'] },
  { id: 'qa-3', marks: 2, answerIndex: 2, text: 'What is regression testing?', options: ['Testing speed', 'Testing a new feature once', 'Checking that old features still work after a change', 'Testing without a plan'] },
  { id: 'qa-4', marks: 2, answerIndex: 3, text: 'Which test is the best one to automate first?', options: ['A one-time check', 'A check of colours', 'A feature that changes daily', 'A check repeated every release'] },
  { id: 'qa-5', marks: 2, answerIndex: 0, text: 'A bug happens only sometimes. What do you do first?', options: ['Record what was different each time', 'Close it', 'Wait for a customer to report it', 'Rewrite the test'] },
];

const ask = (id: string, marks: number, answerIndex: number, text: string, options: string[]): AssessmentQuestion => ({
  id, marks, answerIndex, text, options,
});

const DESIGN_QUESTIONS: AssessmentQuestion[] = [
  ask('design-1', 1, 1, 'What is a wireframe mainly for?', ['Choosing colours', 'Agreeing on layout before detail', 'Writing code', 'Printing']),
  ask('design-2', 1, 2, 'Grey text on a light background is hard to read. What is the problem called?', ['Low resolution', 'Poor kerning', 'Low contrast', 'Wrong grid']),
  ask('design-3', 2, 0, 'Five users each get stuck at the same step. What do you do next?', ['Redesign that step and test again', 'Add a tooltip to every step', 'Ask 500 more people', 'Ignore it']),
  ask('design-4', 2, 3, 'Which question works best in a user interview?', ['Do you like this?', 'Would you pay for this?', 'Is this easy?', 'Tell me about the last time you did this']),
  ask('design-5', 2, 1, 'A form has 14 fields and many people leave. What do you try first?', ['Brighter buttons', 'Remove fields you do not need', 'A longer introduction', 'An animation']),
  ask('design-6', 2, 2, 'Why keep shared components in a design system?', ['To use more colours', 'To slow changes down', 'So screens stay consistent and quick to build', 'To avoid testing']),
];

const DATA_QUESTIONS: AssessmentQuestion[] = [
  ask('data-1', 1, 0, 'Which SQL keyword removes duplicate rows from a result?', ['DISTINCT', 'UNIQUE', 'GROUP', 'LIMIT']),
  ask('data-2', 1, 2, 'Salaries are 4, 5, 5, 6 and 80 lakh. Which figure describes a typical salary best?', ['The average', 'The maximum', 'The median', 'The total']),
  ask('data-3', 2, 1, 'Which join keeps every hotel, even those with no bookings?', ['INNER JOIN', 'LEFT JOIN from hotels', 'CROSS JOIN', 'SELF JOIN']),
  ask('data-4', 2, 3, 'Ice cream sales and drowning both rise in May. What is the best conclusion?', ['Ice cream is dangerous', 'Drowning sells ice cream', 'The data is wrong', 'Hot weather may explain both']),
  ask('data-5', 2, 0, 'Which chart shows a change over 12 months most clearly?', ['Line chart', 'Pie chart', 'Word cloud', 'Single number']),
  ask('data-6', 2, 2, 'A total looks twice as large as expected after a join. What do you check first?', ['The font', 'The server', 'Whether the join repeats rows', 'The chart colours']),
];

const SALES_QUESTIONS: AssessmentQuestion[] = [
  ask('sales-1', 1, 1, 'What is a lead?', ['A signed contract', 'A person or business that may buy', 'A discount', 'A manager']),
  ask('sales-2', 1, 0, 'What should you do first in a sales meeting?', ['Ask about their needs', 'Quote the price', 'Offer a discount', 'Show every feature']),
  ask('sales-3', 2, 2, 'A hotel owner says it costs too much. What is the best reply?', ['Give 50% off', 'End the meeting', 'Ask what they compare it with', 'Repeat the price']),
  ask('sales-4', 2, 3, 'You promised a feature we do not have. What now?', ['Say nothing', 'Blame the product team', 'Wait until they notice', 'Tell the customer today and offer options']),
  ask('sales-5', 2, 1, 'You contact 40 owners and 10 buy. What is your conversion rate?', ['10%', '25%', '40%', '4%']),
  ask('sales-6', 2, 0, 'Which customer should you call first?', ['One who asked for a demo today', 'One who said no last week', 'One with no phone number', 'One from another country']),
];

const SUPPORT_QUESTIONS: AssessmentQuestion[] = [
  ask('support-1', 1, 2, 'A customer is angry. What do you do first?', ['Explain the rules', 'Transfer the call', 'Listen and show you understand', 'Put them on hold']),
  ask('support-2', 1, 0, 'Which reply is clearest?', ['Your refund will arrive by Friday', 'It is being processed', 'Please wait', 'Noted']),
  ask('support-3', 2, 1, 'You do not know the answer. What do you say?', ['Guess', 'I will check and call you back by 4 pm', 'That is not my job', 'Try again tomorrow']),
  ask('support-4', 2, 3, 'Ten customers report the same error in one hour. What do you do?', ['Answer each one slowly', 'Close the tickets', 'Wait for more', 'Tell the technical team at once']),
  ask('support-5', 2, 0, 'A caller asks for a guest\'s phone number. What is right?', ['Do not share it', 'Share it if they are polite', 'Share half of it', 'Email it']),
  ask('support-6', 2, 2, 'Which is the best sign of good support?', ['Long calls', 'Many transfers', 'Problems solved in the first contact', 'Few customers']),
];

const MARKETING_QUESTIONS: AssessmentQuestion[] = [
  ask('marketing-1', 1, 1, 'What does SEO help with?', ['Printing flyers', 'Being found in search results', 'Paying staff', 'Designing logos']),
  ask('marketing-2', 1, 0, 'An advert is shown 1,000 times and clicked 20 times. What is the click rate?', ['2%', '20%', '0.2%', '50%']),
  ask('marketing-3', 2, 3, 'You have two headlines and cannot choose. What do you do?', ['Pick the longer one', 'Use neither', 'Ask a friend', 'Show each to half the audience and compare']),
  ask('marketing-4', 2, 2, 'Which line would make a hotel owner stop and read?', ['We are the best', 'Innovative solutions', 'Fill 12 more rooms this month', 'Welcome to our page']),
  ask('marketing-5', 2, 1, 'A post gets many likes but no sign-ups. What do you look at first?', ['The logo', 'What the post asks people to do', 'The time zone', 'The number of emojis']),
  ask('marketing-6', 2, 0, 'Before emailing a list of people, what do you need?', ['Their permission', 'Their home address', 'A longer email', 'Nothing']),
];

const ANDROID_QUESTIONS: AssessmentQuestion[] = [
  ask('android-1', 1, 1, 'Which keyword declares a value that cannot be reassigned in Kotlin?', ['var', 'val', 'let', 'fun']),
  ask('android-2', 1, 2, 'What does the ? in String? mean?', ['It is private', 'It is optional to import', 'It can be null', 'It is a list']),
  ask('android-3', 2, 0, 'Where should a network call run?', ['Off the main thread', 'On the main thread', 'In the layout file', 'In the manifest']),
  ask('android-4', 2, 3, 'The screen rotates and the form is cleared. What keeps the data?', ['A Toast', 'A longer timeout', 'A static colour', 'A ViewModel']),
  ask('android-5', 2, 1, 'The app must work without internet. What do you use?', ['A bigger cache icon', 'A local database that syncs later', 'More retries only', 'A splash screen']),
  ask('android-6', 2, 2, 'In Compose, what causes a screen to redraw?', ['A timer', 'A new activity', 'A change in state it reads', 'A log line']),
];

const ACCOUNTS_QUESTIONS: AssessmentQuestion[] = [
  ask('accounts-1', 1, 0, 'In double entry, every debit has a matching what?', ['Credit', 'Invoice', 'Tax', 'Asset']),
  ask('accounts-2', 1, 1, 'Which statement shows profit for a period?', ['Balance sheet', 'Income statement', 'Trial balance', 'Bank statement']),
  ask('accounts-3', 2, 2, 'An invoice is ₹10,000 plus 18% GST. What is the total?', ['₹10,018', '₹11,000', '₹11,800', '₹18,000']),
  ask('accounts-4', 2, 3, 'The bank balance and the books do not match. What do you do first?', ['Change the books', 'Call the police', 'Ignore it', 'Compare the entries one by one']),
  ask('accounts-5', 2, 0, 'A vendor sends new bank details by email. What is safest?', ['Call them on a known number first', 'Pay at once', 'Reply to the email', 'Pay half']),
  ask('accounts-6', 2, 1, 'Rent for January is paid in December. In December, it is a what?', ['Loss', 'Prepaid expense', 'Loan', 'Sale']),
];

const WRITING_QUESTIONS: AssessmentQuestion[] = [
  ask('writing-1', 1, 2, 'Which is the clearest instruction?', ['The button may be utilised', 'Click here', 'Select Save', 'Saving is possible']),
  ask('writing-2', 1, 0, 'Who should you write a help article for?', ['The person with the problem', 'The developer', 'The manager', 'Search engines only']),
  ask('writing-3', 2, 1, 'A task has seven steps in order. Which format is best?', ['One paragraph', 'A numbered list', 'A table', 'A quote']),
  ask('writing-4', 2, 3, 'A screen changed last week. What happens to its article?', ['Nothing', 'Delete it', 'Wait for complaints', 'Update the text and pictures']),
  ask('writing-5', 2, 0, 'How do you check that a guide works?', ['Watch someone follow it', 'Count the words', 'Read it silently', 'Add more pictures']),
  ask('writing-6', 2, 2, 'Which heading helps a person in a hurry?', ['Overview', 'Information', 'Move a guest to another room', 'Section 4']),
];

/** Added by the "Suggest questions" button until our AI service writes them. */
export const SUGGESTED_TEST_QUESTIONS: AssessmentQuestion[] = [
  { id: 'suggested-1', marks: 2, answerIndex: 2, text: 'A task will finish two days late. What should you do first?', options: ['Wait and see', 'Work without telling anyone', 'Tell the people who depend on it', 'Drop the task'] },
  { id: 'suggested-2', marks: 2, answerIndex: 0, text: 'What is version control, such as Git, mainly used for?', options: ['Tracking changes and working together', 'Making apps faster', 'Designing screens', 'Sending email'] },
  { id: 'suggested-3', marks: 2, answerIndex: 1, text: 'A customer reports a problem you cannot repeat. What is the best next step?', options: ['Close the report', 'Ask for the exact steps and details', 'Promise a fix today', 'Send it to another team'] },
  { id: 'suggested-4', marks: 2, answerIndex: 3, text: 'Which password habit is safest?', options: ['One strong password everywhere', 'Sharing it with your manager', 'Writing it on paper', 'A password manager with a different one for each site'] },
  { id: 'suggested-5', marks: 2, answerIndex: 1, text: 'Two urgent tasks arrive together. How do you choose?', options: ['Do the easier one', 'Compare the effect of each and agree with your lead', 'Do both halfway', 'Choose the one that came first'] },
];

export const ASSESSMENT_SETUPS: Record<string, AssessmentSetup> = {
  'java-developer': { jobId: 'java-developer', minutes: 10, questions: JAVA_QUESTIONS },
  'frontend-engineer': { jobId: 'frontend-engineer', minutes: 10, questions: FRONTEND_QUESTIONS },
  'qa-engineer': { jobId: 'qa-engineer', minutes: 10, questions: QA_QUESTIONS },
  'product-designer': { jobId: 'product-designer', minutes: 10, questions: DESIGN_QUESTIONS },
  'data-analyst': { jobId: 'data-analyst', minutes: 10, questions: DATA_QUESTIONS },
  'sales-executive': { jobId: 'sales-executive', minutes: 10, questions: SALES_QUESTIONS },
  'support-specialist': { jobId: 'support-specialist', minutes: 10, questions: SUPPORT_QUESTIONS },
  'marketing-intern': { jobId: 'marketing-intern', minutes: 10, questions: MARKETING_QUESTIONS },
  'android-developer': { jobId: 'android-developer', minutes: 10, questions: ANDROID_QUESTIONS },
  'accounts-executive': { jobId: 'accounts-executive', minutes: 10, questions: ACCOUNTS_QUESTIONS },
  'technical-writer': { jobId: 'technical-writer', minutes: 10, questions: WRITING_QUESTIONS },
};
