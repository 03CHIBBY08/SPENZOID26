import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, Legend, AreaChart, Area
} from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Plus, Minus, ArrowUpDown, Calendar } from 'lucide-react';
import { useState, useMemo } from 'react';

interface CashFlowDataPoint {
  date: string;
  income: number;
  expenses: number;
  description?: string;
  category?: string;
}

interface CashFlowChartProps {
  data: CashFlowDataPoint[];
  timeRange?: 'week' | 'month' | 'quarter' | 'year';
  showCumulative?: boolean;
  showProjection?: boolean;
  height?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    const income = payload.find(p => p.dataKey === 'income')?.value || 0;
    const expenses = payload.find(p => p.dataKey === 'expenses')?.value || 0;
    const netFlow = income - expenses;
    const cumulative = payload.find(p => p.dataKey === 'cumulativeFlow')?.value;

    return (
      <div className="bg-background border border-border rounded-lg p-3 shadow-lg min-w-48">
        <p className="font-medium text-sm mb-2">{new Date(label || '').toLocaleDateString()}</p>
        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <Plus className="h-3 w-3 text-green-500" />
              <span className="text-sm text-muted-foreground">Income:</span>
            </div>
            <span className="font-medium text-sm text-green-600">${income.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <Minus className="h-3 w-3 text-red-500" />
              <span className="text-sm text-muted-foreground">Expenses:</span>
            </div>
            <span className="font-medium text-sm text-red-600">${expenses.toFixed(2)}</span>
          </div>
          <Separator className="my-1" />
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <ArrowUpDown className="h-3 w-3 text-blue-500" />
              <span className="text-sm text-muted-foreground">Net Flow:</span>
            </div>
            <span className={`font-medium text-sm ${netFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {netFlow >= 0 ? '+' : ''}${netFlow.toFixed(2)}
            </span>
          </div>
          {cumulative !== undefined && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Cumulative:</span>
              <span className={`font-medium text-sm ${cumulative >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${cumulative.toFixed(2)}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
}

export default function CashFlowChart({ 
  data, 
  timeRange = 'month',
  showCumulative = false,
  showProjection = false,
  height = 400 
}: CashFlowChartProps) {
  const [viewType, setViewType] = useState<'flow' | 'cumulative' | 'breakdown'>('flow');
  const [selectedPeriod, setSelectedPeriod] = useState(timeRange);

  // Process and aggregate data based on time range
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Group data by time period
    const groupedData = data.reduce((acc: { [key: string]: { income: number; expenses: number; count: number } }, item) => {
      const date = new Date(item.date);
      let key: string;

      switch (selectedPeriod) {
        case 'week':
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          key = weekStart.toISOString().split('T')[0];
          break;
        case 'month':
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        case 'quarter':
          const quarter = Math.floor(date.getMonth() / 3) + 1;
          key = `${date.getFullYear()}-Q${quarter}`;
          break;
        case 'year':
          key = String(date.getFullYear());
          break;
        default:
          key = item.date;
      }

      if (!acc[key]) {
        acc[key] = { income: 0, expenses: 0, count: 0 };
      }
      acc[key].income += item.income;
      acc[key].expenses += item.expenses;
      acc[key].count += 1;
      
      return acc;
    }, {});

    // Convert to array and calculate metrics
    const processedArray = Object.entries(groupedData)
      .map(([period, data]) => ({
        period,
        income: data.income,
        expenses: data.expenses,
        netFlow: data.income - data.expenses,
        date: period,
        formattedDate: formatPeriodLabel(period, selectedPeriod),
        incomeGrowth: 0, // Will be calculated below
        expenseGrowth: 0 // Will be calculated below
      }))
      .sort((a, b) => a.period.localeCompare(b.period));

    // Calculate growth rates
    processedArray.forEach((item, index) => {
      if (index > 0) {
        const prev = processedArray[index - 1];
        item.incomeGrowth = prev.income > 0 ? ((item.income - prev.income) / prev.income) * 100 : 0;
        item.expenseGrowth = prev.expenses > 0 ? ((item.expenses - prev.expenses) / prev.expenses) * 100 : 0;
      }
    });

    // Add cumulative flow if requested
    if (showCumulative || viewType === 'cumulative') {
      let cumulativeFlow = 0;
      return processedArray.map(item => {
        cumulativeFlow += item.netFlow;
        return { ...item, cumulativeFlow };
      });
    }

    return processedArray;
  }, [data, selectedPeriod, showCumulative, viewType]);

  // Calculate cash flow statistics
  const flowStats = useMemo(() => {
    if (processedData.length === 0) return null;

    const totalIncome = processedData.reduce((sum, item) => sum + item.income, 0);
    const totalExpenses = processedData.reduce((sum, item) => sum + item.expenses, 0);
    const totalNetFlow = totalIncome - totalExpenses;
    const avgNetFlow = totalNetFlow / processedData.length;
    
    const positiveFlowPeriods = processedData.filter(item => item.netFlow > 0).length;
    const negativeFlowPeriods = processedData.filter(item => item.netFlow < 0).length;
    
    // Calculate flow trend
    const recentPeriods = processedData.slice(-3);
    const previousPeriods = processedData.slice(-6, -3);
    let flowTrend = 'stable';
    
    if (recentPeriods.length >= 2 && previousPeriods.length >= 2) {
      const recentAvg = recentPeriods.reduce((sum, item) => sum + item.netFlow, 0) / recentPeriods.length;
      const previousAvg = previousPeriods.reduce((sum, item) => sum + item.netFlow, 0) / previousPeriods.length;
      const trendChange = ((recentAvg - previousAvg) / Math.abs(previousAvg)) * 100;
      
      flowTrend = trendChange > 10 ? 'improving' : trendChange < -10 ? 'declining' : 'stable';
    }

    return {
      totalIncome,
      totalExpenses,
      totalNetFlow,
      avgNetFlow,
      positiveFlowPeriods,
      negativeFlowPeriods,
      flowTrend,
      savingsRate: totalIncome > 0 ? (totalNetFlow / totalIncome) * 100 : 0
    };
  }, [processedData]);

  function formatPeriodLabel(period: string, timeRange: string): string {
    switch (timeRange) {
      case 'week':
        return new Date(period).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      case 'month':
        const [year, month] = period.split('-');
        return new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString('en-US', { 
          month: 'short', 
          year: '2-digit' 
        });
      case 'quarter':
        return period;
      case 'year':
        return period;
      default:
        return new Date(period).toLocaleDateString();
    }
  }

  const EmptyState = () => (
    <div className="w-full h-full bg-secondary rounded-lg flex items-center justify-center">
      <div className="text-center">
        <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No cash flow data available</p>
        <p className="text-sm text-muted-foreground mt-1">Add income and expense records to see cash flow analysis</p>
      </div>
    </div>
  );

  if (!data || data.length === 0 || processedData.length === 0) {
    return (
      <Card data-testid="cash-flow-chart">
        <CardHeader>
          <CardTitle className="flex items-center">
            <DollarSign className="mr-2 h-5 w-5" />
            Cash Flow Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div style={{ height }}>
            <EmptyState />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="cash-flow-chart" className="w-full">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-2">
            <DollarSign className="h-5 w-5 text-primary" />
            <CardTitle>Cash Flow Analysis</CardTitle>
            {flowStats && (
              <Badge variant={flowStats.totalNetFlow >= 0 ? "default" : "destructive"}>
                {flowStats.totalNetFlow >= 0 ? 'Positive' : 'Negative'} Flow
              </Badge>
            )}
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Select value={selectedPeriod} onValueChange={(value: any) => setSelectedPeriod(value)}>
              <SelectTrigger className="w-32" data-testid="period-select">
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Weekly</SelectItem>
                <SelectItem value="month">Monthly</SelectItem>
                <SelectItem value="quarter">Quarterly</SelectItem>
                <SelectItem value="year">Yearly</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={viewType} onValueChange={(value: any) => setViewType(value)}>
              <SelectTrigger className="w-32" data-testid="view-type-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="flow">Cash Flow</SelectItem>
                <SelectItem value="cumulative">Cumulative</SelectItem>
                <SelectItem value="breakdown">Breakdown</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Cash Flow Summary Stats */}
        {flowStats && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Income</p>
                  <p className="font-semibold text-green-600">${flowStats.totalIncome.toFixed(2)}</p>
                </div>
                <Plus className="h-4 w-4 text-green-500" />
              </div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Expenses</p>
                  <p className="font-semibold text-red-600">${flowStats.totalExpenses.toFixed(2)}</p>
                </div>
                <Minus className="h-4 w-4 text-red-500" />
              </div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Net Cash Flow</p>
                  <p className={`font-semibold ${flowStats.totalNetFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {flowStats.totalNetFlow >= 0 ? '+' : ''}${flowStats.totalNetFlow.toFixed(2)}
                  </p>
                </div>
                {flowStats.totalNetFlow >= 0 ? 
                  <TrendingUp className="h-4 w-4 text-green-500" /> : 
                  <TrendingDown className="h-4 w-4 text-red-500" />
                }
              </div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Savings Rate</p>
                  <p className="font-semibold">{flowStats.savingsRate.toFixed(1)}%</p>
                </div>
                <ArrowUpDown className="h-4 w-4 text-blue-500" />
              </div>
            </div>
          </div>
        )}

        {/* Flow Analysis Summary */}
        {flowStats && (
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Positive Flow Periods</p>
                <p className="font-semibold text-green-600">{flowStats.positiveFlowPeriods}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Negative Flow Periods</p>
                <p className="font-semibold text-red-600">{flowStats.negativeFlowPeriods}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Flow Trend</p>
                <p className={`font-semibold ${
                  flowStats.flowTrend === 'improving' ? 'text-green-600' : 
                  flowStats.flowTrend === 'declining' ? 'text-red-600' : 'text-blue-600'
                }`}>
                  {flowStats.flowTrend.charAt(0).toUpperCase() + flowStats.flowTrend.slice(1)}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            {viewType === 'flow' ? (
              <ComposedChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="formattedDate" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                
                <Bar dataKey="income" fill="hsl(120, 70%, 50%)" name="Income" />
                <Bar dataKey="expenses" fill="hsl(0, 70%, 60%)" name="Expenses" />
                
                <Line 
                  type="monotone" 
                  dataKey="netFlow" 
                  stroke="hsl(220, 70%, 60%)" 
                  strokeWidth={3}
                  dot={{ fill: 'hsl(220, 70%, 60%)', strokeWidth: 2, r: 4 }}
                  name="Net Flow"
                />
                
                <ReferenceLine y={0} stroke="#000" strokeDasharray="2 2" />
              </ComposedChart>
            ) : viewType === 'cumulative' ? (
              <AreaChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="formattedDate" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                
                <Area 
                  type="monotone" 
                  dataKey="cumulativeFlow" 
                  stackId="1"
                  stroke="hsl(220, 70%, 60%)" 
                  fill="hsl(220, 70%, 60%)"
                  fillOpacity={0.6}
                  name="Cumulative Cash Flow"
                />
                
                <ReferenceLine y={0} stroke="#000" strokeDasharray="2 2" />
              </AreaChart>
            ) : (
              <ComposedChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="formattedDate" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                
                <Line 
                  type="monotone" 
                  dataKey="incomeGrowth" 
                  stroke="hsl(120, 70%, 50%)" 
                  strokeWidth={2}
                  name="Income Growth %"
                />
                <Line 
                  type="monotone" 
                  dataKey="expenseGrowth" 
                  stroke="hsl(0, 70%, 60%)" 
                  strokeWidth={2}
                  name="Expense Growth %"
                />
                
                <ReferenceLine y={0} stroke="#000" strokeDasharray="2 2" />
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Cash Flow Insights */}
        <Separator className="my-6" />
        <div className="space-y-4">
          <h4 className="text-sm font-medium">Cash Flow Insights</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-3 border rounded-lg">
              <h5 className="font-medium mb-2">Flow Consistency</h5>
              <p className="text-muted-foreground">
                {flowStats && (
                  <>
                    {flowStats.positiveFlowPeriods > flowStats.negativeFlowPeriods ? 
                      'Your cash flow is generally positive with consistent income exceeding expenses.' :
                      'Your cash flow shows some volatility. Consider reviewing expense patterns.'
                    }
                  </>
                )}
              </p>
            </div>
            
            <div className="p-3 border rounded-lg">
              <h5 className="font-medium mb-2">Savings Performance</h5>
              <p className="text-muted-foreground">
                {flowStats && (
                  <>
                    {flowStats.savingsRate > 20 ? 
                      'Excellent savings rate! You\'re building wealth effectively.' :
                      flowStats.savingsRate > 10 ?
                      'Good savings rate. Consider increasing if possible.' :
                      'Low savings rate. Focus on increasing income or reducing expenses.'
                    }
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}