import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { 
  PieChart, Pie, Cell, Treemap, Sunburst, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Search, Filter, ArrowLeft, TrendingUp, TrendingDown, Package, Eye, MoreVertical } from 'lucide-react';
import { useState, useMemo } from 'react';

interface CategoryExpense {
  id: string;
  description: string;
  amount: number;
  date: string;
  subcategory?: string;
  notes?: string;
}

interface CategoryData {
  category: string;
  total: number;
  expenses: CategoryExpense[];
  subcategories?: { [key: string]: number };
  trend?: 'up' | 'down' | 'stable';
  trendPercent?: number;
}

interface CategoryBreakdownChartProps {
  categoryData: CategoryData[];
  selectedCategory?: string;
  onCategorySelect?: (category: string | null) => void;
  showSubcategories?: boolean;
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
        <p className="font-medium text-sm mb-1">{label}</p>
        {payload.map((item: any, index: number) => (
          <div key={index} className="flex items-center justify-between space-x-4">
            <div className="flex items-center space-x-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm">{item.name}</span>
            </div>
            <span className="font-medium text-sm">
              ${typeof item.value === 'number' ? item.value.toFixed(2) : item.value}
            </span>
          </div>
        ))}
        {payload[0]?.payload?.percentage && (
          <p className="text-xs text-muted-foreground mt-1">
            {payload[0].payload.percentage.toFixed(1)}% of total spending
          </p>
        )}
      </div>
    );
  }
  return null;
}

const COLORS = [
  'hsl(16, 100%, 60%)', 'hsl(220, 70%, 60%)', 'hsl(120, 70%, 50%)', 
  'hsl(280, 70%, 60%)', 'hsl(40, 90%, 55%)', 'hsl(180, 70%, 50%)',
  'hsl(340, 70%, 60%)', 'hsl(80, 70%, 50%)', 'hsl(200, 70%, 50%)',
  'hsl(300, 60%, 55%)', 'hsl(60, 80%, 50%)', 'hsl(160, 70%, 50%)'
];

