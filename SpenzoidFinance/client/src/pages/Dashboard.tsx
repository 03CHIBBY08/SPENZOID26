import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Wallet, PiggyBank, CreditCard, TrendingUp, ShoppingCart, Car, Film,
  Brain, Target, Sparkles, TrendingDown, AlertTriangle, CheckCircle,
  Lightbulb, BarChart3 
} from "lucide-react";
import ExpenseChart from "@/components/ExpenseChart";
import type { Expense } from "@shared/schema";
import type {
  CategoryData, 
  MonthlyData, 
  PredictionAgentResponse,
  BudgetingAgentResponse,
  InvestmentAgentResponse,
  ComprehensiveInsights
} from "@/types";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  // Existing data queries with proper typing
  const { data: expenses = [], isLoading: expensesLoading } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
    enabled: isAuthenticated,
  });

  const { data: categoryData = [], isLoading: categoryLoading } = useQuery<CategoryData[]>({
    queryKey: ["/api/analytics/expenses-by-category"],
    enabled: isAuthenticated,
  });

  const { data: monthlyData = [], isLoading: monthlyLoading } = useQuery<MonthlyData[]>({
    queryKey: ["/api/analytics/monthly-expenses"],
    enabled: isAuthenticated,
  });

  // ML Predictions queries
  const { data: spendingPrediction, isLoading: predictionLoading } = useQuery<PredictionAgentResponse>({
    queryKey: ["/api/agent/prediction-spending"],
    queryFn: () => apiRequest('POST', '/api/agent/task', {
      taskType: 'prediction',
      data: { action: 'predict_monthly_spend' }
    }).then(res => res.json()),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: spendingTrend, isLoading: trendLoading } = useQuery<PredictionAgentResponse>({
    queryKey: ["/api/agent/prediction-trend"],
    queryFn: () => apiRequest('POST', '/api/agent/task', {
      taskType: 'prediction',
      data: { action: 'spending_trend' }
    }).then(res => res.json()),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Budget insights
  const { data: budgetNudge, isLoading: budgetLoading } = useQuery<BudgetingAgentResponse>({
    queryKey: ["/api/agent/budget-nudge"],
    queryFn: () => apiRequest('POST', '/api/agent/task', {
      taskType: 'budgeting',
      data: { action: 'budget_nudge' }
    }).then(res => res.json()),
    enabled: isAuthenticated,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Investment advice
  const { data: investmentAdvice, isLoading: investmentLoading } = useQuery<InvestmentAgentResponse>({
    queryKey: ["/api/agent/investment-advice"],
    queryFn: () => apiRequest('POST', '/api/agent/task', {
      taskType: 'investment',
      data: { action: 'investment_advice' }
    }).then(res => res.json()),
    enabled: isAuthenticated,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Comprehensive insights
  const { data: comprehensiveInsights, isLoading: insightsLoading } = useQuery<ComprehensiveInsights>({
    queryKey: ["/api/agent/insights"],
    queryFn: () => apiRequest('GET', '/api/agent/insights').then(res => res.json()),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  if (isLoading || expensesLoading) {
    return (
      <div className="p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center flex items-center justify-center space-x-2">
            <Brain className="animate-pulse" />
            <span>Loading AI-powered dashboard...</span>
          </div>
        </div>
      </div>
    );
  }

  // Calculate stats with proper typing
  const totalBalance = 5247.32; // This would come from bank integration
  const monthlyBudget = 2500.00;
  const monthlySpent = expenses
    .filter((expense: Expense) => {
      const expenseDate = new Date(expense.date);
      const now = new Date();
      return expenseDate.getMonth() === now.getMonth() && expenseDate.getFullYear() === now.getFullYear();
    })
    .reduce((sum: number, expense: Expense) => sum + parseFloat(expense.amount), 0);
  
  const savingsProgress = Math.round(((monthlyBudget - monthlySpent) / monthlyBudget) * 100);

  // Recent expenses (last 5)
  const recentExpenses = expenses.slice(0, 5);

  // Budget categories with progress
  const budgetCategories = [
    { name: "Food & Dining", spent: 487, budget: 600, color: "bg-primary" },
    { name: "Transportation", spent: 234, budget: 400, color: "bg-accent" },
    { name: "Entertainment", spent: 145, budget: 200, color: "bg-secondary-foreground" },
  ];

  // Helper function for trend indicators
  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="text-red-500" size={16} />;
      case 'decreasing':
        return <TrendingDown className="text-green-500" size={16} />;
      default:
        return <BarChart3 className="text-blue-500" size={16} />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return 'text-red-600 bg-red-50';
      case 'decreasing':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-blue-600 bg-blue-50';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'food & dining':
      case 'food':
        return ShoppingCart;
      case 'transportation':
        return Car;
      case 'entertainment':
        return Film;
      default:
        return ShoppingCart;
    }
  };

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold" data-testid="dashboard-title">
            AI-Powered Dashboard
          </h1>
          <div className="flex items-center space-x-2">
            <Brain className="text-primary" />
            <Badge variant="secondary" className="animate-pulse">
              <Sparkles className="mr-1" size={12} />
              Insights Active
            </Badge>
          </div>
        </div>

        {/* AI Insights Banner */}
        {comprehensiveInsights?.success && (
          <Alert className="mb-8 border-primary/20 bg-primary/5" data-testid="ai-insights-banner">
            <Lightbulb className="h-4 w-4" />
            <AlertDescription className="ml-2">
              <strong>AI Insight:</strong> {comprehensiveInsights.summary.split('\n')[0]}
            </AlertDescription>
          </Alert>
        )}
        
        {/* Dashboard Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card data-testid="stat-card-balance">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Balance</p>
                  <p className="text-2xl font-bold text-foreground">${totalBalance.toFixed(2)}</p>
                </div>
                <Wallet className="text-primary text-xl" />
              </div>
            </CardContent>
          </Card>
          
          <Card data-testid="stat-card-budget">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Monthly Budget</p>
                  <p className="text-2xl font-bold text-foreground">${monthlyBudget.toFixed(2)}</p>
                </div>
                <PiggyBank className="text-primary text-xl" />
              </div>
            </CardContent>
          </Card>
          
          <Card data-testid="stat-card-spent">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-2xl font-bold text-foreground">${monthlySpent.toFixed(2)}</p>
                </div>
                <CreditCard className="text-primary text-xl" />
              </div>
            </CardContent>
          </Card>
          
          <Card data-testid="stat-card-savings">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Savings Goal</p>
                  <p className="text-2xl font-bold text-primary">{savingsProgress}%</p>
                </div>
                <TrendingUp className="text-primary text-xl" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ML Predictions Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Spending Prediction */}
          <Card data-testid="ml-prediction-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <Target className="mr-2" size={16} />
                Next Month Prediction
              </CardTitle>
              {predictionLoading ? (
                <div className="animate-pulse bg-gray-200 h-4 w-16 rounded"></div>
              ) : (
                spendingPrediction?.result?.trend && getTrendIcon(spendingPrediction.result.trend)
              )}
            </CardHeader>
            <CardContent>
              {predictionLoading ? (
                <div className="space-y-2">
                  <div className="animate-pulse bg-gray-200 h-6 w-24 rounded"></div>
                  <div className="animate-pulse bg-gray-200 h-4 w-32 rounded"></div>
                </div>
              ) : spendingPrediction?.success && spendingPrediction.result?.predictedAmount ? (
                <>
                  <div className="text-2xl font-bold">
                    ${spendingPrediction.result.predictedAmount.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Confidence: {spendingPrediction.result.confidence}
                  </p>
                  {spendingPrediction.result.trend && (
                    <Badge className={`mt-2 ${getTrendColor(spendingPrediction.result.trend)}`}>
                      {spendingPrediction.result.trend} trend
                    </Badge>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No prediction available</p>
              )}
            </CardContent>
          </Card>

          {/* Spending Trend */}
          <Card data-testid="spending-trend-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium flex items-center">
                <BarChart3 className="mr-2" size={16} />
                Spending Trend
              </CardTitle>
              {trendLoading ? (
                <div className="animate-pulse bg-gray-200 h-4 w-16 rounded"></div>
              ) : (
                spendingTrend?.result?.trend && getTrendIcon(spendingTrend.result.trend)
              )}
            </CardHeader>
            <CardContent>
              {trendLoading ? (
                <div className="space-y-2">
                  <div className="animate-pulse bg-gray-200 h-6 w-24 rounded"></div>
                  <div className="animate-pulse bg-gray-200 h-4 w-32 rounded"></div>
                </div>
              ) : spendingTrend?.success && spendingTrend.result ? (
                <>
                  <div className="text-2xl font-bold flex items-center">
                    {spendingTrend.result.trend}
                    {spendingTrend.result.changePercent && (
                      <span className="text-sm ml-2 text-muted-foreground">
                        {spendingTrend.result.changePercent > 0 ? '+' : ''}
                        {spendingTrend.result.changePercent.toFixed(1)}%
                      </span>
                    )}
                  </div>
                  {spendingTrend.result.recentAverage && (
                    <p className="text-xs text-muted-foreground">
                      Recent average: ${spendingTrend.result.recentAverage.toFixed(2)}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">No trend data available</p>
              )}
            </CardContent>
          </Card>

          {/* Budget Insight */}
          <Card data-testid="budget-insight-card">
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center">
                <AlertTriangle className="mr-2" size={16} />
                Budget Insight
              </CardTitle>
            </CardHeader>
            <CardContent>
              {budgetLoading ? (
                <div className="animate-pulse bg-gray-200 h-16 w-full rounded"></div>
              ) : budgetNudge?.success ? (
                <p className="text-sm">{budgetNudge.result}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Complete your profile for budget insights</p>
              )}
            </CardContent>
          </Card>
        </div>
        
        {/* Charts and Recent Expenses */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Expense Charts */}
          <div className="lg:col-span-2 space-y-6">
            <ExpenseChart 
              categoryData={categoryData} 
              monthlyData={monthlyData}
            />
          </div>
          
          {/* Recent Expenses & Budget Progress */}
          <div className="space-y-6">
            {/* Recent Expenses */}
            <Card data-testid="recent-expenses-card">
              <CardHeader>
                <CardTitle>Recent Expenses</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentExpenses.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No expenses yet. Add your first expense to get started!
                    </p>
                  ) : (
                    recentExpenses.map((expense: Expense) => {
                      const Icon = getCategoryIcon(expense.category);
                      return (
                        <div key={expense.id} className="flex items-center justify-between" data-testid={`expense-item-${expense.id}`}>
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                              <Icon className="text-xs text-white" size={16} />
                            </div>
                            <div>
                              <p className="font-medium">{expense.description}</p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(expense.date).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <span className="font-semibold">-${parseFloat(expense.amount).toFixed(2)}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
            
            {/* Budget Progress */}
            <Card data-testid="budget-progress-card">
              <CardHeader>
                <CardTitle>Monthly Budget Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {budgetCategories.map((category) => {
                    const progress = (category.spent / category.budget) * 100;
                    return (
                      <div key={category.name} data-testid={`budget-category-${category.name.toLowerCase().replace(/\s+/g, '-')}`}>
                        <div className="flex justify-between mb-2">
                          <span className="text-sm text-muted-foreground">{category.name}</span>
                          <span className="text-sm font-medium">${category.spent} / ${category.budget}</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Investment Advice */}
            <Card data-testid="investment-advice-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="mr-2" size={18} />
                  AI Investment Advice
                </CardTitle>
              </CardHeader>
              <CardContent>
                {investmentLoading ? (
                  <div className="space-y-2">
                    <div className="animate-pulse bg-gray-200 h-4 w-full rounded"></div>
                    <div className="animate-pulse bg-gray-200 h-4 w-3/4 rounded"></div>
                    <div className="animate-pulse bg-gray-200 h-4 w-1/2 rounded"></div>
                  </div>
                ) : investmentAdvice?.success && investmentAdvice.result ? (
                  <div className="space-y-4">
                    <p className="text-sm">{investmentAdvice.result.message}</p>
                    {investmentAdvice.result.goalAdvice && (
                      <>
                        <Separator />
                        <p className="text-sm font-medium text-primary">
                          {investmentAdvice.result.goalAdvice}
                        </p>
                      </>
                    )}
                    {investmentAdvice.result.suggestions && investmentAdvice.result.suggestions.length > 0 && (
                      <>
                        <Separator />
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium">Portfolio Suggestions:</h4>
                          {investmentAdvice.result.suggestions.map((suggestion, index) => (
                            <div key={index} className="flex justify-between items-center p-2 bg-muted rounded-md">
                              <div>
                                <span className="text-sm font-medium">{suggestion.type}</span>
                                <p className="text-xs text-muted-foreground">{suggestion.reason}</p>
                              </div>
                              <Badge variant="outline">{suggestion.allocation}</Badge>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                    {investmentAdvice.result.disclaimer && (
                      <>
                        <Separator />
                        <p className="text-xs text-muted-foreground italic">
                          {investmentAdvice.result.disclaimer}
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Complete your profile for personalized investment advice</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}