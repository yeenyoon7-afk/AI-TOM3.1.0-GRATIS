import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Headphones, Loader2, PlayCircle, RefreshCw } from 'lucide-react';
import { DashboardData } from '../types';
import { generatePodcastScript, generatePodcastAudio } from '../services/geminiService';
import { useLanguage } from '../contexts/LanguageContext';

export function NotebookLMPlayer({ data }: { data: DashboardData }) {
  const { t } = useLanguage();
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState('');

  const handleGenerate = async () => {
    setIsLoading(true);
    try {
      setStatus(t('writingScript') || 'Writing podcast script...');
      const script = await generatePodcastScript(data);
      
      setStatus(t('generatingAudio') || 'Generating audio...');
      const base64Audio = await generatePodcastAudio(script);
      
      const binary = atob(base64Audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
    } catch (error) {
      console.error("Audio generation failed:", error);
    } finally {
      setIsLoading(false);
      setStatus('');
    }
  };

  return (
    <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20 mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Headphones className="h-5 w-5 text-primary" />
          {t('audioOverview') || 'NotebookLM Audio Overview'}
        </CardTitle>
        <CardDescription>
          {t('audioOverviewDesc') || 'Listen to an AI-generated podcast discussing your customer sentiment data.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!audioUrl && !isLoading && (
          <Button onClick={handleGenerate} className="w-full sm:w-auto">
            <PlayCircle className="mr-2 h-4 w-4" />
            {t('generateAudio') || 'Generate Audio Overview'}
          </Button>
        )}
        
        {isLoading && (
          <div className="flex items-center gap-3 text-sm text-muted-foreground p-3 bg-background/50 rounded-md">
            <Loader2 className="h-4 w-4 animate-spin" />
            {status}
          </div>
        )}

        {audioUrl && (
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <audio controls className="w-full max-w-md h-10" src={audioUrl} autoPlay />
            <Button variant="outline" size="sm" onClick={handleGenerate} className="shrink-0" disabled={isLoading}>
              <RefreshCw className="mr-2 h-4 w-4" />
              {t('regenerateAudio') || 'Regenerate Audio'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
