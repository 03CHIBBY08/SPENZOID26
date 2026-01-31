import { storage } from "./storage";
import type { User, Expense, UpdateUserProfile } from "../shared/schema";

// Base Agent interface with enhanced response structure
export interface Agent {
  name: string;
  description: string;
  icon: string;
  capabilities: string[];
  process(userId: string, data: any): Promise<AgentResponse>;
}

// Rich response structure for agentic conversations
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

// Budgeting Agent - categorizes expenses and suggests nudges
export class BudgetingAgent implements Agent {
  name = "Budgeting Agent";
  description = "Helps you manage your budget, categorize expenses, and stay on track with spending goals";
  icon = "💰";
  capabilities = ["Expense categorization", "Budget tracking", "Spending analysis", "Financial nudges"];

  async process(userId: string, data: any): Promise<AgentResponse> {
    const { expense, action, message } = data;
    
    if (action === "categorize_expense") {
      return this.categorizeExpenseResponse(expense, userId);
    } else if (action === "budget_nudge") {
      return this.generateBudgetNudgeResponse(userId);
    } else if (action === "general_budget_help") {
      return this.generalBudgetHelpResponse(userId, message);
    }
    
    return this.defaultResponse(userId);
  }

  private categorizeExpense(description: string): string {
    const desc = description.toLowerCase();
    
    if (desc.includes("food") || desc.includes("restaurant") || desc.includes("grocery") || desc.includes("coffee")) {
      return "Food & Dining";
    } else if (desc.includes("gas") || desc.includes("uber") || desc.includes("taxi") || desc.includes("bus") || desc.includes("car")) {
      return "Transportation";
    } else if (desc.includes("movie") || desc.includes("netflix") || desc.includes("game") || desc.includes("concert")) {
      return "Entertainment";
    } else if (desc.includes("clothes") || desc.includes("amazon") || desc.includes("store") || desc.includes("shopping")) {
      return "Shopping";
    } else if (desc.includes("electric") || desc.includes("water") || desc.includes("phone") || desc.includes("internet") || desc.includes("rent")) {
      return "Bills & Utilities";
    } else if (desc.includes("doctor") || desc.includes("medicine") || desc.includes("hospital") || desc.includes("pharmacy")) {
      return "Healthcare";
    }
    
    return "Other";
  }

  private async categorizeExpenseResponse(expense: string, userId: string): Promise<AgentResponse> {
    const category = this.categorizeExpense(expense);
    const user = await storage.getUser(userId);
    
    return {
      success: true,
      agent: {
        name: this.name,
        icon: this.icon,
        description: this.description,
        reasoning: "I analyzed the expense description and matched it to the most appropriate category based on keywords."
      },
      response: {
        message: `I've categorized "${expense}" as **${category}**. This helps track your spending patterns!`,
        data: { category, originalExpense: expense },
        confidence: 'high'
      },
      actions: [
        {
          id: 'add_expense',
          label: 'Add This Expense',
          type: 'primary',
          endpoint: '/api/expenses',
          payload: { description: expense, category }
        },
        {
          id: 'view_category_spending',
          label: `View ${category} Spending`,
          type: 'secondary'
        }
      ],
      suggestions: [
        { id: 'track_budget', text: 'How am I doing with my budget?', intent: 'budget_status' },
        { id: 'spending_tips', text: `Tips to reduce ${category} expenses`, intent: 'saving_tips' }
      ],
      context: {
        nextSteps: ['Add the expense to your tracker', 'Review spending in this category'],
        relatedAgents: ['prediction']
      }
    };
  }

  private async generateBudgetNudge(userId: string): Promise<string> {
    const user = await storage.getUser(userId);
    if (!user) return "Set up your profile to get personalized budget advice!";

    const currentMonth = new Date();
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const expenses = await storage.getExpensesByDateRange(userId, startOfMonth, new Date());
    
    const totalSpent = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    const monthlyBudget = parseFloat(user.monthlyBudget || "0");
    
    if (monthlyBudget === 0) {
      return "💡 Set a monthly budget to track your spending progress!";
    }
    
    const spentPercentage = (totalSpent / monthlyBudget) * 100;
    
    if (spentPercentage > 90) {
      return "🚨 You've spent 90% of your monthly budget! Consider reducing discretionary spending.";
    } else if (spentPercentage > 75) {
      return "⚠️ You've used 75% of your budget. Time to be more mindful of your spending.";
    } else if (spentPercentage > 50) {
      return "📊 You're halfway through your monthly budget. Keep tracking your expenses!";
    } else {
      return "✅ Great job staying within budget! You're on track for the month.";
    }
  }

