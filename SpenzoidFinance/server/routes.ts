import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./auth";
import { insertExpenseSchema, insertGoalSchema } from "../shared/schema";
import { z } from "zod";
import { agentManager } from "./agentManager";

// Helper function to convert income range to estimated value
function getIncomeEstimate(incomeRange: string): number {
  switch (incomeRange) {
    case '0-2000': return 1000;
    case '2000-5000': return 3500;
    case '5000-10000': return 7500;
    case '10000+': return 12000;
    default: return 3000; // fallback
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Expense routes
  app.get('/api/expenses', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const expenses = await storage.getExpenses(userId);
      res.json(expenses);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });

  app.post('/api/expenses', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const expenseData = insertExpenseSchema.parse({ ...req.body, userId });
      const expense = await storage.createExpense(expenseData);
      
      // Award points for adding expense
      const user = await storage.getUser(userId);
      if (user) {
        await storage.updateUserPoints(userId, (user.points || 0) + 10);
      }
      
      res.json(expense);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        console.error("Error creating expense:", error);
        res.status(500).json({ message: "Failed to create expense" });
      }
    }
  });

  app.put('/api/expenses/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const expenseData = insertExpenseSchema.partial().parse(req.body);
      const expense = await storage.updateExpense(id, expenseData);
      res.json(expense);
    } catch (error) {
      console.error("Error updating expense:", error);
      res.status(500).json({ message: "Failed to update expense" });
    }
  });

  app.delete('/api/expenses/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteExpense(id);
      res.json({ message: "Expense deleted successfully" });
    } catch (error) {
      console.error("Error deleting expense:", error);
      res.status(500).json({ message: "Failed to delete expense" });
    }
  });

  // Goal routes
  app.get('/api/goals', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const goals = await storage.getGoals(userId);
      res.json(goals);
    } catch (error) {
      console.error("Error fetching goals:", error);
      res.status(500).json({ message: "Failed to fetch goals" });
    }
  });

  app.post('/api/goals', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const goalData = insertGoalSchema.parse({ ...req.body, userId });
      const goal = await storage.createGoal(goalData);
      res.json(goal);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        console.error("Error creating goal:", error);
        res.status(500).json({ message: "Failed to create goal" });
      }
    }
  });

  // Analytics routes
  app.get('/api/analytics/expenses-by-category', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const data = await storage.getExpensesByCategory(userId);
      res.json(data);
    } catch (error) {
      console.error("Error fetching expense analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.get('/api/analytics/monthly-expenses', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const data = await storage.getMonthlyExpenseStats(userId);
      res.json(data);
    } catch (error) {
      console.error("Error fetching monthly analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Advanced Analytics Endpoints
  app.get('/api/analytics/cash-flow', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const { timeRange = 'month' } = req.query;
      
      // Get user profile for income data
      const user = await storage.getUser(userId);
      const monthlyIncome = user && user.monthlyIncomeRange ? getIncomeEstimate(user.monthlyIncomeRange) : 3000;
      const expenses = await storage.getExpenses(userId);
      
      // Group expenses by time period
      const now = new Date();
      let groupedData: { [key: string]: number } = {};
      
      expenses.forEach(expense => {
        const expenseDate = new Date(expense.date);
        let key: string;
        
        switch (timeRange) {
          case 'week':
            const weekStart = new Date(expenseDate);
            weekStart.setDate(expenseDate.getDate() - expenseDate.getDay());
            key = weekStart.toISOString().split('T')[0];
            break;
          case 'month':
            key = `${expenseDate.getFullYear()}-${String(expenseDate.getMonth() + 1).padStart(2, '0')}`;
            break;
          case 'quarter':
            const quarter = Math.floor(expenseDate.getMonth() / 3) + 1;
            key = `${expenseDate.getFullYear()}-Q${quarter}`;
            break;
          case 'year':
            key = String(expenseDate.getFullYear());
            break;
          default:
            key = expenseDate.toISOString().split('T')[0];
        }
        
        groupedData[key] = (groupedData[key] || 0) + parseFloat(expense.amount);
      });
      
      // Transform to cash flow format
      const cashFlowData = Object.entries(groupedData).map(([period, totalExpenses]) => ({
        date: period + '-01',
        income: monthlyIncome,
        expenses: totalExpenses
      })).sort((a, b) => a.date.localeCompare(b.date));
      
      res.json(cashFlowData);
    } catch (error) {
      console.error("Error fetching cash flow analytics:", error);
      res.status(500).json({ message: "Failed to fetch cash flow analytics" });
    }
  });

  app.get('/api/analytics/budget-comparison', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const categoryData = await storage.getExpensesByCategory(userId);
      
      // Get user profile for budget data
      const user = await storage.getUser(userId);
      const totalMonthlyBudget = user?.monthlyBudget ? parseFloat(user.monthlyBudget) : 2000;
      
      // Calculate budget distribution based on spending patterns or defaults
      const totalSpent = categoryData.reduce((sum, cat) => sum + parseFloat(cat.total), 0);
      const budgetDefaults = {
        'Food & Dining': 0.25,
        'Transportation': 0.15,
        'Entertainment': 0.10,
        'Shopping': 0.20,
        'Utilities': 0.08,
        'Healthcare': 0.12,
        'Travel': 0.05,
        'Education': 0.03,
        'Other': 0.02
      };
      
      const budgetComparison = categoryData.map(category => {
        const budgetPercent = budgetDefaults[category.category as keyof typeof budgetDefaults] || 0.05;
        const budgetedAmount = totalMonthlyBudget * budgetPercent;
        const actualAmount = parseFloat(category.total);
        return {
          category: category.category,
          budgeted: budgetedAmount,
          actual: actualAmount,
          variance: actualAmount - budgetedAmount
        };
      });
      
      res.json(budgetComparison);
    } catch (error) {
      console.error("Error fetching budget comparison:", error);
      res.status(500).json({ message: "Failed to fetch budget comparison" });
    }
  });

  app.get('/api/analytics/spending-trends', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const { timeRange = 'month', category } = req.query;
      
      let expenses = await storage.getExpenses(userId);
      
      // Filter by category if specified
      if (category && category !== 'all') {
        expenses = expenses.filter(expense => expense.category === category);
      }
      
      // Transform expenses for trend analysis
      const trendData = expenses.map(expense => ({
        date: typeof expense.date === 'string' ? expense.date : new Date(expense.date).toISOString().split('T')[0],
        amount: parseFloat(expense.amount),
        category: expense.category,
        description: expense.description
      })).sort((a, b) => a.date.localeCompare(b.date));
      
      res.json(trendData);
    } catch (error) {
      console.error("Error fetching spending trends:", error);
      res.status(500).json({ message: "Failed to fetch spending trends" });
    }
  });

  app.get('/api/analytics/category-breakdown', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const categoryData = await storage.getExpensesByCategory(userId);
      const expenses = await storage.getExpenses(userId);
      
      // Enhanced category data with subcategories and trends
      const enhancedCategories = categoryData.map(category => {
        const categoryExpenses = expenses.filter(expense => expense.category === category.category);
        
        // Mock subcategories
        const subcategories = categoryExpenses.reduce((acc: any, expense: any) => {
          const subcategory = expense.subcategory || 'General';
          acc[subcategory] = (acc[subcategory] || 0) + parseFloat(expense.amount);
          return acc;
        }, {});
        
        // Mock trend calculation
        const trend = Math.random() > 0.5 ? 'up' : 'down';
        const trendPercent = (Math.random() - 0.5) * 40;
        
        return {
          category: category.category,
          total: parseFloat(category.total),
          expenses: categoryExpenses,
          subcategories,
          trend,
          trendPercent
        };
      });
      
      res.json(enhancedCategories);
    } catch (error) {
      console.error("Error fetching category breakdown:", error);
      res.status(500).json({ message: "Failed to fetch category breakdown" });
    }
  });

  app.get('/api/analytics/financial-health', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const user = await storage.getUser(userId);
      const expenses = await storage.getExpenses(userId);
      const goals = await storage.getGoals(userId);
      
      // Calculate financial health metrics
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      
      const currentMonthExpenses = expenses.filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
      });
      
      const monthlyExpenses = currentMonthExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
      
      // Calculate financial metrics based on real user data
      const monthlyIncome = user && user.monthlyIncomeRange ? getIncomeEstimate(user.monthlyIncomeRange) : 3000;
      const monthlyBudget = user?.monthlyBudget ? parseFloat(user.monthlyBudget) : monthlyIncome * 0.8;
      const budgetAdherence = monthlyBudget > 0 ? Math.max(0, Math.min(100, ((monthlyBudget - monthlyExpenses) / monthlyBudget) * 100)) : 85;
      
      // Calculate estimated savings and financial health
      const estimatedSavings = Math.max(0, monthlyIncome - monthlyExpenses);
      const savingsRate = monthlyIncome > 0 ? (estimatedSavings / monthlyIncome) * 100 : 0;
      
      // Financial health score based on multiple factors
      const healthFactors = {
        budgetAdherence: budgetAdherence / 100 * 25, // 25% weight
        savingsRate: Math.min(savingsRate / 20, 1) * 25, // 25% weight, cap at 20% savings rate
        spendingConsistency: expenses.length > 0 ? 20 : 10, // 20% weight
        goalProgress: goals.length > 0 ? 15 : 5, // 15% weight
        streakBonus: user?.streak ? Math.min(user.streak / 30, 1) * 15 : 5 // 15% weight
      };
      const healthScore = Object.values(healthFactors).reduce((sum, val) => sum + val, 0);
      
      const financialMetrics = {
        monthlyIncome,
        monthlyExpenses,
        estimatedSavings,
        savingsRate: Math.round(savingsRate * 100) / 100,
        monthlyBudget,
        budgetAdherence: Math.round(budgetAdherence * 100) / 100,
        healthScore: Math.round(healthScore),
        totalGoals: goals.length,
        completedGoals: goals.filter(goal => goal.isCompleted).length,
        currentStreak: user?.streak || 0
      };
      
      res.json(financialMetrics);
    } catch (error) {
      console.error("Error fetching financial health:", error);
      res.status(500).json({ message: "Failed to fetch financial health" });
    }
  });

  app.get('/api/analytics/export-data', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const { format = 'json' } = req.query;
      
      // Gather all analytics data for export
      const [
        expenses,
        categoryData,
        monthlyData,
        goals,
        user
      ] = await Promise.all([
        storage.getExpenses(userId),
        storage.getExpensesByCategory(userId),
        storage.getMonthlyExpenseStats(userId),
        storage.getGoals(userId),
        storage.getUser(userId)
      ]);
      
      const exportData = {
        user: {
          id: user?.id,
          email: user?.email,
          firstName: user?.firstName,
          lastName: user?.lastName
        },
        summary: {
          totalExpenses: expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0),
          expenseCount: expenses.length,
          categories: categoryData.length,
          goals: goals.length
        },
        expenses,
        categoryBreakdown: categoryData,
        monthlyTrends: monthlyData,
        goals,
        exportedAt: new Date().toISOString()
      };
      
      if (format === 'csv') {
        // Convert to CSV format for expenses
        const csvHeader = 'Date,Description,Category,Amount,Notes\n';
        const csvRows = expenses.map(expense => 
          `${expense.date},${expense.description},${expense.category},${expense.amount},"${expense.notes || ''}"`
        ).join('\n');
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="expenses-export.csv"');
        res.send(csvHeader + csvRows);
      } else {
        res.json(exportData);
      }
    } catch (error) {
      console.error("Error exporting data:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  // Gamification routes
  app.get('/api/badges', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const userBadges = await storage.getUserBadges(userId);
      res.json(userBadges);
    } catch (error) {
      console.error("Error fetching badges:", error);
      res.status(500).json({ message: "Failed to fetch badges" });
    }
  });

  app.get('/api/leaderboard', isAuthenticated, async (req, res) => {
    try {
      const leaderboard = await storage.getLeaderboard();
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Learning routes
  app.get('/api/learning/modules', isAuthenticated, async (req, res) => {
    try {
      const modules = await storage.getLearningModules();
      res.json(modules);
    } catch (error) {
      console.error("Error fetching learning modules:", error);
      res.status(500).json({ message: "Failed to fetch learning modules" });
    }
  });

  app.get('/api/learning/progress', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const progress = await storage.getUserProgress(userId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching user progress:", error);
      res.status(500).json({ message: "Failed to fetch progress" });
    }
  });

  // AI Chat route using agentic system
  const aiChatSchema = z.object({
    message: z.string().min(1)
  });

  app.post('/api/ai/chat', isAuthenticated, async (req, res) => {
    try {
      const { message } = aiChatSchema.parse(req.body);
      const userId = req.user!.userId;
      
      const result = await agentManager.smartRoute(message, userId);
      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        console.error("Error in AI chat:", error);
        res.status(500).json({ message: "Failed to process chat message" });
      }
    }
  });

  // Agentic AI routes
  const agentTaskSchema = z.object({
    taskType: z.enum(['budgeting', 'prediction', 'investment', 'education', 'chat']),
    data: z.any()
  });

  app.post('/api/agent/task', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const { taskType, data } = agentTaskSchema.parse(req.body);
      
      const result = await agentManager.routeTask(taskType, userId, data);
      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        console.error("Error processing agent task:", error);
        res.status(500).json({ message: "Failed to process agent task" });
      }
    }
  });

  const smartRouteSchema = z.object({
    query: z.string().min(1)
  });

  app.post('/api/agent/smart', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const { query } = smartRouteSchema.parse(req.body);
      
      const result = await agentManager.smartRoute(query, userId);
      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        console.error("Error in smart routing:", error);
        res.status(500).json({ message: "Failed to process smart route" });
      }
    }
  });

  app.get('/api/agent/insights', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      
      const insights = await agentManager.generateInsights(userId);
      res.json(insights);
    } catch (error) {
      console.error("Error generating insights:", error);
      res.status(500).json({ message: "Failed to generate insights" });
    }
  });

  // User profile routes
  const profileUpdateSchema = z.object({
    monthlyIncomeRange: z.string().optional(),
    financialGoal: z.string().optional(),
    riskAppetite: z.enum(['Low', 'Medium', 'High']).optional(),
    spendingHabit: z.string().optional()
  });

  app.put('/api/profile', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const profileData = profileUpdateSchema.parse(req.body);
      
      await storage.updateUserProfile(userId, profileData);
      const updatedUser = await storage.getUser(userId);
      
      res.json(updatedUser);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        console.error("Error updating profile:", error);
        res.status(500).json({ message: "Failed to update profile" });
      }
    }
  });

  // Quiz routes
  app.get('/api/quiz/questions', isAuthenticated, async (req, res) => {
    try {
      const questions = await storage.getQuizQuestions();
      res.json(questions);
    } catch (error) {
      console.error("Error fetching quiz questions:", error);
      res.status(500).json({ message: "Failed to fetch quiz questions" });
    }
  });

  const quizAnswerSchema = z.object({
    questionId: z.string(),
    answer: z.string()
  });

  app.post('/api/quiz/answer', isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.userId;
      const { questionId, answer } = quizAnswerSchema.parse(req.body);
      
      const result = await agentManager.routeTask('education', userId, {
        type: 'answer_quiz',
        questionId,
        answer
      });
      
      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Validation error", errors: error.errors });
      } else {
        console.error("Error processing quiz answer:", error);
        res.status(500).json({ message: "Failed to process quiz answer" });
      }
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
