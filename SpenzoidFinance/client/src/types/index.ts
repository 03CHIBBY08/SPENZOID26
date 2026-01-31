export interface ChatMessage {
  id: string;
  message: string;
  response: string;
  timestamp: Date;
  isUser: boolean;
  agentResponse?: AgentResponse;
}

// Rich agent response structure for agentic conversations
export interface AgentResponse {
  success: boolean;
  agent: {
    name: string;
    icon: string;
    description: string;
    reasoning?: string;
  };
  response: {
    message: string;
    data?: any;
    confidence?: 'high' | 'medium' | 'low';
  };
  actions?: {
    id: string;
    label: string;
    type: 'primary' | 'secondary';
    endpoint?: string;
    payload?: any;
  }[];
  suggestions?: {
    id: string;
    text: string;
    intent: string;
  }[];
  context?: {
    conversationId?: string;
    nextSteps?: string[];
    relatedAgents?: string[];
  };
}

export interface ExpenseFormData {
  description: string;
  amount: number;
  category: string;
  date: Date;
  notes?: string;
}

export interface DashboardStats {
  totalBalance: number;
  monthlyBudget: number;
  monthlySpent: number;
  savingsProgress: number;
}

// Agent response types
export interface PredictionAgentResponse {
  success: boolean;
  agent: string;
  result: {
    predictedAmount?: number;
    confidence?: string;
    trend?: 'increasing' | 'decreasing' | 'stable';
    historicalAverage?: number;
    recentAverage?: number;
    changePercent?: number;
    message?: string;
  };
}

export interface BudgetingAgentResponse {
  success: boolean;
  agent: string;
  result: string;
}

export interface InvestmentSuggestion {
  type: string;
  allocation: string;
  reason: string;
}

export interface InvestmentAgentResponse {
  success: boolean;
  agent: string;
  result: {
    message: string;
    goalAdvice?: string;
    suggestions: InvestmentSuggestion[];
    disclaimer?: string;
  };
}

export interface ComprehensiveInsights {
  success: boolean;
  insights: {
    budgetingInsight: string;
    spendingPrediction: {
      predictedAmount: number;
      confidence: string;
      trend: string;
      historicalAverage: number;
    } | null;
    spendingTrend: {
      trend: string;
      recentAverage: number;
      changePercent: number;
    } | null;
    investmentAdvice: {
      message: string;
      goalAdvice: string;
      suggestions: InvestmentSuggestion[];
    } | null;
    timestamp: string;
    agentsUsed: string[];
  };
  summary: string;
}

// Analytics types
export interface CategoryData {
  category: string;
  total: string;
}

export interface MonthlyData {
  month: string;
  total: string;
}

// Agent configuration and constants
export interface AgentInfo {
  id: string;
  name: string;
  icon: string;
  description: string;
  capabilities: string[];
  color: string;
}

// Agent configuration
export const AGENTS: Record<string, AgentInfo> = {
  budgeting: {
    id: 'budgeting',
    name: 'Budgeting Agent',
    icon: '💰',
    description: 'Helps manage budgets and track expenses',
    capabilities: ['Expense categorization', 'Budget tracking', 'Spending analysis', 'Financial nudges'],
    color: 'bg-green-100 text-green-800 border-green-200'
  },
  prediction: {
    id: 'prediction',
    name: 'Prediction Agent',
    icon: '📈',
    description: 'Forecasts spending using advanced algorithms',
    capabilities: ['Spending forecasts', 'Trend analysis', 'Linear regression modeling', 'Future planning'],
    color: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  investment: {
    id: 'investment',
    name: 'Investment Agent',
    icon: '📊',
    description: 'Provides personalized investment advice',
    capabilities: ['Portfolio recommendations', 'Risk assessment', 'Investment strategies', 'Goal-based planning'],
    color: 'bg-purple-100 text-purple-800 border-purple-200'
  },
  education: {
    id: 'education',
    name: 'Education Agent',
    icon: '🎓',
    description: 'Teaches financial literacy through interactive learning',
    capabilities: ['Financial quizzes', 'Learning modules', 'Progress tracking', 'Skill assessment'],
    color: 'bg-orange-100 text-orange-800 border-orange-200'
  },
  chat: {
    id: 'chat',
    name: 'Chat Agent',
    icon: '💬',
    description: 'General financial guidance and conversation',
    capabilities: ['General advice', 'Intent recognition', 'Conversation management', 'User support'],
    color: 'bg-gray-100 text-gray-800 border-gray-200'
  }
};

// Styling constants
export const CONFIDENCE_STYLES = {
  high: 'bg-green-50 border-green-200 text-green-800',
  medium: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  low: 'bg-red-50 border-red-200 text-red-800'
};

export const ACTION_BUTTON_STYLES = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
};
