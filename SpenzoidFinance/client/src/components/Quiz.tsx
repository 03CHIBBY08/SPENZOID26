import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2, Trophy, X, CheckCircle, XCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import XPNotification from "./XPNotification";
import { calculateLevel } from "./XPTracker";
import type { QuizQuestion, QuizResult, QuizSession } from "@/types/quiz";

interface QuizProps {
  isOpen: boolean;
  onClose: () => void;
  category?: string;
}

export default function Quiz({ isOpen, onClose, category }: QuizProps) {
  const [session, setSession] = useState<QuizSession>({
    currentQuestion: null,
    isLoading: false,
    isAnswered: false,
    result: null,
  });
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showXPNotification, setShowXPNotification] = useState(false);
  const [xpNotificationData, setXPNotificationData] = useState({
    xpGained: 0,
    newLevel: 0,
    levelUp: false,
    previousXP: 0
  });
  
  // Fetch current user data for XP tracking
  const { data: user } = useQuery({
    queryKey: ['/api/auth/user'],
    queryFn: () => fetch('/api/auth/user', { credentials: 'include' }).then(res => res.json())
  });

  // Fetch quiz question
  const fetchQuizMutation = useMutation({
    mutationFn: () => apiRequest('/api/agent/task', 'POST', { 
      taskType: 'education', 
      data: { action: 'get_quiz', category } 
    }),
    onSuccess: (data: any) => {
      if (data) {
        setSession(prev => ({
          ...prev,
          currentQuestion: data,
          isLoading: false,
          isAnswered: false,
          result: null,
        }));
        setSelectedOption(null);
      }
    },
    onError: (error) => {
      console.error('Failed to fetch quiz:', error);
    }
  });

  // Submit quiz answer
  const submitAnswerMutation = useMutation({
    mutationFn: (answer: { questionId: string; answer: number }) => 
      apiRequest('/api/agent/task', 'POST', { 
        taskType: 'education', 
        data: { 
          action: 'submit_answer', 
          questionId: answer.questionId, 
          answer: answer.answer 
        } 
      }),
    onSuccess: (data: any) => {
      setSession(prev => ({
        ...prev,
        isAnswered: true,
        result: data,
      }));
      
      // Handle XP notification if answer was correct
      if (data?.isCorrect && data?.xpEarned > 0) {
        const previousUserLevel = calculateLevel(user?.xpPoints || 0);
        const newTotalXP = (user?.xpPoints || 0) + data.xpEarned;
        const newUserLevel = calculateLevel(newTotalXP);
        
        setXPNotificationData({
          xpGained: data.xpEarned,
          newLevel: newUserLevel.level,
          levelUp: newUserLevel.level > previousUserLevel.level,
          previousXP: user?.xpPoints || 0
        });
        setShowXPNotification(true);
      }
      
      // Invalidate relevant queries to update UI
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['/api/badges'] });
      queryClient.invalidateQueries({ queryKey: ['/api/learning/progress'] });
      queryClient.invalidateQueries({ queryKey: ['/api/learning/modules'] });
    },
    onError: (error) => {
      console.error('Failed to submit answer:', error);
    }
  });

  const handleStartQuiz = () => {
    setSession(prev => ({ ...prev, isLoading: true }));
    fetchQuizMutation.mutate();
  };

  const handleSubmitAnswer = () => {
    if (session.currentQuestion && selectedOption !== null) {
      submitAnswerMutation.mutate({
        questionId: session.currentQuestion.id,
        answer: selectedOption,
      });
    }
  };

  const handleNextQuestion = () => {
    setSession(prev => ({ ...prev, isLoading: true }));
    fetchQuizMutation.mutate();
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "Beginner":
        return "bg-green-500";
      case "Intermediate":
        return "bg-yellow-500";
      case "Advanced":
        return "bg-red-500";
      default:
        return "bg-primary";
    }
  };

  const getOptionClassName = (index: number) => {
    if (!session.isAnswered) {
      return selectedOption === index 
        ? "border-primary bg-primary/10" 
        : "border-muted hover:border-primary/50";
    }
    
    if (session.result && index === session.result.correctAnswer) {
      return "border-green-500 bg-green-50 text-green-700";
    }
    
    if (selectedOption === index && !session.result?.isCorrect) {
      return "border-red-500 bg-red-50 text-red-700";
    }
    
    return "border-muted bg-muted/30";
  };

  const resetQuiz = () => {
    setSession({
      currentQuestion: null,
      isLoading: false,
      isAnswered: false,
      result: null,
    });
    setSelectedOption(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => { onClose(); resetQuiz(); }}>
      <DialogContent className="max-w-2xl" data-testid="quiz-dialog">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle data-testid="quiz-title">
              {category ? `${category.charAt(0).toUpperCase() + category.slice(1)} Quiz` : 'Financial Quiz'}
            </DialogTitle>
            <Button variant="ghost" size="icon" onClick={() => { onClose(); resetQuiz(); }} data-testid="quiz-close">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Loading State */}
        {session.isLoading && (
          <div className="flex items-center justify-center py-8" data-testid="quiz-loading">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading question...</span>
          </div>
        )}

        {/* Start Quiz */}
        {!session.currentQuestion && !session.isLoading && (
          <Card data-testid="quiz-start">
            <CardContent className="pt-6 text-center">
              <Trophy className="h-16 w-16 mx-auto mb-4 text-primary" />
              <h3 className="text-lg font-semibold mb-2">Ready to Test Your Knowledge?</h3>
              <p className="text-muted-foreground mb-6">
                Answer quiz questions to earn XP and improve your financial literacy!
              </p>
              <Button onClick={handleStartQuiz} size="lg" data-testid="start-quiz-button">
                Start Quiz
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Quiz Question */}
        {session.currentQuestion && (
          <Card data-testid="quiz-question-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge 
                    className={`${getDifficultyColor(session.currentQuestion.difficulty)} text-white`}
                    data-testid="question-difficulty"
                  >
                    {session.currentQuestion.difficulty}
                  </Badge>
                  <Badge variant="outline" data-testid="question-category">
                    {session.currentQuestion.category}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Trophy className="h-4 w-4" />
                  <span data-testid="xp-reward">+{session.currentQuestion.xpReward} XP</span>
                </div>
              </div>
              <CardTitle className="text-lg" data-testid="question-text">
                {session.currentQuestion.question}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {session.currentQuestion.options.map((option, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${getOptionClassName(index)}`}
                  onClick={() => !session.isAnswered && setSelectedOption(index)}
                  data-testid={`quiz-option-${index}`}
                >
                  <div className="flex items-center justify-between">
                    <span>{option}</span>
                    {session.isAnswered && session.result && index === session.result.correctAnswer && (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    )}
                    {session.isAnswered && selectedOption === index && !session.result?.isCorrect && (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                  </div>
                </div>
              ))}
              
              {/* Quiz Result */}
              {session.isAnswered && session.result && (
                <div className="mt-6 p-4 rounded-lg bg-muted/50" data-testid="quiz-result">
                  <div className="flex items-center gap-2 mb-2">
                    {session.result.isCorrect ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                    <span className={`font-semibold ${
                      session.result.isCorrect ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {session.result.isCorrect ? 'Correct!' : 'Incorrect'}
                    </span>
                  </div>
                  
                  {session.result.isCorrect && (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <Trophy className="h-4 w-4" />
                      <span data-testid="xp-earned">+{session.result.xpEarned} XP earned!</span>
                    </div>
                  )}
                  
                  {session.result.explanation && (
                    <p className="text-sm text-muted-foreground mt-2">
                      {session.result.explanation}
                    </p>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2 pt-4">
                {!session.isAnswered ? (
                  <Button 
                    onClick={handleSubmitAnswer}
                    disabled={selectedOption === null || submitAnswerMutation.isPending}
                    className="flex-1"
                    data-testid="submit-answer-button"
                  >
                    {submitAnswerMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Submitting...
                      </>
                    ) : (
                      'Submit Answer'
                    )}
                  </Button>
                ) : (
                  <>
                    <Button 
                      variant="outline" 
                      onClick={() => { onClose(); resetQuiz(); }}
                      className="flex-1"
                      data-testid="finish-quiz-button"
                    >
                      Finish
                    </Button>
                    <Button 
                      onClick={handleNextQuestion}
                      disabled={fetchQuizMutation.isPending}
                      className="flex-1"
                      data-testid="next-question-button"
                    >
                      {fetchQuizMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Loading...
                        </>
                      ) : (
                        'Next Question'
                      )}
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </DialogContent>
      
      {/* XP Notification */}
      <XPNotification
        isVisible={showXPNotification}
        xpGained={xpNotificationData.xpGained}
        newLevel={xpNotificationData.newLevel}
        levelUp={xpNotificationData.levelUp}
        onComplete={() => setShowXPNotification(false)}
      />
    </Dialog>
  );
}