import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, ComposedChart, Line, Cell
} from 'recharts';
import { Target, AlertTriangle, CheckCircle, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { useState, useMemo } from 'react';

interface BudgetCategory {
  category: string;
  budgeted: number;
  actual: number;
  description?: string;
}

interface BudgetComparisonChartProps {
  budgetData: BudgetCategory[];
  timeRange?: 'month' | 'quarter' | 'year';
  showVariance?: boolean;
  showPercentages?: boolean;
  height?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    const budgeted = payload.find(p => p.dataKey === 'budgeted')?.value || 0;
    const actual = payload.find(p => p.dataKey === 'actual')?.value || 0;
    const variance = actual - budgeted;
    const variancePercent = budgeted > 0 ? ((variance / budgeted) * 100) : 0;

    return (
      <div className="bg-background border border-border rounded-lg p-3 shadow-lg min-w-48">
        <p className="font-medium text-sm mb-2">{label}</p>
        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Budgeted:</span>
            <span className="font-medium text-sm">${budgeted.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Actual:</span>
            <span className="font-medium text-sm">${actual.toFixed(2)}</span>
          </div>
          <Separator className="my-1" />
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Variance:</span>
            <span className={`font-medium text-sm ${variance > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {variance > 0 ? '+' : ''}${variance.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">% of Budget:</span>
            <span className={`font-medium text-sm ${variancePercent > 10 ? 'text-red-600' : variancePercent < -10 ? 'text-green-600' : 'text-yellow-600'}`}>
              {variancePercent > 0 ? '+' : ''}{variancePercent.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

export default function BudgetComparisonChart({ 
  budgetData, 
  timeRange = 'month',
  showVariance = true,
  showPercentages = false,
  height = 400 
}: BudgetComparisonChartProps) {
  const [viewType, setViewType] = useState<'comparison' | 'variance' | 'utilization'>('comparison');
  const [sortBy, setSortBy] = useState<'category' | 'variance' | 'utilization'>('variance');

  // Process and enhance budget data
  const processedData = useMemo(() => {
    if (!budgetData || budgetData.length === 0) return [];

    const enhanced = budgetData.map(item => {
      const variance = item.actual - item.budgeted;
      const variancePercent = item.budgeted > 0 ? ((variance / item.budgeted) * 100) : 0;
      const utilization = item.budgeted > 0 ? ((item.actual / item.budgeted) * 100) : 0;
      
      return {
        ...item,
        variance,
        variancePercent,
        utilization,
        overBudget: variance > 0,
        underBudget: variance < 0,
        withinRange: Math.abs(variancePercent) <= 10, // Within 10% considered good
        fillColor: variance > item.budgeted * 0.1 ? '#ef4444' : 
                   variance < -item.budgeted * 0.1 ? '#22c55e' : '#f59e0b'
      };
    });

    // Sort based on selected criteria
    return enhanced.sort((a, b) => {
      switch (sortBy) {
        case 'variance':
          return Math.abs(b.variance) - Math.abs(a.variance);
        case 'utilization':
          return b.utilization - a.utilization;
        case 'category':
        default:
          return a.category.localeCompare(b.category);
      }
    });
  }, [budgetData, sortBy]);

  // Calculate overall budget statistics
  const budgetStats = useMemo(() => {
    if (processedData.length === 0) return null;

    const totalBudgeted = processedData.reduce((sum, item) => sum + item.budgeted, 0);
    const totalActual = processedData.reduce((sum, item) => sum + item.actual, 0);
    const totalVariance = totalActual - totalBudgeted;
    const overallUtilization = totalBudgeted > 0 ? (totalActual / totalBudgeted) * 100 : 0;
    
    const categoriesOverBudget = processedData.filter(item => item.overBudget).length;
    const categoriesUnderBudget = processedData.filter(item => item.underBudget).length;
    const categoriesOnTrack = processedData.filter(item => item.withinRange).length;

    return {
      totalBudgeted,
      totalActual,
      totalVariance,
      overallUtilization,
      categoriesOverBudget,
      categoriesUnderBudget,
      categoriesOnTrack,
      totalCategories: processedData.length
    };
  }, [processedData]);

  const EmptyState = () => (
    <div className="w-full h-full bg-secondary rounded-lg flex items-center justify-center">
      <div className="text-center">
        <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No budget data available</p>
        <p className="text-sm text-muted-foreground mt-1">Set up your budget to see comparisons</p>
      </div>
    </div>
  );

  if (!budgetData || budgetData.length === 0 || processedData.length === 0) {
    return (
      <Card data-testid="budget-comparison-chart">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Target className="mr-2 h-5 w-5" />
            Budget vs Actual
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
    <Card data-testid="budget-comparison-chart" className="w-full">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-2">
            <Target className="h-5 w-5 text-primary" />
            <CardTitle>Budget vs Actual - {timeRange.charAt(0).toUpperCase() + timeRange.slice(1)}</CardTitle>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Select value={viewType} onValueChange={(value: any) => setViewType(value)}>
              <SelectTrigger className="w-32" data-testid="view-type-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="comparison">Comparison</SelectItem>
                <SelectItem value="variance">Variance</SelectItem>
                <SelectItem value="utilization">Utilization</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-32" data-testid="sort-by-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="category">Category</SelectItem>
                <SelectItem value="variance">Variance</SelectItem>
                <SelectItem value="utilization">Utilization</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Budget Overview Stats */}
        {budgetStats && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Budget</p>
                  <p className="font-semibold">${budgetStats.totalBudgeted.toFixed(2)}</p>
                </div>
                <DollarSign className="h-4 w-4 text-blue-500" />
              </div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Spent</p>
                  <p className="font-semibold">${budgetStats.totalActual.toFixed(2)}</p>
                </div>
                <DollarSign className="h-4 w-4 text-primary" />
              </div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Overall Variance</p>
                  <p className={`font-semibold ${budgetStats.totalVariance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {budgetStats.totalVariance > 0 ? '+' : ''}${budgetStats.totalVariance.toFixed(2)}
                  </p>
                </div>
                {budgetStats.totalVariance > 0 ? 
                  <TrendingUp className="h-4 w-4 text-red-500" /> : 
                  <TrendingDown className="h-4 w-4 text-green-500" />
                }
              </div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Budget Usage</p>
                  <p className="font-semibold">{budgetStats.overallUtilization.toFixed(1)}%</p>
                </div>
                <div className="w-8 h-8 rounded-full flex items-center justify-center bg-primary/10">
                  {budgetStats.overallUtilization <= 90 ? 
                    <CheckCircle className="h-4 w-4 text-green-500" /> :
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  }
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Category Status Summary */}
        {budgetStats && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge variant="destructive" className="flex items-center space-x-1">
              <AlertTriangle className="h-3 w-3" />
              <span>{budgetStats.categoriesOverBudget} Over Budget</span>
            </Badge>
            <Badge variant="default" className="flex items-center space-x-1 bg-green-100 text-green-800 hover:bg-green-200">
              <CheckCircle className="h-3 w-3" />
              <span>{budgetStats.categoriesUnderBudget} Under Budget</span>
            </Badge>
            <Badge variant="secondary" className="flex items-center space-x-1">
              <Target className="h-3 w-3" />
              <span>{budgetStats.categoriesOnTrack} On Track</span>
            </Badge>
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            {viewType === 'comparison' ? (
              <ComposedChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="category" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                
                <Bar dataKey="budgeted" fill="hsl(220, 70%, 60%)" name="Budgeted" opacity={0.7} />
                <Bar dataKey="actual" fill="hsl(16, 100%, 60%)" name="Actual" />
                
                {/* Add variance line */}
                <Line 
                  type="monotone" 
                  dataKey="variance" 
                  stroke="hsl(340, 70%, 60%)" 
                  strokeWidth={2}
                  dot={{ fill: 'hsl(340, 70%, 60%)', strokeWidth: 2, r: 4 }}
                  name="Variance"
                />
              </ComposedChart>
            ) : viewType === 'variance' ? (
              <BarChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="category" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={0} stroke="#000" strokeDasharray="2 2" />
                
                <Bar dataKey="variance" name="Variance">
                  {processedData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fillColor} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <BarChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="category" 
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={100} stroke="hsl(340, 70%, 60%)" strokeDasharray="3 3" label="100% Budget" />
                
                <Bar dataKey="utilization" name="Budget Utilization %">
                  {processedData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fillColor} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Detailed Category Breakdown */}
        <Separator className="my-6" />
        <div className="space-y-4">
          <h4 className="text-sm font-medium">Category Details</h4>
          <div className="space-y-3">
            {processedData.slice(0, 5).map((category) => (
              <div key={category.category} className="p-3 border rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <h5 className="font-medium text-sm">{category.category}</h5>
                    {category.description && (
                      <p className="text-xs text-muted-foreground mt-1">{category.description}</p>
                    )}
                  </div>
                  <Badge 
                    variant={category.overBudget ? "destructive" : category.withinRange ? "default" : "secondary"}
                    className="ml-2"
                  >
                    {category.utilization.toFixed(0)}%
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">
                      ${category.actual.toFixed(2)} of ${category.budgeted.toFixed(2)}
                    </span>
                    <span className={category.variance > 0 ? 'text-red-600' : 'text-green-600'}>
                      {category.variance > 0 ? '+' : ''}${category.variance.toFixed(2)}
                    </span>
                  </div>
                  <Progress 
                    value={Math.min(category.utilization, 120)} 
                    className="h-2"
                    data-testid={`progress-${category.category.toLowerCase().replace(/\s+/g, '-')}`}
                  />
                </div>
              </div>
            ))}
            
            {processedData.length > 5 && (
              <p className="text-sm text-muted-foreground text-center py-2">
                Showing 5 of {processedData.length} categories
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}