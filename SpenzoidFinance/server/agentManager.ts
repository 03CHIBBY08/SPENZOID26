import { agents } from "./aiAgents";
import type { Agent } from "./aiAgents";

/**
 * Central orchestrator that routes tasks to appropriate AI agents
 */
export class AgentManager {
  private agents: { [key: string]: Agent };

  constructor() {
    this.agents = agents;
  }

  /**
   * Route a task to the appropriate agent based on task type
   * @param taskType - The type of task (budgeting, prediction, investment, etc.)
   * @param userId - The user ID
   * @param data - Task-specific data
   * @returns Promise containing the agent's response
   */
  async routeTask(taskType: string, userId: string, data: any): Promise<any> {
    const agent = this.agents[taskType];
    
    if (!agent) {
      throw new Error(`No agent found for task type: ${taskType}`);
    }
    
    try {
      console.log(`🤖 Routing ${taskType} task to ${agent.name} for user ${userId}`);
      const result = await agent.process(userId, data);
      console.log(`✅ ${agent.name} completed task successfully`);
      
      // If the agent returns the new AgentResponse structure, return it directly
      if (result && result.agent && result.response) {
        return result;
      }
      
      // For backward compatibility, wrap simple results
      return {
        success: true,
        agent: {
          name: agent.name,
          icon: this.getAgentIcon(taskType),
          description: this.getAgentDescription(taskType),
          reasoning: `Processed your ${taskType} request successfully.`
        },
        response: {
          message: typeof result === 'string' ? result : result?.message || 'Task completed successfully.',
          data: typeof result === 'object' ? result : undefined,
          confidence: 'medium'
        },
        suggestions: this.getDefaultSuggestions(taskType)
      };
    } catch (error) {
      console.error(`❌ ${agent.name} failed to process task:`, error);
      return {
        success: false,
        agent: {
          name: agent.name,
          icon: this.getAgentIcon(taskType),
          description: this.getAgentDescription(taskType)
        },
        response: {
          message: `I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          confidence: 'low'
        },
        actions: [
          { id: 'retry', label: 'Try Again', type: 'primary' as const }
        ]
      };
    }
  }
  
  private getAgentIcon(taskType: string): string {
    const icons: { [key: string]: string } = {
      budgeting: '💰',
      prediction: '📈',
      investment: '📊',
      education: '🎓',
      chat: '💬'
    };
    return icons[taskType] || '🤖';
  }
  
  private getAgentDescription(taskType: string): string {
    const descriptions: { [key: string]: string } = {
      budgeting: 'Helps manage budgets and track expenses',
      prediction: 'Forecasts spending using advanced algorithms',
      investment: 'Provides personalized investment advice',
      education: 'Teaches financial literacy through interactive learning',
      chat: 'General financial guidance and conversation'
    };
    return descriptions[taskType] || 'AI Assistant';
  }
  
  private getDefaultSuggestions(taskType: string): any[] {
    const suggestions: { [key: string]: any[] } = {
      budgeting: [
        { id: 'budget_status', text: 'Check my budget status', intent: 'budget_nudge' },
        { id: 'spending_analysis', text: 'Analyze my spending patterns', intent: 'spending_analysis' }
      ],
      prediction: [
        { id: 'monthly_forecast', text: 'Forecast next month', intent: 'predict_monthly_spend' },
        { id: 'trend_analysis', text: 'Analyze spending trends', intent: 'spending_trend' }
      ],
      investment: [
        { id: 'portfolio_advice', text: 'Review my investment strategy', intent: 'investment_advice' }
      ],
      education: [
        { id: 'take_quiz', text: 'Take a financial literacy quiz', intent: 'get_quiz' }
      ],
      chat: [
        { id: 'budget_help', text: 'Help with budgeting', intent: 'budget_status' },
        { id: 'investment_help', text: 'Investment guidance', intent: 'investment' }
      ]
    };
    return suggestions[taskType] || [];
  }

  /**
   * Get available agents and their capabilities
   */
  getAvailableAgents(): { [key: string]: string } {
    return Object.keys(this.agents).reduce((acc, key) => {
      acc[key] = this.agents[key].name;
      return acc;
    }, {} as { [key: string]: string });
  }

  /**
   * Multi-agent workflow: Process multiple related tasks
   * @param workflow - Array of tasks to process in sequence or parallel
   * @param userId - The user ID
   */
  async processWorkflow(workflow: Array<{ taskType: string; data: any; parallel?: boolean }>, userId: string): Promise<any> {
    const results = [];
    
    // Separate parallel and sequential tasks
    const parallelTasks = workflow.filter(task => task.parallel);
    const sequentialTasks = workflow.filter(task => !task.parallel);
    
    // Process parallel tasks concurrently
    if (parallelTasks.length > 0) {
      const parallelResults = await Promise.all(
        parallelTasks.map(task => this.routeTask(task.taskType, userId, task.data))
      );
      results.push(...parallelResults);
    }
    
    // Process sequential tasks one by one
    for (const task of sequentialTasks) {
      const result = await this.routeTask(task.taskType, userId, task.data);
      results.push(result);
      
      // If a critical task fails, stop the workflow
      if (!result.success && task.data.critical) {
        break;
      }
    }
    
    return {
      workflowComplete: true,
      totalTasks: workflow.length,
      successfulTasks: results.filter(r => r.success).length,
      results
    };
  }

  /**
   * Smart agent selection based on user input
   * @param userInput - Natural language input from user
   * @param userId - The user ID
   */
  async smartRoute(userInput: string, userId: string): Promise<any> {
    const input = userInput.toLowerCase();
    
    // Determine intent and route to appropriate agent
    let taskType = 'chat'; // Default to chat agent
    let data: any = { message: userInput };
    
    // Expense-related queries
    if (input.includes('add expense') || input.includes('track expense') || input.includes('categorize')) {
      taskType = 'budgeting';
      data = { action: 'categorize_expense', expense: userInput, message: userInput };
    }
    
    // Budget-related queries
    else if (input.includes('budget') || input.includes('spending') || input.includes('how am i doing')) {
      taskType = 'budgeting';
      data = { action: 'budget_nudge', message: userInput };
    }
    
    // Prediction-related queries
    else if (input.includes('predict') || input.includes('forecast') || input.includes('how much will i spend') || input.includes('next month')) {
      taskType = 'prediction';
      data = { action: 'predict_monthly_spend', message: userInput };
    }
    
    // Trend analysis queries
    else if (input.includes('trend') || input.includes('spending pattern') || input.includes('increasing') || input.includes('decreasing')) {
      taskType = 'prediction';
      data = { action: 'spending_trend', message: userInput };
    }
    
    // Investment-related queries
    else if (input.includes('invest') || input.includes('portfolio') || input.includes('stocks') || input.includes('investment advice')) {
      taskType = 'investment';
      data = { action: 'investment_advice', message: userInput };
    }
    
    // Quiz/Learning queries
    else if (input.includes('quiz') || input.includes('learn') || input.includes('test my knowledge') || input.includes('teach me')) {
      taskType = 'education';
      data = { action: 'get_quiz', message: userInput };
    }
    
    // General help queries for specific agents
    else if (input.includes('budgeting help') || input.includes('budget tips')) {
      taskType = 'budgeting';
      data = { action: 'general_budget_help', message: userInput };
    }
    else if (input.includes('prediction help') || input.includes('forecasting help')) {
      taskType = 'prediction';
      data = { action: 'general_prediction_help', message: userInput };
    }
    
    // Route to selected agent
    const result = await this.routeTask(taskType, userId, data);
    
    // If the agent returned a simple result, wrap it in the new structure for backward compatibility
    if (result && typeof result.result === 'string' && !result.agent) {
      return {
        success: true,
        agent: {
          name: 'Chat Agent',
          icon: '💬',
          description: 'General financial guidance and conversation',
          reasoning: 'Providing general assistance for your query.'
        },
        response: {
          message: result.result,
          confidence: 'medium'
        },
        suggestions: [
          { id: 'budget_help', text: 'How am I doing with my budget?', intent: 'budget_status' },
          { id: 'predict_spending', text: 'Predict my next month spending', intent: 'prediction' },
          { id: 'investment_advice', text: 'Give me investment advice', intent: 'investment' }
        ]
      };
    }
    
    return result;
  }

  /**
   * Generate comprehensive financial insights using multiple agents
   * @param userId - The user ID
   */
  async generateInsights(userId: string): Promise<any> {
    const workflow = [
      { taskType: 'budgeting', data: { action: 'budget_nudge' }, parallel: true },
      { taskType: 'prediction', data: { action: 'predict_monthly_spend' }, parallel: true },
      { taskType: 'prediction', data: { action: 'spending_trend' }, parallel: true },
      { taskType: 'investment', data: { action: 'investment_advice' }, parallel: true },
    ];
    
    const results = await this.processWorkflow(workflow, userId);
    
    // Combine insights into a comprehensive report
    const insights = {
      budgetingInsight: results.results.find((r: any) => r.agent === 'Budgeting Agent')?.result,
      spendingPrediction: results.results.find((r: any) => r.agent === 'Prediction Agent' && r.result?.predictedAmount)?.result,
      spendingTrend: results.results.find((r: any) => r.agent === 'Prediction Agent' && r.result?.trend)?.result,
      investmentAdvice: results.results.find((r: any) => r.agent === 'Investment Agent')?.result,
      timestamp: new Date().toISOString(),
      agentsUsed: results.results.map((r: any) => r.agent).filter((agent: string, index: number, arr: string[]) => arr.indexOf(agent) === index)
    };
    
    return {
      success: true,
      insights,
      summary: this.generateInsightsSummary(insights)
    };
  }

  /**
   * Generate a user-friendly summary of all insights
   */
  private generateInsightsSummary(insights: any): string {
    let summary = "📊 Your Financial Insights:\n\n";
    
    if (insights.budgetingInsight) {
      summary += `💰 Budget: ${insights.budgetingInsight}\n\n`;
    }
    
    if (insights.spendingPrediction) {
      const prediction = insights.spendingPrediction;
      summary += `📈 Spending Forecast: You're predicted to spend $${prediction.predictedAmount} next month (${prediction.confidence} confidence)\n\n`;
    }
    
    if (insights.spendingTrend) {
      const trend = insights.spendingTrend;
      summary += `📊 Trend: Your spending is ${trend.trend}`;
      if (trend.changePercent) {
        summary += ` by ${Math.abs(trend.changePercent)}%`;
      }
      summary += '\n\n';
    }
    
    if (insights.investmentAdvice?.goalAdvice) {
      summary += `🎯 Investment: ${insights.investmentAdvice.goalAdvice}\n\n`;
    }
    
    summary += `Generated by ${insights.agentsUsed?.length || 0} AI agents at ${new Date(insights.timestamp).toLocaleTimeString()}`;
    
    return summary;
  }
}

// Create singleton instance
export const agentManager = new AgentManager();