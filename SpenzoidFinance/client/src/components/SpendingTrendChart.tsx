import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, ReferenceLine, Brush, Legend
} from 'recharts';
import { TrendingUp, TrendingDown, Calendar, Target, AlertCircle, BarChart3 } from 'lucide-react';
import { useState, useMemo } from 'react';

interface SpendingDataPoint {
  date: string;
  amount: number;
  category?: string;
  description?: string;
}

interface SpendingTrendChartProps {
  data: SpendingDataPoint[];
  timeRange?: 'week' | 'month' | 'quarter' | 'year';
  showComparison?: boolean;
  budgetLimit?: number;
  height?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
        <p className="font-medium text-sm mb-1">{new Date(label || '').toLocaleDateString()}</p>
        {payload.map((item: any, index: number) => (
          <div key={index} className="flex items-center justify-between space-x-4">
            <div className="flex items-center space-x-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm">{item.name || item.dataKey}</span>
            </div>
            <span className="font-medium text-sm">
              ${typeof item.value === 'number' ? item.value.toFixed(2) : item.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

export default function SpendingTrendChart({ 
  data, 
  timeRange = 'month', 
  showComparison = false, 
  budgetLimit,
  height = 400 
}: SpendingTrendChartProps) {
  const [chartType, setChartType] = useState<'line' | 'area' | 'comparison'>('line');
  const [selectedPeriod, setSelectedPeriod] = useState(timeRange);
  const [showMovingAverage, setShowMovingAverage] = useState(false);

  // Process and aggregate data based on time range
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Group data by time period
    const groupedData = data.reduce((acc: { [key: string]: { total: number; count: number; items: SpendingDataPoint[] } }, item) => {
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
        acc[key] = { total: 0, count: 0, items: [] };
      }
      acc[key].total += item.amount;
      acc[key].count += 1;
      acc[key].items.push(item);
      
      return acc;
    }, {});

    // Convert to array and calculate additional metrics
    const processedArray = Object.entries(groupedData)
      .map(([period, data]) => ({
        period,
        amount: data.total,
        average: data.total / data.count,
        transactions: data.count,
        date: period,
        formattedDate: formatPeriodLabel(period, selectedPeriod)
      }))
      .sort((a, b) => a.period.localeCompare(b.period));

    // Add moving average if requested
    if (showMovingAverage && processedArray.length >= 3) {
      return processedArray.map((item, index) => {
        if (index < 2) return { ...item, movingAverage: item.amount };
        
        const windowSize = 3;
        const start = Math.max(0, index - windowSize + 1);
        const windowData = processedArray.slice(start, index + 1);
        const movingAverage = windowData.reduce((sum, d) => sum + d.amount, 0) / windowData.length;
        
        return { ...item, movingAverage };
      });
    }

    return processedArray;
  }, [data, selectedPeriod, showMovingAverage]);

  // Calculate trend analysis
  const trendAnalysis = useMemo(() => {
    if (processedData.length < 2) return null;

    const recent = processedData.slice(-3);
    const previous = processedData.slice(-6, -3);
    
    if (previous.length === 0) return null;

    const recentAvg = recent.reduce((sum, item) => sum + item.amount, 0) / recent.length;
    const previousAvg = previous.reduce((sum, item) => sum + item.amount, 0) / previous.length;
    const changePercent = ((recentAvg - previousAvg) / previousAvg) * 100;

    return {
      trend: changePercent > 5 ? 'increasing' : changePercent < -5 ? 'decreasing' : 'stable',
      changePercent,
      recentAverage: recentAvg,
      previousAverage: previousAvg,
      direction: changePercent > 0 ? 'up' : 'down'
    };
  }, [processedData]);

  // Budget analysis
  const budgetAnalysis = useMemo(() => {
    if (!budgetLimit || processedData.length === 0) return null;

    const currentPeriodSpending = processedData[processedData.length - 1]?.amount || 0;
    const overBudget = currentPeriodSpending > budgetLimit;
    const utilizationPercent = (currentPeriodSpending / budgetLimit) * 100;

    return {
      overBudget,
      utilizationPercent,
      remaining: budgetLimit - currentPeriodSpending,
      currentSpending: currentPeriodSpending
    };
  }, [processedData, budgetLimit]);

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

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="h-4 w-4 text-red-500" />;
      case 'decreasing':
        return <TrendingDown className="h-4 w-4 text-green-500" />;
      default:
        return <BarChart3 className="h-4 w-4 text-blue-500" />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return 'text-red-600 bg-red-50 dark:bg-red-950';
      case 'decreasing':
        return 'text-green-600 bg-green-50 dark:bg-green-950';
      default:
        return 'text-blue-600 bg-blue-50 dark:bg-blue-950';
    }
  };

  const EmptyState = () => (
    <div className="w-full h-full bg-secondary rounded-lg flex items-center justify-center">
      <div className="text-center">
        <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No spending data available for the selected period</p>
      </div>
    </div>
  );