  private async generateBudgetNudgeResponse(userId: string): Promise<AgentResponse> {
    const user = await storage.getUser(userId);
    
    if (!user) {
      return {
        success: true,
        agent: {
          name: this.name,
          icon: this.icon,
          description: this.description,
          reasoning: "I need your profile information to provide personalized budget insights."
        },
        response: {
          message: "To give you personalized budget advice, I need you to complete your financial profile first!",
          confidence: 'high'
        },
        actions: [
          {
            id: 'complete_profile',
            label: 'Complete Profile',
            type: 'primary'
          }
        ],
        suggestions: [
          { id: 'learn_budgeting', text: 'Teach me about budgeting basics', intent: 'education' }
        ]
      };
    }

    const currentMonth = new Date();
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const expenses = await storage.getExpensesByDateRange(userId, startOfMonth, new Date());
    
    const totalSpent = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    const monthlyBudget = parseFloat(user.monthlyBudget || "0");
    const remaining = monthlyBudget - totalSpent;
    const spentPercentage = monthlyBudget > 0 ? (totalSpent / monthlyBudget) * 100 : 0;

    let message = "";
    let actions = [];
    let suggestions = [];
    let confidence: 'high' | 'medium' | 'low' = 'high';

    if (monthlyBudget === 0) {
      message = "💡 Set a monthly budget to track your spending progress!";
      actions = [
        { id: 'set_budget', label: 'Set Monthly Budget', type: 'primary' as const },
        { id: 'view_expenses', label: 'View Recent Expenses', type: 'secondary' as const }
      ];
    } else if (spentPercentage > 90) {
      message = `🚨 You've spent $${totalSpent.toFixed(2)} (${spentPercentage.toFixed(1)}%) of your $${monthlyBudget} budget! Only $${remaining.toFixed(2)} remaining.`;
      actions = [
        { id: 'view_categories', label: 'Review Spending by Category', type: 'primary' as const },
        { id: 'reduce_expenses', label: 'Get Saving Tips', type: 'secondary' as const }
      ];
      suggestions = [
        { id: 'expense_analysis', text: 'Where can I cut spending?', intent: 'saving_tips' },
        { id: 'next_month_budget', text: 'Help me plan next month\'s budget', intent: 'budget_planning' }
      ];
    } else if (spentPercentage > 75) {
      message = `⚠️ You've used ${spentPercentage.toFixed(1)}% of your budget ($${totalSpent.toFixed(2)} of $${monthlyBudget}). $${remaining.toFixed(2)} remaining.`;
      actions = [
        { id: 'track_remaining', label: 'Track Remaining Budget', type: 'primary' as const }
      ];
    } else {
      message = `✅ Great job! You've spent $${totalSpent.toFixed(2)} (${spentPercentage.toFixed(1)}%) of your $${monthlyBudget} budget. Keep it up!`;
      suggestions = [
        { id: 'investment_advice', text: 'How should I invest my savings?', intent: 'investment' },
        { id: 'increase_savings', text: 'Ways to save even more money', intent: 'saving_tips' }
      ];
    }

    return {
      success: true,
      agent: {
        name: this.name,
        icon: this.icon,
        description: this.description,
        reasoning: "I analyzed your monthly spending against your budget to provide personalized insights."
      },
      response: {
        message,
        data: { 
          totalSpent, 
          monthlyBudget, 
          remaining, 
          spentPercentage: Math.round(spentPercentage * 10) / 10,
          expenseCount: expenses.length
        },
        confidence
      },
      actions,
      suggestions,
      context: {
        nextSteps: spentPercentage > 75 ? 
          ['Review spending by category', 'Consider reducing discretionary expenses'] :
          ['Continue tracking expenses', 'Maintain good spending habits'],
        relatedAgents: ['prediction', 'investment']
      }
    };
  }