export default function CategoryBreakdownChart({ 
  categoryData, 
  selectedCategory,
  onCategorySelect,
  showSubcategories = true,
  height = 500 
}: CategoryBreakdownChartProps) {
  const [viewType, setViewType] = useState<'pie' | 'treemap' | 'bar' | 'list'>('pie');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'amount' | 'name' | 'trend'>('amount');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);

  // Filter and process data based on selected category and search
  const processedData = useMemo(() => {
    let data = categoryData;

    // Filter by search term
    if (searchTerm) {
      data = data.filter(item => 
        item.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // If a category is selected, show its subcategories or expenses
    if (selectedCategory) {
      const category = data.find(item => item.category === selectedCategory);
      if (category && category.subcategories && showSubcategories) {
        return Object.entries(category.subcategories).map(([subcategory, amount]) => ({
          category: subcategory,
          total: amount,
          expenses: category.expenses.filter(expense => expense.subcategory === subcategory),
          isSubcategory: true
        }));
      } else if (category) {
        // Show individual expenses for this category
        return category.expenses.map(expense => ({
          category: expense.description,
          total: expense.amount,
          expenses: [expense],
          isExpense: true
        }));
      }
    }

    // Sort the data
    return data.sort((a, b) => {
      switch (sortBy) {
        case 'amount':
          return b.total - a.total;
        case 'name':
          return a.category.localeCompare(b.category);
        case 'trend':
          return (b.trendPercent || 0) - (a.trendPercent || 0);
        default:
          return b.total - a.total;
      }
    });
  }, [categoryData, selectedCategory, searchTerm, sortBy, showSubcategories]);

  // Calculate total for percentage calculations
  const totalAmount = useMemo(() => {
    return processedData.reduce((sum, item) => sum + item.total, 0);
  }, [processedData]);

  // Transform data for charts
  const chartData = useMemo(() => {
    return processedData.map((item, index) => ({
      name: item.category,
      value: item.total,
      percentage: totalAmount > 0 ? (item.total / totalAmount) * 100 : 0,
      color: COLORS[index % COLORS.length],
      trend: item.trend,
      trendPercent: item.trendPercent,
      expenses: item.expenses?.length || 0
    }));
  }, [processedData, totalAmount]);

  // Transform data for treemap
  const treemapData = useMemo(() => {
    if (chartData.length === 0) return [];
    
    return chartData.map((item, index) => ({
      name: item.name,
      size: item.value,
      color: COLORS[index % COLORS.length],
      percentage: item.percentage
    }));
  }, [chartData]);

  const handleCategoryClick = (category: string) => {
    if (onCategorySelect) {
      onCategorySelect(category === selectedCategory ? null : category);
    }
  };

  const handleBack = () => {
    if (onCategorySelect) {
      onCategorySelect(null);
    }
  };

  const EmptyState = () => (
    <div className="w-full h-full bg-secondary rounded-lg flex items-center justify-center">
      <div className="text-center">
        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">No category data available</p>
        <p className="text-sm text-muted-foreground mt-1">Add expenses to see category breakdown</p>
      </div>
    </div>
  );

  if (!categoryData || categoryData.length === 0 || processedData.length === 0) {
    return (
      <Card data-testid="category-breakdown-chart">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Package className="mr-2 h-5 w-5" />
            Category Breakdown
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
    <Card data-testid="category-breakdown-chart" className="w-full">
      <CardHeader>
        <div className="flex flex-col space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
            <div className="flex items-center space-x-2">
              {selectedCategory && (
                <Button variant="outline" size="sm" onClick={handleBack} data-testid="back-button">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Back
                </Button>
              )}
              <Package className="h-5 w-5 text-primary" />
              <CardTitle>
                {selectedCategory ? `${selectedCategory} Details` : 'Category Breakdown'}
              </CardTitle>
            </div>
            
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search categories..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 w-40"
                  data-testid="search-input"
                />
              </div>
              
              <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                <SelectTrigger className="w-32" data-testid="sort-select">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="amount">Amount</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="trend">Trend</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={viewType} onValueChange={(value: any) => setViewType(value)}>
                <SelectTrigger className="w-32" data-testid="view-type-select">
                  <Eye className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pie">Pie Chart</SelectItem>
                  <SelectItem value="treemap">Treemap</SelectItem>
                  <SelectItem value="bar">Bar Chart</SelectItem>
                  <SelectItem value="list">List View</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Total Categories</p>
              <p className="font-semibold text-lg">{processedData.length}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="font-semibold text-lg">${totalAmount.toFixed(2)}</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Largest Category</p>
              <p className="font-semibold text-lg">
                {processedData.length > 0 ? processedData[0].category : 'N/A'}
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">Average per Category</p>
              <p className="font-semibold text-lg">
                ${processedData.length > 0 ? (totalAmount / processedData.length).toFixed(2) : '0.00'}
              </p>
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {viewType === 'list' ? (
          <div className="space-y-3" style={{ maxHeight: height, overflowY: 'auto' }}>
            {processedData.map((item, index) => (
              <div 
                key={item.category} 
                className="p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                onClick={() => !selectedCategory && handleCategoryClick(item.category)}
                data-testid={`category-item-${item.category.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <div 
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <h4 className="font-medium">{item.category}</h4>
                      {item.trend && (
                        <div className="flex items-center space-x-1">
                          {item.trend === 'up' ? (
                            <TrendingUp className="h-3 w-3 text-red-500" />
                          ) : item.trend === 'down' ? (
                            <TrendingDown className="h-3 w-3 text-green-500" />
                          ) : null}
                          {item.trendPercent && (
                            <span className={`text-xs ${item.trend === 'up' ? 'text-red-600' : 'text-green-600'}`}>
                              {item.trendPercent > 0 ? '+' : ''}{item.trendPercent.toFixed(1)}%
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="mt-2 flex items-center space-x-4 text-sm text-muted-foreground">
                      <span>{item.expenses?.length || 0} transactions</span>
                      <span>{((item.total / totalAmount) * 100).toFixed(1)}% of total</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-lg">${item.total.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
              {viewType === 'pie' ? (
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percentage }) => 
                      percentage > 5 ? `${name} ${percentage.toFixed(0)}%` : ''
                    }
                    outerRadius="75%"
                    fill="#8884d8"
                    dataKey="value"
                    onClick={(data) => !selectedCategory && handleCategoryClick(data.name)}
                    style={{ cursor: selectedCategory ? 'default' : 'pointer' }}
                  >
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.color}
                        stroke={selectedCategory === entry.name ? '#000' : 'none'}
                        strokeWidth={selectedCategory === entry.name ? 2 : 0}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                </PieChart>
              ) : viewType === 'treemap' ? (
                <Treemap
                  data={treemapData}
                  dataKey="size"
                  ratio={4/3}
                  stroke="#fff"
                  fill="#8884d8"
                  content={({ root, depth, x, y, width, height, index, payload, colors }: any) => {
                    if (depth === 1 && payload) {
                      return (
                        <g 
                          onClick={() => !selectedCategory && handleCategoryClick(payload.name)}
                          style={{ cursor: selectedCategory ? 'default' : 'pointer' }}
                        >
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
                              <text
                                x={x + width / 2}
                                y={y + height / 2 + 20}
                                textAnchor="middle"
                                fill="#fff"
                                fontSize="9"
                              >
                                {payload.percentage.toFixed(1)}%
                              </text>
                            </>
                          )}
                        </g>
                      );
                    }
                    return null;
                  }}
                />
              ) : (
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar 
                    dataKey="value" 
                    onClick={(data) => !selectedCategory && handleCategoryClick(data.name)}
                    style={{ cursor: selectedCategory ? 'default' : 'pointer' }}
                  >
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.color}
                        stroke={selectedCategory === entry.name ? '#000' : 'none'}
                        strokeWidth={selectedCategory === entry.name ? 2 : 0}
                      />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        )}

        {/* Category Insights */}
        {!selectedCategory && processedData.length > 0 && (
          <>
            <Separator className="my-6" />
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Category Insights</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-3 border rounded-lg">
                  <h5 className="font-medium mb-2">Top Spending Category</h5>
                  <p className="text-muted-foreground">
                    <span className="font-medium">{processedData[0].category}</span> accounts for{' '}
                    <span className="font-medium">
                      {((processedData[0].total / totalAmount) * 100).toFixed(1)}%
                    </span>{' '}
                    of your total spending (${processedData[0].total.toFixed(2)}).
                  </p>
                </div>
                
                <div className="p-3 border rounded-lg">
                  <h5 className="font-medium mb-2">Spending Distribution</h5>
                  <p className="text-muted-foreground">
                    Your top 3 categories represent{' '}
                    <span className="font-medium">
                      {((processedData.slice(0, 3).reduce((sum, item) => sum + item.total, 0) / totalAmount) * 100).toFixed(1)}%
                    </span>{' '}
                    of total spending.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}