  if (!data || data.length === 0 || processedData.length === 0) {
    return (
      <Card data-testid="spending-trend-chart">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="mr-2 h-5 w-5" />
            Spending Trends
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
    <Card data-testid="spending-trend-chart" className="w-full">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-2">
            <Calendar className="h-5 w-5 text-primary" />
            <CardTitle>Spending Trends</CardTitle>
            {trendAnalysis && (
              <div className="flex items-center space-x-2">
                {getTrendIcon(trendAnalysis.trend)}
                <Badge className={getTrendColor(trendAnalysis.trend)}>
                  {trendAnalysis.changePercent > 0 ? '+' : ''}{trendAnalysis.changePercent.toFixed(1)}%
                </Badge>
              </div>
            )}
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Select value={selectedPeriod} onValueChange={(value: any) => setSelectedPeriod(value)}>
              <SelectTrigger className="w-32" data-testid="period-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Weekly</SelectItem>
                <SelectItem value="month">Monthly</SelectItem>
                <SelectItem value="quarter">Quarterly</SelectItem>
                <SelectItem value="year">Yearly</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={chartType} onValueChange={(value: any) => setChartType(value)}>
              <SelectTrigger className="w-32" data-testid="chart-type-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="line">Line Chart</SelectItem>
                <SelectItem value="area">Area Chart</SelectItem>
                <SelectItem value="comparison">Comparison</SelectItem>
              </SelectContent>
            </Select>
            
            <Button 
              variant={showMovingAverage ? "default" : "outline"} 
              size="sm"
              onClick={() => setShowMovingAverage(!showMovingAverage)}
              data-testid="moving-average-toggle"
            >
              Moving Avg
            </Button>
          </div>
        </div>

        {/* Trend Summary */}
        {trendAnalysis && (
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Recent Average</p>
                <p className="font-semibold">${trendAnalysis.recentAverage.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Previous Average</p>
                <p className="font-semibold">${trendAnalysis.previousAverage.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Trend Direction</p>
                <p className={`font-semibold ${trendAnalysis.direction === 'up' ? 'text-red-600' : 'text-green-600'}`}>
                  {trendAnalysis.direction === 'up' ? 'Increasing' : 'Decreasing'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Budget Alert */}
        {budgetAnalysis && budgetAnalysis.overBudget && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <p className="text-sm text-red-600 font-medium">
                Over budget by ${Math.abs(budgetAnalysis.remaining).toFixed(2)} 
                ({budgetAnalysis.utilizationPercent.toFixed(1)}% of budget used)
              </p>
            </div>
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'line' ? (
              <LineChart data={processedData}>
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
                  dataKey="amount" 
                  stroke="hsl(16, 100%, 60%)" 
                  strokeWidth={3}
                  dot={{ fill: 'hsl(16, 100%, 60%)', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Spending"
                />
                
                {showMovingAverage && (
                  <Line 
                    type="monotone" 
                    dataKey="movingAverage" 
                    stroke="hsl(220, 70%, 60%)" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    name="3-Period Moving Average"
                  />
                )}
                
                {budgetLimit && (
                  <ReferenceLine 
                    y={budgetLimit} 
                    stroke="hsl(340, 70%, 60%)" 
                    strokeDasharray="3 3"
                    label={{ value: "Budget Limit", position: "topLeft" }}
                  />
                )}
                
                <Brush 
                  dataKey="formattedDate" 
                  height={30} 
                  stroke="hsl(16, 100%, 60%)"
                />
              </LineChart>
            ) : chartType === 'area' ? (
              <AreaChart data={processedData}>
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
                  dataKey="amount" 
                  stackId="1"
                  stroke="hsl(16, 100%, 60%)" 
                  fill="hsl(16, 100%, 60%)"
                  fillOpacity={0.6}
                  name="Spending"
                />
                
                {budgetLimit && (
                  <ReferenceLine 
                    y={budgetLimit} 
                    stroke="hsl(340, 70%, 60%)" 
                    strokeDasharray="3 3"
                    label={{ value: "Budget Limit", position: "topLeft" }}
                  />
                )}
                
                <Brush 
                  dataKey="formattedDate" 
                  height={30} 
                  stroke="hsl(16, 100%, 60%)"
                />
              </AreaChart>
            ) : (
              <LineChart data={processedData}>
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
                  dataKey="amount" 
                  stroke="hsl(16, 100%, 60%)" 
                  strokeWidth={2}
                  name="Current Period"
                />
                <Line 
                  type="monotone" 
                  dataKey="average" 
                  stroke="hsl(220, 70%, 60%)" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  name="Average per Transaction"
                />
                
                {budgetLimit && (
                  <ReferenceLine 
                    y={budgetLimit} 
                    stroke="hsl(340, 70%, 60%)" 
                    strokeDasharray="3 3"
                    label={{ value: "Budget Limit", position: "topLeft" }}
                  />
                )}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Summary Statistics */}
        <Separator className="my-4" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div className="text-center">
            <p className="text-muted-foreground">Total Periods</p>
            <p className="font-semibold text-lg">{processedData.length}</p>
          </div>
          <div className="text-center">
            <p className="text-muted-foreground">Average Spending</p>
            <p className="font-semibold text-lg">
              ${(processedData.reduce((sum, item) => sum + item.amount, 0) / processedData.length).toFixed(2)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-muted-foreground">Highest Period</p>
            <p className="font-semibold text-lg">
              ${Math.max(...processedData.map(item => item.amount)).toFixed(2)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-muted-foreground">Lowest Period</p>
            <p className="font-semibold text-lg">
              ${Math.min(...processedData.map(item => item.amount)).toFixed(2)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}