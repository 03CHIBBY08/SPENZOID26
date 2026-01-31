import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Bot, User, Send, Sparkles, Brain, Zap } from "lucide-react";
import { ChatMessage, AgentResponse, AGENTS, CONFIDENCE_STYLES, ACTION_BUTTON_STYLES } from "@/types";

// Agent-aware components
const AgentIndicator = ({ agent, confidence, isTyping }: { 
  agent: AgentResponse['agent']; 
  confidence?: AgentResponse['response']['confidence']; 
  isTyping?: boolean;
}) => {
  const agentInfo = Object.values(AGENTS).find(a => a.name === agent.name) || AGENTS.chat;
  
  return (
    <div className="flex items-center space-x-2 mb-2">
      <div className={`flex items-center space-x-2 px-3 py-1 rounded-full border ${agentInfo.color}`}>
        <span className="text-sm">{agent.icon}</span>
        <span className="text-xs font-medium">{agent.name}</span>
        {isTyping && <div className="flex space-x-1">
          <div className="w-1 h-1 bg-current rounded-full animate-bounce"></div>
          <div className="w-1 h-1 bg-current rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-1 h-1 bg-current rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>}
      </div>
      {confidence && (
        <Badge variant="outline" className={`text-xs ${CONFIDENCE_STYLES[confidence]}`}>
          {confidence} confidence
        </Badge>
      )}
    </div>
  );
};

const ActionButton = ({ action, onAction, disabled }: {
  action: NonNullable<AgentResponse['actions']>[0];
  onAction: (actionId: string, payload?: any) => void;
  disabled?: boolean;
}) => {
  return (
    <Button
      onClick={() => onAction(action.id, action.payload)}
      disabled={disabled}
      variant={action.type === 'primary' ? 'default' : 'outline'}
      size="sm"
      data-testid={`action-${action.id}`}
      className={`${ACTION_BUTTON_STYLES[action.type]} text-xs`}
    >
      {action.label}
    </Button>
  );
};

const SuggestionCard = ({ suggestion, onSuggestionClick }: {
  suggestion: NonNullable<AgentResponse['suggestions']>[0];
  onSuggestionClick: (suggestion: NonNullable<AgentResponse['suggestions']>[0]) => void;
}) => {
  return (
    <button
      onClick={() => onSuggestionClick(suggestion)}
      className="text-left p-2 rounded-lg bg-secondary/50 hover:bg-secondary/80 border border-border transition-colors"
      data-testid={`suggestion-${suggestion.id}`}
    >
      <span className="text-sm text-muted-foreground">{suggestion.text}</span>
    </button>
  );
};

const AgentResponseCard = ({ agentResponse, onAction, onSuggestionClick }: {
  agentResponse: AgentResponse;
  onAction: (actionId: string, payload?: any) => void;
  onSuggestionClick: (suggestion: NonNullable<AgentResponse['suggestions']>[0]) => void;
}) => {
  return (
    <div className="space-y-3 max-w-lg">
      <AgentIndicator 
        agent={agentResponse.agent} 
        confidence={agentResponse.response.confidence}
      />
      
      <div className="bg-secondary rounded-lg p-3">
        <p className="text-sm whitespace-pre-wrap">{agentResponse.response.message}</p>
        
        {agentResponse.agent.reasoning && (
          <div className="mt-2 pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground flex items-center">
              <Brain className="w-3 h-3 mr-1" />
              {agentResponse.agent.reasoning}
            </p>
          </div>
        )}
      </div>

      {agentResponse.actions && agentResponse.actions.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground flex items-center">
            <Zap className="w-3 h-3 mr-1" />
            Quick Actions:
          </p>
          <div className="flex flex-wrap gap-2">
            {agentResponse.actions.map((action) => (
              <ActionButton
                key={action.id}
                action={action}
                onAction={onAction}
              />
            ))}
          </div>
        </div>
      )}

      {agentResponse.suggestions && agentResponse.suggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground flex items-center">
            <Sparkles className="w-3 h-3 mr-1" />
            Suggestions:
          </p>
          <div className="grid gap-2">
            {agentResponse.suggestions.map((suggestion) => (
              <SuggestionCard
                key={suggestion.id}
                suggestion={suggestion}
                onSuggestionClick={onSuggestionClick}
              />
            ))}
          </div>
        </div>
      )}

      {agentResponse.context?.nextSteps && agentResponse.context.nextSteps.length > 0 && (
        <div className="mt-3 p-2 bg-muted/50 rounded border">
          <p className="text-xs font-medium text-muted-foreground mb-1">Next Steps:</p>
          <ul className="text-xs text-muted-foreground space-y-1">
            {agentResponse.context.nextSteps.map((step, index) => (
              <li key={index} className="flex items-start">
                <span className="mr-2">•</span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default function AIChat() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      message: "Hi! I'm your AI finance buddy powered by multiple specialized agents. I can help you with budgeting, savings tips, financial planning, investment advice, and more. What would you like to know?",
      response: "",
      timestamp: new Date(),
      isUser: false,
      agentResponse: {
        success: true,
        agent: {
          name: 'Chat Agent',
          icon: '💬',
          description: 'General financial guidance and conversation',
          reasoning: 'Starting our conversation with a warm welcome and overview of capabilities.'
        },
        response: {
          message: "Hi! I'm your AI finance buddy powered by multiple specialized agents. I can help you with budgeting, savings tips, financial planning, investment advice, and more. What would you like to know?",
          confidence: 'high'
        },
        suggestions: [
          { id: 'budget_help', text: 'How am I doing with my budget?', intent: 'budget_status' },
          { id: 'predict_spending', text: 'Predict my next month spending', intent: 'prediction' },
          { id: 'investment_advice', text: 'Give me investment advice', intent: 'investment' },
          { id: 'learn_finance', text: 'Teach me about personal finance', intent: 'education' }
        ],
        context: {
          nextSteps: ['Choose a topic you\'d like help with', 'Ask specific questions about your finances'],
          relatedAgents: ['budgeting', 'prediction', 'investment', 'education']
        }
      }
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [typingAgent, setTypingAgent] = useState<AgentResponse['agent'] | null>(null);

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", "/api/ai/chat", { message });
      return response.json();
    },
    onMutate: () => {
      // Set typing indicator with a generic agent initially
      setTypingAgent({
        name: 'Processing...',
        icon: '🤖',
        description: 'Analyzing your message and routing to the best agent',
      });
    },
    onSuccess: (data, variables) => {
      setTypingAgent(null);
      
      // Create rich message with agent response
      const newMessage: ChatMessage = {
        id: Date.now().toString(),
        message: variables,
        response: data.response || data.message || "I processed your request successfully.",
        timestamp: new Date(),
        isUser: false,
        agentResponse: data as AgentResponse
      };
      
      setMessages(prev => [...prev, newMessage]);
      setInputMessage("");
    },
    onError: (error) => {
      setTypingAgent(null);
      
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;
    
    // Add user message
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      message: inputMessage,
      response: "",
      timestamp: new Date(),
      isUser: true,
    };
    
    setMessages(prev => [...prev, userMessage]);
    chatMutation.mutate(inputMessage);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleAction = async (actionId: string, payload?: any) => {
    toast({
      title: "Action Triggered",
      description: `Processing action: ${actionId}`,
    });
    
    // Simulate action processing or make API call
    console.log('Action triggered:', actionId, payload);
    
    // You can extend this to make actual API calls based on the action
    if (actionId === 'add_expense' && payload) {
      // Navigate to add expense page or open modal
      console.log('Adding expense:', payload);
    } else if (actionId === 'check_budget_status') {
      // Trigger budget status check
      setInputMessage("How am I doing with my budget this month?");
      handleSendMessage();
    }
  };

  const handleSuggestionClick = (suggestion: NonNullable<AgentResponse['suggestions']>[0]) => {
    setInputMessage(suggestion.text);
    // Auto-send the suggestion
    setTimeout(() => {
      chatMutation.mutate(suggestion.text);
      setInputMessage("");
      
      // Add user message for the suggestion
      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        message: suggestion.text,
        response: "",
        timestamp: new Date(),
        isUser: true,
      };
      setMessages(prev => [...prev, userMessage]);
    }, 100);
  };

  return (
    <div className="p-8 h-full">
      <div className="max-w-4xl mx-auto h-full flex flex-col">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" data-testid="ai-chat-title">AI Finance Assistant</h1>
          <p className="text-muted-foreground">Powered by specialized financial agents</p>
        </div>
        
        <Card className="flex-1 flex flex-col">
          {/* Chat Messages */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6" data-testid="chat-messages">
            {messages.map((message) => (
              <div key={message.id}>
                {/* User message */}
                {message.isUser && (
                  <div className="flex items-start space-x-3 justify-end" data-testid={`user-message-${message.id}`}>
                    <div className="bg-primary rounded-lg p-3 max-w-sm">
                      <p className="text-sm text-white">{message.message}</p>
                    </div>
                    <div className="w-8 h-8 bg-secondary-foreground rounded-full flex items-center justify-center">
                      <User className="text-xs text-white" size={16} />
                    </div>
                  </div>
                )}
                
                {/* AI response with agent awareness */}
                {!message.isUser && (
                  <div className="flex items-start space-x-3" data-testid={`ai-message-${message.id}`}>
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <span>{message.agentResponse?.agent.icon || '🤖'}</span>
                    </div>
                    <div className="flex-1">
                      {message.agentResponse ? (
                        <AgentResponseCard
                          agentResponse={message.agentResponse}
                          onAction={handleAction}
                          onSuggestionClick={handleSuggestionClick}
                        />
                      ) : (
                        <div className="bg-secondary rounded-lg p-3 max-w-sm">
                          <p className="text-sm">{message.response || message.message}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {/* Enhanced typing indicator */}
            {chatMutation.isPending && typingAgent && (
              <div className="flex items-start space-x-3" data-testid="ai-typing">
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                  <span>{typingAgent.icon}</span>
                </div>
                <div className="flex-1 max-w-lg">
                  <AgentIndicator 
                    agent={typingAgent} 
                    isTyping={true}
                  />
                  <div className="bg-secondary rounded-lg p-3">
                    <p className="text-sm">Analyzing your request...</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Chat Input */}
          <div className="border-t border-border p-6">
            <div className="flex space-x-4">
              <Input 
                placeholder="Ask me anything about your finances..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={chatMutation.isPending}
                data-testid="chat-input"
                className="flex-1"
              />
              <Button 
                onClick={handleSendMessage}
                disabled={chatMutation.isPending || !inputMessage.trim()}
                data-testid="button-send-message"
              >
                <Send size={16} />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}