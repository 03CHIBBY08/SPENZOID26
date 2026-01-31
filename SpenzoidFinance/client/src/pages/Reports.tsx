import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import ExpenseChart from "@/components/ExpenseChart";
import SpendingTrendChart from "@/components/SpendingTrendChart";
import BudgetComparisonChart from "@/components/BudgetComparisonChart";
import CashFlowChart from "@/components/CashFlowChart";
import CategoryBreakdownChart from "@/components/CategoryBreakdownChart";
import FinancialHealthIndicator from "@/components/FinancialHealthIndicator";
import { 
  BarChart3, TrendingUp, Download, Filter, Search, Calendar, 
  Target, Heart, DollarSign, PieChart, Activity, FileText, Settings
} from 'lucide-react';
import { useState, useMemo } from "react";

export default function Reports() {
  const [activeTab, setActiveTab] = useState("overview");
  const [timeFilter, setTimeFilter] = useState("month");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [amountFilter, setAmountFilter] = useState({ min: "", max: "" });
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null
  });

  // Queries for analytics data
  const { data: categoryData = [] } = useQuery({
    queryKey: ["/api/analytics/expenses-by-category"],
  });

  const { data: monthlyData = [] } = useQuery({
    queryKey: ["/api/analytics/monthly-expenses"],
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ["/api/expenses"],
  });

  const { data: goals = [] } = useQuery({
    queryKey: ["/api/goals"],
  });

  // Process and filter data based on active filters
  const filteredData = useMemo(() => {
    let filtered = expenses;

    // Apply time filter
    const now = new Date();
    if (timeFilter !== "all") {
      filtered = filtered.filter((expense: any) => {
        const expenseDate = new Date(expense.date);
        switch (timeFilter) {
          case "week":
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return expenseDate >= weekAgo;
          case "month":
            return expenseDate.getMonth() === now.getMonth() && 
                   expenseDate.getFullYear() === now.getFullYear();
          case "quarter":
            const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
            return expenseDate >= quarterStart;
          case "year":
            return expenseDate.getFullYear() === now.getFullYear();
          default:
            return true;
        }
      });
    }

    // Apply category filter
    if (categoryFilter !== "all") {
      filtered = filtered.filter((expense: any) => expense.category === categoryFilter);
    }

    // Apply amount filter
    if (amountFilter.min) {
      filtered = filtered.filter((expense: any) => parseFloat(expense.amount) >= parseFloat(amountFilter.min));
    }
    if (amountFilter.max) {
      filtered = filtered.filter((expense: any) => parseFloat(expense.amount) <= parseFloat(amountFilter.max));
    }

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter((expense: any) => 
        expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (expense.notes && expense.notes.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply date range filter
    if (dateRange.start && dateRange.end) {
      filtered = filtered.filter((expense: any) => {
        const expenseDate = new Date(expense.date);
        return expenseDate >= dateRange.start! && expenseDate <= dateRange.end!;
      });
    }

    return filtered;
  }, [expenses, timeFilter, categoryFilter, amountFilter, searchTerm, dateRange]);

  // Calculate enhanced summary statistics
  const summaryStats = useMemo(() => {
    const totalExpenses = filteredData.reduce((sum: number, expense: any) => sum + parseFloat(expense.amount), 0);
    const avgExpense = filteredData.length > 0 ? totalExpenses / filteredData.length : 0;
    const highestExpense = filteredData.length > 0 ? Math.max(...filteredData.map((e: any) => parseFloat(e.amount))) : 0;
    const lowestExpense = filteredData.length > 0 ? Math.min(...filteredData.map((e: any) => parseFloat(e.amount))) : 0;
    
    // Calculate trends
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const currentMonthExpenses = filteredData.filter((expense: any) => {
      const expenseDate = new Date(expense.date);
      return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
    });
    const currentMonthTotal = currentMonthExpenses.reduce((sum: number, expense: any) => sum + parseFloat(expense.amount), 0);
    
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const lastMonthExpenses = filteredData.filter((expense: any) => {
      const expenseDate = new Date(expense.date);
      return expenseDate.getMonth() === lastMonth && expenseDate.getFullYear() === lastMonthYear;
    });
    const lastMonthTotal = lastMonthExpenses.reduce((sum: number, expense: any) => sum + parseFloat(expense.amount), 0);
    
    const monthlyTrend = lastMonthTotal > 0 ? ((currentMonthTotal - lastMonthTotal) / lastMonthTotal) * 100 : 0;

    return {
      totalExpenses,
      avgExpense,
      highestExpense,
      lowestExpense,
      currentMonthTotal,
      lastMonthTotal,
      monthlyTrend,
      transactionCount: filteredData.length,
      topCategory: categoryData.length > 0 ? categoryData[0] : null
    };
  }, [filteredData, categoryData]);

  // Transform expenses for spending trend chart
  const spendingTrendData = useMemo(() => {
    return filteredData.map((expense: any) => ({
      date: expense.date,
      amount: parseFloat(expense.amount),
      category: expense.category,
      description: expense.description
    }));
  }, [filteredData]);

  // Create mock budget data for demonstration
  const budgetData = useMemo(() => {
    const categories = ['Food & Dining', 'Transportation', 'Entertainment', 'Shopping', 'Utilities'];
    return categories.map(category => {
      const categoryExpenses = filteredData.filter((expense: any) => expense.category === category);
      const actual = categoryExpenses.reduce((sum: number, expense: any) => sum + parseFloat(expense.amount), 0);
      const budgeted = category === 'Food & Dining' ? 600 : 
                     category === 'Transportation' ? 400 :
                     category === 'Entertainment' ? 300 :
                     category === 'Shopping' ? 500 : 200;
      
      return {
        category,
        budgeted,
        actual
      };
    });
  }, [filteredData]);

  // Create mock cash flow data
  const cashFlowData = useMemo(() => {
    const monthlyIncome = 5000; // Mock income
    const monthlyExpensesByMonth = monthlyData.map(item => ({
      date: item.month + '-01',
      income: monthlyIncome,
      expenses: parseFloat(item.total)
    }));
    return monthlyExpensesByMonth;
  }, [monthlyData]);

  // Enhanced category data with subcategories and trends
  const enhancedCategoryData = useMemo(() => {
    return categoryData.map(category => {
      const categoryExpenses = filteredData.filter((expense: any) => expense.category === category.category);
      return {
        category: category.category,
        total: parseFloat(category.total),
        expenses: categoryExpenses,
        subcategories: categoryExpenses.reduce((acc: any, expense: any) => {
          const subcategory = expense.subcategory || 'General';
          acc[subcategory] = (acc[subcategory] || 0) + parseFloat(expense.amount);
          return acc;
        }, {}),
        trend: Math.random() > 0.5 ? 'up' : 'down', // Mock trend
        trendPercent: (Math.random() - 0.5) * 40 // Mock trend percentage
      };
    });
  }, [categoryData, filteredData]);

  // Mock financial metrics for health indicator
  const financialMetrics = {
    monthlyIncome: 5000,
    monthlyExpenses: summaryStats.currentMonthTotal,
    savings: 2500,
    debt: 15000,
    emergencyFund: 8000,
    investmentValue: 12000,
    creditScore: 750,
    budgetAdherence: 85
  };

  const uniqueCategories = [...new Set(expenses.map((expense: any) => expense.category))];

  const exportData = async (format: 'json' | 'csv' = 'csv') => {
    try {
      const response = await fetch(`/api/analytics/export-data?format=${format}`, {
        method: 'GET',
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error('Failed to export data');
      }

      if (format === 'csv') {
        // Handle CSV download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `financial-report-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        // Handle JSON download
        const data = await response.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `financial-report-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }

      console.log(`Exported report as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Error exporting data:', error);
      // Could add toast notification here
    }
  };

  const clearFilters = () => {
    setTimeFilter("month");
    setCategoryFilter("all");
    setAmountFilter({ min: "", max: "" });
    setSearchTerm("");
    setDateRange({ start: null, end: null });
    setSelectedCategory(null);
  };

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 space-y-4 sm:space-y-0">
          <div>
            <h1 className="text-3xl font-bold" data-testid="reports-title">Financial Analytics</h1>
            <p className="text-muted-foreground mt-1">Comprehensive insights into your financial data</p>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportData} data-testid="export-button">
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
            <Button variant="outline" onClick={clearFilters} data-testid="clear-filters-button">
              <Filter className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
          </div>
        </div>

        {/* Advanced Filters */}
        <Card className="mb-8" data-testid="filters-card">
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <Filter className="h-5 w-5 mr-2" />
              Advanced Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Time Period</label>
                <Select value={timeFilter} onValueChange={setTimeFilter}>
                  <SelectTrigger data-testid="time-filter-select">
                    <Calendar className="h-4 w-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="week">This Week</SelectItem>
                    <SelectItem value="month">This Month</SelectItem>
                    <SelectItem value="quarter">This Quarter</SelectItem>
                    <SelectItem value="year">This Year</SelectItem>
                    <SelectItem value="all">All Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger data-testid="category-filter-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {uniqueCategories.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Min Amount</label>
                <Input
                  type="number"
                  placeholder="$0"
                  value={amountFilter.min}
                  onChange={(e) => setAmountFilter(prev => ({ ...prev, min: e.target.value }))}
                  data-testid="min-amount-filter"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Max Amount</label>
                <Input
                  type="number"
                  placeholder="$1000"
                  value={amountFilter.max}
                  onChange={(e) => setAmountFilter(prev => ({ ...prev, max: e.target.value }))}
                  data-testid="max-amount-filter"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Search</label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search expenses..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                    data-testid="search-filter"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Results</label>
                <Badge variant="secondary" className="w-full justify-center py-2">
                  {filteredData.length} transactions
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Enhanced Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card data-testid="summary-card-total">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                <DollarSign className="h-4 w-4 mr-1" />
                Total Expenses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${summaryStats.totalExpenses.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {summaryStats.transactionCount} transactions
              </p>
            </CardContent>
          </Card>

          <Card data-testid="summary-card-current-month">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                <Calendar className="h-4 w-4 mr-1" />
                This Month
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${summaryStats.currentMonthTotal.toFixed(2)}</div>
              <div className="flex items-center mt-1">
                {summaryStats.monthlyTrend > 0 ? (
                  <TrendingUp className="h-3 w-3 text-red-500 mr-1" />
                ) : (
                  <TrendingUp className="h-3 w-3 text-green-500 mr-1 rotate-180" />
                )}
                <p className={`text-xs ${summaryStats.monthlyTrend > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {Math.abs(summaryStats.monthlyTrend).toFixed(1)}% vs last month
                </p>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="summary-card-average">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                <BarChart3 className="h-4 w-4 mr-1" />
                Average Expense
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${summaryStats.avgExpense.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Range: ${summaryStats.lowestExpense.toFixed(2)} - ${summaryStats.highestExpense.toFixed(2)}
              </p>
            </CardContent>
          </Card>

          <Card data-testid="summary-card-top-category">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                <PieChart className="h-4 w-4 mr-1" />
                Top Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">
                {summaryStats.topCategory?.category || 'N/A'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                ${summaryStats.topCategory ? parseFloat(summaryStats.topCategory.total).toFixed(2) : '0.00'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Analytics Interface */}
        <Tabs value={activeTab} onValueChange={setActiveTab} data-testid="analytics-tabs">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview" className="flex items-center">
              <BarChart3 className="h-4 w-4 mr-1" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="trends" className="flex items-center">
              <TrendingUp className="h-4 w-4 mr-1" />
              Trends
            </TabsTrigger>
            <TabsTrigger value="budget" className="flex items-center">
              <Target className="h-4 w-4 mr-1" />
              Budget
            </TabsTrigger>
            <TabsTrigger value="cashflow" className="flex items-center">
              <Activity className="h-4 w-4 mr-1" />
              Cash Flow
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex items-center">
              <PieChart className="h-4 w-4 mr-1" />
              Categories
            </TabsTrigger>
            <TabsTrigger value="health" className="flex items-center">
              <Heart className="h-4 w-4 mr-1" />
              Health
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-6">
            <ExpenseChart 
              categoryData={categoryData} 
              monthlyData={monthlyData}
              showAdvanced={true}
              height={400}
            />
            
            {/* Quick Insights */}
            <Card data-testid="quick-insights-card">
              <CardHeader>
                <CardTitle>Quick Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Spending Pattern</h4>
                    <p className="text-sm text-muted-foreground">
                      {summaryStats.monthlyTrend > 0 ? 
                        `Your spending increased by ${summaryStats.monthlyTrend.toFixed(1)}% this month.` :
                        `Your spending decreased by ${Math.abs(summaryStats.monthlyTrend).toFixed(1)}% this month.`
                      }
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Top Spending Day</h4>
                    <p className="text-sm text-muted-foreground">
                      Most of your expenses occur on weekdays, particularly Tuesday and Wednesday.
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Budget Status</h4>
                    <p className="text-sm text-muted-foreground">
                      You're {summaryStats.currentMonthTotal < 2500 ? 'under' : 'over'} budget for this month.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trends" className="mt-6 space-y-6">
            <SpendingTrendChart 
              data={spendingTrendData}
              timeRange={timeFilter === 'all' ? 'month' : timeFilter as any}
              showComparison={true}
              budgetLimit={2500}
              height={500}
            />
          </TabsContent>

          <TabsContent value="budget" className="mt-6 space-y-6">
            <BudgetComparisonChart 
              budgetData={budgetData}
              timeRange={timeFilter === 'all' ? 'month' : timeFilter as any}
              showVariance={true}
              showPercentages={true}
              height={500}
            />
          </TabsContent>

          <TabsContent value="cashflow" className="mt-6 space-y-6">
            <CashFlowChart 
              data={cashFlowData}
              timeRange={timeFilter === 'all' ? 'month' : timeFilter as any}
              showCumulative={true}
              showProjection={false}
              height={500}
            />
          </TabsContent>

          <TabsContent value="categories" className="mt-6 space-y-6">
            <CategoryBreakdownChart 
              categoryData={enhancedCategoryData}
              selectedCategory={selectedCategory}
              onCategorySelect={setSelectedCategory}
              showSubcategories={true}
              height={500}
            />
          </TabsContent>

          <TabsContent value="health" className="mt-6 space-y-6">
            <FinancialHealthIndicator 
              metrics={financialMetrics}
              goals={{
                emergencyFundTarget: 3,
                savingsRateTarget: 20,
                debtToIncomeTarget: 30
              }}
              height={400}
            />
          </TabsContent>
        </Tabs>

        {/* Detailed Expense List */}
        <Card className="mt-8" data-testid="expense-details-card">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Filtered Expense Details
              </CardTitle>
              <Badge variant="secondary">
                {filteredData.length} of {expenses.length} transactions
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {filteredData.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No expenses match your current filters.</p>
                <Button variant="outline" onClick={clearFilters} className="mt-4">
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredData.slice(0, 20).map((expense: any) => (
                  <div 
                    key={expense.id} 
                    className="flex justify-between items-center py-3 px-4 border rounded-lg hover:bg-muted/50"
                    data-testid={`expense-detail-${expense.id}`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <div>
                          <p className="font-medium">{expense.description}</p>
                          <div className="flex items-center space-x-3 text-sm text-muted-foreground mt-1">
                            <span>{expense.category}</span>
                            <span>•</span>
                            <span>{new Date(expense.date).toLocaleDateString()}</span>
                            {expense.notes && (
                              <>
                                <span>•</span>
                                <span className="italic">{expense.notes}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-lg">${parseFloat(expense.amount).toFixed(2)}</p>
                    </div>
                  </div>
                ))}
                {filteredData.length > 20 && (
                  <div className="text-center py-4 border-t">
                    <p className="text-sm text-muted-foreground">
                      Showing 20 of {filteredData.length} filtered transactions
                    </p>
                    <Button variant="outline" className="mt-2">
                      Load More
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