  private async generalBudgetHelpResponse(userId: string, message: string): Promise<AgentResponse> {
    return {
      success: true,
      agent: {
        name: this.name,
        icon: this.icon,
        description: this.description,
        reasoning: "I'm here to help with all your budgeting questions and provide actionable advice."
      },
      response: {
        message: "I'm your budgeting expert! I can help you track expenses, set budgets, analyze spending patterns, and provide personalized financial nudges to keep you on track.",
        confidence: 'high'
      },
      actions: [
        { id: 'check_budget_status', label: 'Check Budget Status', type: 'primary' },
        { id: 'add_expense', label: 'Add New Expense', type: 'secondary' },
        { id: 'view_spending_trends', label: 'View Spending Trends', type: 'secondary' }
      ],
      suggestions: [
        { id: 'budget_nudge', text: 'How am I doing with my budget this month?', intent: 'budget_status' },
        { id: 'categorize', text: 'Help me categorize an expense', intent: 'categorize_expense' },
        { id: 'spending_analysis', text: 'Show me my spending patterns', intent: 'spending_analysis' }
      ]
    };
  }

  private async defaultResponse(userId: string): Promise<AgentResponse> {
    return {
      success: true,
      agent: {
        name: this.name,
        icon: this.icon,
        description: this.description
      },
      response: {
        message: "I'm here to help you manage your budget effectively. What would you like to know?",
        confidence: 'medium'
      },
      suggestions: [
        { id: 'budget_status', text: 'Check my budget status', intent: 'budget_nudge' },
        { id: 'categorize_expense', text: 'Categorize an expense', intent: 'categorize_expense' }
      ]
    };
  }
}

// Prediction Agent - forecasts monthly spend using Linear Regression
export class PredictionAgent implements Agent {
  name = "Prediction Agent";
  description = "Analyzes your spending patterns and predicts future expenses using advanced algorithms";
  icon = "📈";
  capabilities = ["Spending forecasts", "Trend analysis", "Linear regression modeling", "Future planning"];

  async process(userId: string, data: any): Promise<AgentResponse> {
    const { action, message } = data;
    
    if (action === "predict_monthly_spend") {
      return this.predictMonthlySpendResponse(userId);
    } else if (action === "spending_trend") {
      return this.analyzeSpendingTrendResponse(userId);
    } else if (action === "general_prediction_help") {
      return this.generalPredictionHelpResponse(userId, message);
    }
    
    return this.defaultResponse(userId);
  }

  private async predictMonthlySpend(userId: string): Promise<any> {
    const user = await storage.getUser(userId);
    if (!user) return null;

    // Get user's historical expenses
    const userExpenses = await storage.getExpenses(userId);
    
    // If not enough data, use synthetic data similar to user's profile
    let expenses = userExpenses;
    if (userExpenses.length < 10) {
      const syntheticData = await storage.getSyntheticExpensesByProfile({
        incomeRange: user.monthlyIncomeRange || undefined,
        spendingHabit: user.spendingHabit || undefined
      });
      // Convert synthetic data to expense format for compatibility
      const convertedSyntheticData = syntheticData.map(expense => ({
        ...expense,
        userId: userId,
        description: `${expense.category} expense`,
        notes: null
      }));
      expenses = [...userExpenses, ...convertedSyntheticData];
    }
    
    // Simple linear regression prediction
    const monthlyTotals = this.groupExpensesByMonth(expenses);
    if (monthlyTotals.length < 2) {
      return {
        predictedAmount: this.getAverageSpending(expenses),
        confidence: "Low - Limited data available",
        trend: "stable"
      };
    }
    
    const prediction = this.simpleLinearRegression(monthlyTotals);
    
    return {
      predictedAmount: Math.round(prediction.prediction * 100) / 100,
      confidence: prediction.confidence,
      trend: prediction.trend,
      historicalAverage: Math.round(this.getAverageSpending(expenses) * 100) / 100
    };
  }

