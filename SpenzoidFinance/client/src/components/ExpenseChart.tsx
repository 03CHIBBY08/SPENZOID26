import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, Treemap, Legend, ReferenceLine
} from 'recharts';
import { TrendingUp, TrendingDown, Download, Filter } from 'lucide-react';
import { useState, useMemo } from 'react';

interface ExpenseChartProps {
  categoryData: { category: string; total: string }[];
  monthlyData: { month: string; total: string }[];
  showAdvanced?: boolean;
  height?: number;
}

const COLORS = [
  'hsl(16, 100%, 60%)', 'hsl(220, 70%, 60%)', 'hsl(120, 70%, 50%)', 
  'hsl(280, 70%, 60%)', 'hsl(40, 90%, 55%)', 'hsl(180, 70%, 50%)',
  'hsl(340, 70%, 60%)', 'hsl(80, 70%, 50%)', 'hsl(200, 70%, 50%)'
];

const TREEMAP_COLORS = [
  '#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00', '#0088fe',
  '#ff8042', '#8dd1e1', '#d084d0', '#ffb347'
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border border-border rounded-lg p-3 shadow-lg">
        <p className="font-medium">{label}</p>
        {payload.map((item: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: item.color }}>
            {`${item.name}: $${typeof item.value === 'number' ? item.value.toFixed(2) : item.value}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
}

export default function ExpenseChart({ categoryData, monthlyData, showAdvanced = false, height = 320 }: ExpenseChartProps) {
  const [chartType, setChartType] = useState("overview");
  const [timeRange, setTimeRange] = useState("all");
  
  // Transform data for charts
  const pieData = useMemo(() => 
    categoryData.map((item, index) => ({
      name: item.category,
      value: parseFloat(item.total),
      color: COLORS[index % COLORS.length],
    })), [categoryData]);

  const barData = useMemo(() => 
    monthlyData.map(item => ({
      month: item.month,
      amount: parseFloat(item.total),
      formattedMonth: new Date(item.month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    })), [monthlyData]);

  // Calculate cumulative spending for area chart
  const areaData = useMemo(() => {
    let cumulative = 0;
    return barData.map(item => {
      cumulative += item.amount;
      return {
        ...item,
        cumulative
      };
    });
  }, [barData]);

  // Transform data for treemap
  const treemapData = useMemo(() => ({
    name: 'Expenses',
    children: categoryData.map((item, index) => ({
      name: item.category,
      size: parseFloat(item.total),
      color: TREEMAP_COLORS[index % TREEMAP_COLORS.length]
    }))
  }), [categoryData]);

  // Calculate trend data
  const trendAnalysis = useMemo(() => {
    if (barData.length < 2) return null;
    
    const recent = barData.slice(-3).reduce((sum, item) => sum + item.amount, 0) / 3;
    const previous = barData.slice(-6, -3).reduce((sum, item) => sum + item.amount, 0) / 3;
    const change = ((recent - previous) / previous) * 100;
    
    return {
      trend: change > 5 ? 'increasing' : change < -5 ? 'decreasing' : 'stable',
      changePercent: change,
      recentAverage: recent,
      previousAverage: previous
    };
  }, [barData]);

  const exportChart = async (format: 'json' | 'csv' = 'csv') => {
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
        a.download = `expense-chart-${new Date().toISOString().split('T')[0]}.csv`;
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
        a.download = `expense-chart-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }

      console.log(`Exported chart data as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Error exporting chart data:', error);
    }
  };

  const EmptyState = ({ message }: { message: string }) => (
    <div className="w-full h-full bg-secondary rounded-lg flex items-center justify-center">
      <p className="text-muted-foreground">{message}</p>
    </div>
  );

  if (!showAdvanced) {
    // Return simplified version for dashboard
    return (
      <>
        {/* Pie Chart */}
        <Card data-testid="pie-chart-card">
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div style={{ height }}>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={Math.min(height * 0.3, 100)}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState message="No expense data available" />
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* Bar Chart */}
        <Card data-testid="bar-chart-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Monthly Spending Trend</CardTitle>
            {trendAnalysis && (
              <div className="flex items-center space-x-2">
                {trendAnalysis.trend === 'increasing' ? (
                  <TrendingUp className="h-4 w-4 text-red-500" />
                ) : trendAnalysis.trend === 'decreasing' ? (
                  <TrendingDown className="h-4 w-4 text-green-500" />
                ) : null}
                <Badge variant={trendAnalysis.trend === 'increasing' ? 'destructive' : 'default'}>
                  {trendAnalysis.changePercent > 0 ? '+' : ''}{trendAnalysis.changePercent.toFixed(1)}%
                </Badge>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <div style={{ height }}>
              {barData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="formattedMonth" />
                    <YAxis />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="amount" fill="hsl(16, 100%, 60%)" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState message="No monthly data available" />
              )}
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  // Advanced charts view
  return (
    <Card data-testid="advanced-expense-chart" className="w-full">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <CardTitle className="text-lg font-semibold">Advanced Analytics</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-32" data-testid="time-range-select">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="3m">Last 3 Months</SelectItem>
                <SelectItem value="6m">Last 6 Months</SelectItem>
                <SelectItem value="1y">Last Year</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={exportChart} data-testid="export-button">
              <Download className="h-4 w-4 mr-1" />
              Export
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={chartType} onValueChange={setChartType} data-testid="chart-type-tabs">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
            <TabsTrigger value="cumulative">Cumulative</TabsTrigger>
            <TabsTrigger value="treemap">Hierarchy</TabsTrigger>
            <TabsTrigger value="comparison">Compare</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div style={{ height }}>
                <h3 className="text-sm font-medium mb-4">Category Distribution</h3>
                {pieData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => percent > 5 ? `${name} ${(percent * 100).toFixed(0)}%` : ''}
                        outerRadius="80%"
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState message="No category data available" />
                )}
              </div>
              
              <div style={{ height }}>
                <h3 className="text-sm font-medium mb-4">Monthly Spending</h3>
                {barData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="formattedMonth" />
                      <YAxis />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="amount" fill="hsl(16, 100%, 60%)" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState message="No monthly data available" />
                )}
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="trends" className="mt-6">
            <div style={{ height: height * 1.2 }}>
              <h3 className="text-sm font-medium mb-4">Spending Trends Over Time</h3>
              {barData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="formattedMonth" />
                    <YAxis />
                    <Tooltip content={<CustomTooltip />} />
                    <Line 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="hsl(16, 100%, 60%)" 
                      strokeWidth={3}
                      dot={{ fill: 'hsl(16, 100%, 60%)', strokeWidth: 2, r: 6 }}
                      activeDot={{ r: 8 }}
                    />
                    {trendAnalysis && (
                      <ReferenceLine 
                        y={trendAnalysis.recentAverage} 
                        stroke="hsl(220, 70%, 60%)" 
                        strokeDasharray="5 5"
                        label="Recent Average"
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState message="No trend data available" />
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="cumulative" className="mt-6">
            <div style={{ height: height * 1.2 }}>
              <h3 className="text-sm font-medium mb-4">Cumulative Spending</h3>
              {areaData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={areaData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="formattedMonth" />
                    <YAxis />
                    <Tooltip content={<CustomTooltip />} />
                    <Area 
                      type="monotone" 
                      dataKey="cumulative" 
                      stackId="1"
                      stroke="hsl(16, 100%, 60%)" 
                      fill="hsl(16, 100%, 60%)"
                      fillOpacity={0.6}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState message="No cumulative data available" />
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="treemap" className="mt-6">
            <div style={{ height: height * 1.2 }}>
              <h3 className="text-sm font-medium mb-4">Category Hierarchy</h3>
              {treemapData.children && treemapData.children.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                    data={treemapData.children}
                    dataKey="size"
                    ratio={4/3}
                    stroke="#fff"
                    fill="#8884d8"
                    content={({ root, depth, x, y, width, height, index, payload, colors }: any) => {
                      if (depth === 1) {
                        return (
                          <g>
                            <rect
                              x={x}
                              y={y}
                              width={width}
                              height={height}
                              style={{
                                fill: payload.color,
                                stroke: '#fff',
                                strokeWidth: 2,
                                strokeOpacity: 1,
                              }}
                            />
                            {width > 50 && height > 30 && (
                              <>
                                <text
                                  x={x + width / 2}
                                  y={y + height / 2 - 8}
                                  textAnchor="middle"
                                  fill="#fff"
                                  fontSize="12"
                                  fontWeight="bold"
                                >
                                  {payload.name}
                                </text>
                                <text
                                  x={x + width / 2}
                                  y={y + height / 2 + 8}
                                  textAnchor="middle"
                                  fill="#fff"
                                  fontSize="10"
                                >
                                  ${payload.size.toFixed(0)}
                                </text>
                              </>
                            )}
                          </g>
                        );
                      }
                      return null;
                    }}
                  />
                </ResponsiveContainer>
              ) : (
                <EmptyState message="No category hierarchy data available" />
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="comparison" className="mt-6">
            <div style={{ height: height * 1.2 }}>
              <h3 className="text-sm font-medium mb-4">Month-over-Month Comparison</h3>
              {barData.length > 1 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData.map((item, index) => ({
                    ...item,
                    previousMonth: index > 0 ? barData[index - 1].amount : 0,
                    currentMonth: item.amount
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="formattedMonth" />
                    <YAxis />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="previousMonth" fill="hsl(220, 70%, 60%)" name="Previous Month" />
                    <Bar dataKey="currentMonth" fill="hsl(16, 100%, 60%)" name="Current Month" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState message="Need more data for comparison" />
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
