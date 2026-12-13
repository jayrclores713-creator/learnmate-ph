export type Grade = 2 | 5;
export type Subject =
  | 'English' | 'Filipino' | 'Mathematics' | 'Science'
  | 'Makabansa' | 'GMRC' | 'Music and Arts' | 'Physical Education and Health'
  | 'Araling Panlipunan' | 'EPP' | 'MAPEH';
export type Difficulty = 'Easy' | 'Average' | 'Difficult';
export type Question = {
  id: string; grade: Grade; subject: Subject; quarter: 1 | 2 | 3 | 4;
  topic: string; difficulty: Difficulty; question: string; choices: string[];
  answer: string; explanation: string;
};

// The built-in sample questions were removed.
// Add your own in the app: Teacher -> Manage questions -> Add question / Generate from file.
export const initialQuestions: Question[] = [];