  private async analyzeSpendingTrend(userId: string): Promise<any> {
    const expenses = await storage.getExpenses(userId);
    const monthlyData = await storage.getMonthlyExpenseStats(userId);
    
    if (monthlyData.length < 2) {
      return { trend: "insufficient_data", message: "Not enough data for trend analysis" };
    }
    
    const amounts = monthlyData.map(d => parseFloat(d.total));
    const recentAvg = amounts.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
    const olderAvg = amounts.slice(3, 6).reduce((a, b) => a + b, 0) / 3;
    
    let trend = "stable";
    if (recentAvg > olderAvg * 1.1) trend = "increasing";
    else if (recentAvg < olderAvg * 0.9) trend = "decreasing";
    
    return {
      trend,
      recentAverage: Math.round(recentAvg * 100) / 100,
      changePercent: Math.round(((recentAvg - olderAvg) / olderAvg) * 100 * 100) / 100
    };
  }

  private groupExpensesByMonth(expenses: Expense[]): number[] {
    const monthlyTotals: { [key: string]: number } = {};
    
    expenses.forEach(expense => {
      const date = new Date(expense.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
      monthlyTotals[monthKey] = (monthlyTotals[monthKey] || 0) + parseFloat(expense.amount);
    });
    
    return Object.values(monthlyTotals);
  }

  private getAverageSpending(expenses: Expense[]): number {
    if (expenses.length === 0) return 0;
    const total = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    return total / expenses.length * 30; // Approximate monthly
  }

  private simpleLinearRegression(data: number[]): any {
    const n = data.length;
    const x = Array.from({ length: n }, (_, i) => i + 1);
    const y = data;
    
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((acc, xi, i) => acc + xi * y[i], 0);
    const sumXX = x.reduce((acc, xi) => acc + xi * xi, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    const nextMonth = n + 1;
    const prediction = slope * nextMonth + intercept;
    
    // Determine confidence and trend
    const trend = slope > 5 ? "increasing" : slope < -5 ? "decreasing" : "stable";
    const confidence = n >= 6 ? "High" : n >= 3 ? "Medium" : "Low";
    
    return { prediction, trend, confidence };
  }
}

// Investment Agent - suggests investments based on user profile
export class InvestmentAgent implements Agent {
  name = "Investment Agent";

  async process(userId: string, data: any): Promise<any> {
    const { action } = data;
    
    if (action === "investment_advice") {
      return this.generateInvestmentAdvice(userId);
    } else if (action === "portfolio_suggestion") {
      return this.suggestPortfolio(userId);
    }
    
    return null;
  }

  private async generateInvestmentAdvice(userId: string): Promise<any> {
    const user = await storage.getUser(userId);
    if (!user || !user.profileCompleted) {
      return {
        message: "Complete your financial profile to get personalized investment advice!",
        suggestions: []
      };
    }

    const financialGoal = user.financialGoal;
    const riskAppetite = user.riskAppetite;
    const monthlyIncomeRange = user.monthlyIncomeRange;
    const suggestions = [];

    // Base advice on risk appetite
    if (!riskAppetite || !financialGoal) {
      return {
        message: "Please complete your financial profile to get personalized investment advice!",
        suggestions: []
      };
    }
    
    if (riskAppetite === "Low") {
      suggestions.push({
        type: "Bonds & CDs",
        allocation: "60%", 
        reason: "Safe, steady returns matching your low risk preference"
      });
      suggestions.push({
        type: "Index Funds",
        allocation: "30%",
        reason: "Diversified, low-cost growth potential"
      });
      suggestions.push({
        type: "Cash/Savings",
        allocation: "10%",
        reason: "Emergency fund and liquidity"
      });
    } else if (riskAppetite === "Medium") {
      suggestions.push({
        type: "Index Funds",
        allocation: "50%",
        reason: "Balanced growth with moderate risk"
      });
      suggestions.push({
        type: "Individual Stocks",
        allocation: "25%",
        reason: "Higher growth potential for moderate risk tolerance"
      });
      suggestions.push({
        type: "Bonds",
        allocation: "25%",
        reason: "Stability and income generation"
      });
    } else { // High risk
      suggestions.push({
        type: "Growth Stocks",
        allocation: "40%",
        reason: "High growth potential matching your risk appetite"
      });
      suggestions.push({
        type: "Index Funds",
        allocation: "30%",
        reason: "Diversified market exposure"
      });
      suggestions.push({
        type: "Emerging Markets",
        allocation: "20%",
        reason: "High growth potential from developing markets"
      });
      suggestions.push({
        type: "Bonds",
        allocation: "10%",
        reason: "Small allocation for stability"
      });
    }

    // Adjust based on financial goal
    let goalAdvice = "";
    switch (financialGoal) {
      case "Emergency Fund":
        goalAdvice = "Focus on building 3-6 months of expenses in high-yield savings before investing.";
        break;
      case "Save":
        goalAdvice = "Consider a mix of savings accounts and conservative investments for your savings goal.";
        break;
      case "Invest": 
        goalAdvice = "Great choice! Diversified investing can help grow your wealth over time.";
        break;
      case "Education":
        goalAdvice = "Consider 529 plans or conservative investments with a shorter time horizon.";
        break;
    }

    return {
      message: `Based on your ${riskAppetite.toLowerCase()} risk tolerance and ${financialGoal.toLowerCase()} goal:`,
      goalAdvice,
      suggestions,
      disclaimer: "This is educational content only. Consult with a financial advisor for personalized advice."
    };
  }

  private async suggestPortfolio(userId: string): Promise<any> {
    const advice = await this.generateInvestmentAdvice(userId);
    
    return {
      portfolio: advice.suggestions,
      rebalanceFrequency: "Quarterly",
      nextReview: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    };
  }
}

// Education Agent - manages quizzes and XP tracking
export class EducationAgent implements Agent {
  name = "Education Agent";

  async process(userId: string, data: any): Promise<any> {
    const { action } = data;
    
    if (action === "get_quiz") {
      return this.getRandomQuiz(data.category);
    } else if (action === "submit_answer") {
      return this.processQuizAnswer(userId, data);
    } else if (action === "get_progress") {
      return this.getUserProgress(userId);
    }
    
    return null;
  }

  private async getRandomQuiz(category?: string): Promise<any> {
    const questions = await storage.getQuizQuestions(category);
    if (questions.length === 0) return null;
    
    const randomIndex = Math.floor(Math.random() * questions.length);
    const question = questions[randomIndex];
    
    return {
      id: question.id,
      question: question.question,
      options: question.options,
      category: question.category,
      difficulty: question.difficulty,
      xpReward: question.xpReward
    };
  }

  private async processQuizAnswer(userId: string, data: any): Promise<any> {
    const { questionId, answer } = data;
    const question = await storage.getQuizQuestion(questionId);
    
    if (!question) return null;
    
    const isCorrect = answer === question.correctAnswer;
    
    // Record progress
    await storage.recordQuizProgress({
      userId,
      questionId,
      isCorrect
    });
    
    // Award XP if correct
    if (isCorrect) {
      const user = await storage.getUser(userId);
      if (user) {
        const newXP = (user.xpPoints || 0) + (question.xpReward || 10);
        await storage.updateUserXP(userId, newXP);
        
        // Check for streak
        await this.updateStreak(userId);
      }
    }
    
    return {
      correct: isCorrect,
      correctAnswer: question.correctAnswer,
      xpGained: isCorrect ? question.xpReward : 0,
      explanation: this.getExplanation(question.category, question.correctAnswer, question.options)
    };
  }

  private async updateStreak(userId: string): Promise<void> {
    const user = await storage.getUser(userId);
    if (!user) return;
    
    const today = new Date();
    const lastActive = user.lastActiveDate ? new Date(user.lastActiveDate) : null;
    
    let newStreak = user.streak || 0;
    
    if (!lastActive) {
      newStreak = 1;
    } else {
      const daysDiff = Math.floor((today.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
      if (daysDiff === 1) {
        newStreak += 1;
      } else if (daysDiff > 1) {
        newStreak = 1;
      }
      // If same day, keep current streak
    }
    
    await storage.updateUserStreak(userId, newStreak);
  }

  private async getUserProgress(userId: string): Promise<any> {
    const user = await storage.getUser(userId);
    const correctAnswers = await storage.getCorrectQuizAnswers(userId);
    const totalAnswers = await storage.getTotalQuizAnswers(userId);
    
    return {
      xpPoints: user?.xpPoints || 0,
      streak: user?.streak || 0,
      correctAnswers,
      totalAnswers,
      accuracy: totalAnswers > 0 ? Math.round((correctAnswers / totalAnswers) * 100) : 0
    };
  }

  private getExplanation(category: string, correctAnswer: number, options: any): string {
    // Simple explanations based on correct answer
    const explanations = {
      "budgeting": [
        "The 50/30/20 rule is a popular budgeting framework that helps balance needs, wants, and financial goals.",
        "Tracking expenses helps you understand your spending patterns and make informed financial decisions.",
      ],
      "investing": [
        "Diversification reduces risk by spreading investments across different asset types.",
        "Compound interest grows your money exponentially over time by earning returns on both principal and previous gains.",
      ],
      "saving": [
        "A 3-6 month emergency fund provides financial security for unexpected expenses or income loss.",
      ]
    };
    
    const categoryExplanations = explanations[category as keyof typeof explanations];
    return categoryExplanations?.[0] || "Great job learning about personal finance!";
  }
}

// Chat Agent - conversational financial mentor
export class ChatAgent implements Agent {
  name = "Chat Agent";

  async process(userId: string, data: any): Promise<any> {
    const { message, context } = data;
    
    // Analyze message intent
    const intent = this.analyzeIntent(message);
    
    // Get user context
    const user = await storage.getUser(userId);
    const recentExpenses = await storage.getExpenses(userId);
    
    return this.generateResponse(intent, message, user, recentExpenses.slice(0, 5));
  }

  private analyzeIntent(message: string): string {
    const msg = message.toLowerCase();
    
    if (msg.includes("budget") || msg.includes("spend")) return "budgeting";
    if (msg.includes("save") || msg.includes("saving")) return "saving";
    if (msg.includes("invest") || msg.includes("investment")) return "investing";
    if (msg.includes("debt") || msg.includes("loan")) return "debt";
    if (msg.includes("expense") || msg.includes("cost")) return "expenses";
    if (msg.includes("goal") || msg.includes("target")) return "goals";
    
    return "general";
  }

  private generateResponse(intent: string, message: string, user: User | undefined, recentExpenses: Expense[]): string {
    const userName = user?.firstName || "there";
    
    switch (intent) {
      case "budgeting":
        if (!user?.profileCompleted) {
          return `Hi ${userName}! To give you personalized budgeting advice, I'll need you to complete your financial profile first. This helps me understand your income and spending habits.`;
        }
        return `Hi ${userName}! I can help you with budgeting. Based on your ${user.spendingHabit?.toLowerCase()} spending style, I recommend tracking your expenses daily and reviewing your budget weekly. Would you like specific tips for your spending category?`;
      
      case "saving":
        return `Great question about saving, ${userName}! Here are some proven strategies: 1) Pay yourself first by automating savings, 2) Use the 52-week challenge, 3) Find small expenses to cut. What's your current savings goal?`;
      
      case "investing":
        if (!user?.profileCompleted) {
          return `${userName}, I'd love to help with investing advice! First, let's complete your risk assessment in your profile. This ensures I give you advice that matches your comfort level.`;
        }
        return `Based on your ${user.riskAppetite?.toLowerCase()} risk tolerance, ${userName}, I can suggest some investment strategies. For ${user.financialGoal?.toLowerCase()} goals, diversification is key. Would you like specific recommendations?`;
      
      case "expenses":
        if (recentExpenses.length > 0) {
          const total = recentExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
          const avgDaily = Math.round((total / 7) * 100) / 100;
          return `Looking at your recent expenses, ${userName}, you've spent $${total.toFixed(2)} in the last few transactions. That's about $${avgDaily} per day. Your biggest expense was ${recentExpenses[0].description} for $${recentExpenses[0].amount}. Want help categorizing or reducing any expenses?`;
        }
        return `I don't see any recent expenses, ${userName}. Start tracking your spending to get personalized insights! Every dollar counts toward your financial goals.`;
      
      case "goals":
        return `Goal setting is crucial, ${userName}! The SMART framework works great for financial goals: Specific, Measurable, Achievable, Relevant, Time-bound. What financial goal are you working toward?`;
      
      default:
        return `Hi ${userName}! I'm your AI financial buddy. I can help you with budgeting, saving, investing, expense tracking, and setting financial goals. What would you like to know about managing your finances?`;
    }
  }
}

// Export all agents
export const agents = {
  budgeting: new BudgetingAgent(),
  prediction: new PredictionAgent(), 
  investment: new InvestmentAgent(),
  education: new EducationAgent(),
  chat: new ChatAgent()
};