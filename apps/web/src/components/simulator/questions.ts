export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type InputMode = 'voice' | 'text';
export type VoiceEngine = 'neural' | 'native';

export type InterviewQuestion = {
  text: string;
  difficulty: Difficulty;
  category: string;
  isFollowUp?: boolean;
};

export const QUESTIONS: InterviewQuestion[] = [
  {
    text: 'Walk me through a project you are most proud of and the trade-offs you made along the way.',
    difficulty: 'Easy',
    category: 'Behavioral',
  },
  {
    text: 'How would you design a rate limiter for a public API that serves millions of requests per minute?',
    difficulty: 'Hard',
    category: 'System Design',
  },
  {
    text: 'What happens between typing a URL into the browser and seeing the rendered page?',
    difficulty: 'Medium',
    category: 'Conceptual',
  },
  {
    text: 'Explain how React reconciliation decides which parts of the DOM to update, and when keys actually matter.',
    difficulty: 'Hard',
    category: 'Conceptual',
  },
  {
    text: 'You mentioned keys. What specifically goes wrong if you use array indexes as keys in a sortable list?',
    difficulty: 'Medium',
    category: 'Conceptual',
    isFollowUp: true,
  },
  {
    text: 'Tell me about a time you disagreed with a technical decision. How did you handle it?',
    difficulty: 'Medium',
    category: 'Behavioral',
  },
  {
    text: 'How would you find the k most frequent elements in a stream of integers?',
    difficulty: 'Medium',
    category: 'Algorithms',
  },
  {
    text: 'What would you change about that approach if memory were severely constrained?',
    difficulty: 'Hard',
    category: 'Algorithms',
    isFollowUp: true,
  },
  {
    text: 'Compare optimistic and pessimistic concurrency control. When would you choose each?',
    difficulty: 'Hard',
    category: 'Databases',
  },
  {
    text: 'How do you approach debugging a performance regression that only appears in production?',
    difficulty: 'Medium',
    category: 'Practical',
  },
  {
    text: 'Describe how you would onboard onto a large, unfamiliar codebase in your first two weeks.',
    difficulty: 'Easy',
    category: 'Behavioral',
  },
  {
    text: 'Do you have any questions for us about the team or the role?',
    difficulty: 'Easy',
    category: 'Closing',
  },
];

export const SAMPLE_TRANSCRIPT =
  'So the way I would think about this is to start from the constraints. First, I want to clarify what scale we are designing for and which guarantees matter most. Then I would break the problem into smaller pieces, reason about the trade-offs of each, and validate the approach with a concrete example before going deeper.';
