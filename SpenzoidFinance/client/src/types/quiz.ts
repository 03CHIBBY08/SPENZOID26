export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  xpReward: number;
  correctAnswer?: number; // Only included in quiz results
}

export interface QuizAnswer {
  questionId: string;
  selectedOption: number;
  isCorrect: boolean;
  correctAnswer: number;
  xpEarned: number;
}

export interface QuizResult {
  isCorrect: boolean;
  correctAnswer: number;
  explanation?: string;
  xpEarned: number;
  totalXP: number;
}

export interface QuizSession {
  currentQuestion: QuizQuestion | null;
  isLoading: boolean;
  isAnswered: boolean;
  result: QuizResult | null;
}

export interface UserStats {
  xpPoints: number;
  points: number;
  streak: number;
  correctAnswers: number;
  totalQuestions: number;
}