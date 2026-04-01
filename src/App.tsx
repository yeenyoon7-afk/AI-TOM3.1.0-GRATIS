import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Loader2, BarChart3, Bug } from 'lucide-react';
import { DashboardData } from './types';
import { analyzeReviews, analyzeSingleReview } from './services/geminiService';
import { Dashboard } from './components/Dashboard';
import { Chatbot } from './components/Chatbot';
import { useLanguage } from './contexts/LanguageContext';

export default function App() {
  const [rawText, setRawText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBugModalOpen, setIsBugModalOpen] = useState(false);
  const [bugTitle, setBugTitle] = useState('');
  const [bugDesc, setBugDesc] = useState('');
  const [isSubmittingBug, setIsSubmittingBug] = useState(false);
  const [bugSuccessMessage, setBugSuccessMessage] = useState('');
  const { language, setLanguage, t } = useLanguage();

  const handleAnalyze = async () => {
    if (!rawText.trim()) return;
    
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const data = await analyzeReviews(rawText);
      setDashboardData(data);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An error occurred during analysis.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setDashboardData(null);
    setRawText('');
  };

  const handleAddReview = async (newReviewText: string) => {
    const newReview = await analyzeSingleReview(newReviewText);
    setDashboardData(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        reviews: [...prev.reviews, newReview]
      };
    });
  };

  const handleBugSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bugTitle.trim() || !bugDesc.trim()) return;
    
    setIsSubmittingBug(true);
    // Simulate API call to submit bug
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSubmittingBug(false);
    
    setBugSuccessMessage(t('bugReported'));
    setTimeout(() => {
      setIsBugModalOpen(false);
      setBugTitle('');
      setBugDesc('');
      setBugSuccessMessage('');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-muted/20 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary p-2 rounded-lg text-primary-foreground">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{t('appTitle')}</h1>
              <p className="text-muted-foreground text-sm">{t('appDesc')}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => setIsBugModalOpen(true)}>
              <Bug className="h-4 w-4 mr-2" />
              {t('reportBug')}
            </Button>
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-background border border-input rounded-md px-3 py-1 text-sm"
            >
              <option value="en">English</option>
              <option value="id">Bahasa Indonesia</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
              <option value="ja">日本語</option>
            </select>
            {dashboardData && (
              <Button variant="outline" onClick={handleReset}>
                {t('analyzeNewBatch')}
              </Button>
            )}
          </div>
        </header>

        <main>
          {!dashboardData ? (
            <Card className="max-w-3xl mx-auto mt-12">
              <CardHeader>
                <CardTitle>{t('rawFeedbackInput')}</CardTitle>
                <CardDescription>
                  {t('rawFeedbackDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder={t('pasteReviews')}
                  className="min-h-[300px] font-mono text-sm"
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  disabled={isAnalyzing}
                />
                
                {error && (
                  <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-md">
                    {error}
                  </div>
                )}

                <Button 
                  className="w-full" 
                  size="lg" 
                  onClick={handleAnalyze} 
                  disabled={!rawText.trim() || isAnalyzing}
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      {t('analyzingFeedback')}
                    </>
                  ) : (
                    t('generateReport')
                  )}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Dashboard data={dashboardData} onAddReview={handleAddReview} />
          )}
        </main>
      </div>

      <Chatbot dashboardData={dashboardData} />

      <Dialog open={isBugModalOpen} onOpenChange={(open) => {
        if (!open) {
          setIsBugModalOpen(false);
          setBugSuccessMessage('');
        }
      }}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bug className="h-5 w-5" />
              {t('reportBug')}
            </DialogTitle>
            <DialogDescription>
              Please describe the issue you encountered.
            </DialogDescription>
          </DialogHeader>
          {bugSuccessMessage ? (
            <div className="py-6 text-center text-green-600 font-medium">
              {bugSuccessMessage}
            </div>
          ) : (
            <form onSubmit={handleBugSubmit} className="space-y-4 py-4">
              <div className="space-y-2">
                <label htmlFor="bug-title" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  {t('bugTitle')}
                </label>
                <Input 
                  id="bug-title" 
                  value={bugTitle}
                  onChange={(e) => setBugTitle(e.target.value)}
                  placeholder="e.g. Export CSV not working"
                  disabled={isSubmittingBug}
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="bug-desc" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                  {t('bugDescription')}
                </label>
                <Textarea 
                  id="bug-desc" 
                  value={bugDesc}
                  onChange={(e) => setBugDesc(e.target.value)}
                  placeholder="Steps to reproduce, expected behavior, etc."
                  className="min-h-[100px]"
                  disabled={isSubmittingBug}
                  required
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsBugModalOpen(false)} disabled={isSubmittingBug}>
                  {t('cancel')}
                </Button>
                <Button type="submit" disabled={isSubmittingBug || !bugTitle.trim() || !bugDesc.trim()}>
                  {isSubmittingBug ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {t('submit')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
