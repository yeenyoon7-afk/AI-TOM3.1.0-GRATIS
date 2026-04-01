import React, { useMemo, useState } from 'react';
import { DashboardData } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, PieChart, Pie, Cell, Legend } from 'recharts';
import { WordCloud } from './WordCloud';
import Markdown from 'react-markdown';
import { format, parseISO } from 'date-fns';
import { Loader2, Plus, Download, ArrowDown, ArrowUp } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLanguage } from '../contexts/LanguageContext';
import { NotebookLMPlayer } from './NotebookLMPlayer';
import { SystemSpecs } from './SystemSpecs';

interface DashboardProps {
  data: DashboardData;
  onAddReview: (text: string) => Promise<void>;
}

export function Dashboard({ data, onAddReview }: DashboardProps) {
  const { t } = useLanguage();
  const [newReview, setNewReview] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [wordFilter, setWordFilter] = useState<'all' | 'complaint' | 'praise'>('all');
  const [minFrequency, setMinFrequency] = useState(1);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReview.trim()) return;
    setIsAdding(true);
    try {
      await onAddReview(newReview);
      setNewReview('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsAdding(false);
    }
  };
  // Process chart data: group by date and average sentiment
  const sentimentBreakdown = useMemo(() => {
    let positive = 0;
    let negative = 0;
    let neutral = 0;

    data.reviews.forEach(review => {
      if (review.sentimentScore > 0.2) positive++;
      else if (review.sentimentScore < -0.2) negative++;
      else neutral++;
    });

    return [
      { name: t('positive') || 'Positive', value: positive, color: '#22c55e' },
      { name: t('neutral') || 'Neutral', value: neutral, color: '#94a3b8' },
      { name: t('negative') || 'Negative', value: negative, color: '#ef4444' }
    ];
  }, [data.reviews, t]);

  const chartData = useMemo(() => {
    const grouped = data.reviews.reduce((acc, review) => {
      const date = review.date;
      if (!acc[date]) {
        acc[date] = { sum: 0, count: 0 };
      }
      acc[date].sum += review.sentimentScore;
      acc[date].count += 1;
      return acc;
    }, {} as Record<string, { sum: number; count: number }>);

    return Object.entries(grouped)
      .map(([date, { sum, count }]) => {
        let parsedDate = new Date();
        try {
          parsedDate = parseISO(date);
        } catch (e) {
          parsedDate = new Date(date);
        }
        return {
          date,
          sentiment: sum / count,
          parsedDate
        };
      })
      .filter(d => {
        if (startDate && d.date < startDate) return false;
        if (endDate && d.date > endDate) return false;
        return true;
      })
      .sort((a, b) => a.parsedDate.getTime() - b.parsedDate.getTime())
      .map(d => ({
        ...d,
        displayDate: isNaN(d.parsedDate.getTime()) ? d.date : format(d.parsedDate, 'MMM d')
      }));
  }, [data.reviews, startDate, endDate]);

  const allRelatedReviews = useMemo(() => {
    if (!selectedWord) return [];
    const lowerWord = selectedWord.toLowerCase();
    return data.reviews.filter(r => r.text.toLowerCase().includes(lowerWord));
  }, [selectedWord, data.reviews]);

  const relatedReviews = useMemo(() => {
    if (!selectedWord || allRelatedReviews.length === 0) return [];
    const lowerWord = selectedWord.toLowerCase();
    
    // Calculate relevance based on word frequency in the review
    const getRelevance = (text: string) => {
      const matches = text.toLowerCase().match(new RegExp(lowerWord, 'g'));
      return matches ? matches.length : 0;
    };

    return [...allRelatedReviews]
      .sort((a, b) => {
        const relA = getRelevance(a.text);
        const relB = getRelevance(b.text);
        if (relA !== relB) return relB - relA; // Sort by frequency first
        return Math.abs(b.sentimentScore) - Math.abs(a.sentimentScore); // Then by strongest sentiment
      })
      .slice(0, 5); // Take top 5
  }, [selectedWord, allRelatedReviews]);

  const avgSentiment = useMemo(() => {
    if (allRelatedReviews.length === 0) return 0;
    const sum = allRelatedReviews.reduce((acc, r) => acc + r.sentimentScore, 0);
    return sum / allRelatedReviews.length;
  }, [allRelatedReviews]);

  const selectedWordData = useMemo(() => {
    if (!selectedWord) return null;
    return data.wordFrequencies.find(w => w.text === selectedWord) || null;
  }, [selectedWord, data.wordFrequencies]);

  const maxFreq = useMemo(() => {
    if (data.wordFrequencies.length === 0) return 10;
    return Math.max(...data.wordFrequencies.map(w => w.value));
  }, [data.wordFrequencies]);

  const filteredWords = useMemo(() => {
    // Self-repair: Ensure data exists and is properly formatted
    let filtered = [...(data?.wordFrequencies || [])].filter(w => 
      w && typeof w.text === 'string' && typeof w.value === 'number'
    );
    
    if (wordFilter !== 'all') {
      filtered = filtered.filter(w => w.type === wordFilter);
    }
    filtered = filtered.filter(w => w.value >= minFrequency);
    
    return filtered.sort((a, b) => {
      if (sortOrder === 'asc') {
        return a.value - b.value;
      }
      return b.value - a.value;
    });
  }, [data?.wordFrequencies, wordFilter, minFrequency, sortOrder]);

  const handleExportReport = () => {
    const content = `EXECUTIVE SUMMARY\n=================\n${data.executiveSummary}\n\nTOP ACTIONABLE AREAS\n====================\n${data.actionableAreas.map((area, i) => `${i + 1}. ${area}`).join('\n')}`;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "feedback_report.txt");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportCSV = async () => {
    try {
      const headers = ["Date", "Average Sentiment"];
      const rows = chartData.map(d => [d.date, d.sentiment.toFixed(4)]);
      const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
      
      // Attempt to use the File System Access API (confirms permissions natively)
      if ('showSaveFilePicker' in window) {
        try {
          const handle = await (window as any).showSaveFilePicker({
            suggestedName: 'sentiment_trend.csv',
            types: [{
              description: 'CSV File',
              accept: { 'text/csv': ['.csv'] },
            }],
          });
          const writable = await handle.createWritable();
          await writable.write(csvContent);
          await writable.close();
          return; // Successfully saved via File System Access API
        } catch (err: any) {
          // If the user aborted the save dialog, just return
          if (err.name === 'AbortError') return;
          console.warn('File System Access API failed, falling back to Blob download:', err);
        }
      }
      
      // Fallback: standard Blob download method
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", "sentiment_trend.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 100);
    } catch (error) {
      console.error("Failed to export CSV:", error);
    }
  };

  const handleExportWordsCSV = () => {
    const headers = ["Word", "Frequency", "Type"];
    const rows = filteredWords.map(w => [w.text, w.value, w.type]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "word_frequencies.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">{t('addRealTimeReview')}</CardTitle>
          <CardDescription>{t('addRealTimeDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex gap-3">
            <Input 
              placeholder={t('typeReview')} 
              value={newReview}
              onChange={e => setNewReview(e.target.value)}
              disabled={isAdding}
              className="flex-1"
            />
            <Button type="submit" disabled={isAdding || !newReview.trim()}>
              {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              {isAdding ? t('analyzing') : t('addReview')}
            </Button>
          </form>
        </CardContent>
      </Card>

      <NotebookLMPlayer data={data} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-2 gap-4">
            <div className="space-y-1">
              <CardTitle>{t('sentimentTrend')}</CardTitle>
              <CardDescription>{t('sentimentTrendDesc')}</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2">
                <Input 
                  type="date" 
                  value={startDate} 
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 text-xs w-[130px]"
                  title={t('startDate')}
                />
                <span className="text-muted-foreground text-xs">-</span>
                <Input 
                  type="date" 
                  value={endDate} 
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 text-xs w-[130px]"
                  title={t('endDate')}
                />
              </div>
              <Button variant="outline" size="sm" onClick={handleExportCSV} className="shrink-0">
                <Download className="h-4 w-4 mr-2" />
                {t('exportCSV')}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis 
                    dataKey="displayDate" 
                    className="text-xs" 
                    tick={{ fill: 'currentColor' }} 
                    tickLine={{ stroke: 'currentColor' }}
                  />
                  <YAxis 
                    domain={[-1, 1]} 
                    className="text-xs"
                    tick={{ fill: 'currentColor' }}
                    tickLine={{ stroke: 'currentColor' }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--background)', borderColor: 'var(--border)', color: 'var(--foreground)' }}
                  />
                  <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
                  <Line 
                    type="monotone" 
                    dataKey="sentiment" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    dot={{ r: 4, fill: '#3b82f6' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="flex-1">
            <CardHeader>
              <CardTitle>{t('topActionableAreas')}</CardTitle>
              <CardDescription>{t('topActionableDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {data.actionableAreas.map((area, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
                      {i + 1}
                    </div>
                    <p className="text-sm leading-tight">{area}</p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>{t('sentimentBreakdown')}</CardTitle>
              <CardDescription>{t('sentimentBreakdownDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sentimentBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {sentimentBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [`${value} ${t('totalReviews') || 'reviews'}`, '']}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-col xl:flex-row items-start xl:items-center justify-between pb-2 gap-4">
            <div className="space-y-1">
              <CardTitle>{t('wordCloud')}</CardTitle>
              <CardDescription>{t('wordCloudDesc')}</CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Button variant="outline" size="sm" onClick={handleExportWordsCSV} className="shrink-0">
                <Download className="h-4 w-4 mr-2" />
                {t('exportCSV')}
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                className="shrink-0"
                title={sortOrder === 'desc' ? "Sort Ascending" : "Sort Descending"}
              >
                {sortOrder === 'desc' ? <ArrowDown className="h-4 w-4 mr-2" /> : <ArrowUp className="h-4 w-4 mr-2" />}
                {sortOrder === 'desc' ? t('desc') : t('asc')}
              </Button>
              <div className="flex items-center gap-2 text-sm">
                <label htmlFor="min-freq" className="text-muted-foreground whitespace-nowrap">{t('minFreq')}: {minFrequency}</label>
                <input 
                  id="min-freq"
                  type="range" 
                  min={1} 
                  max={maxFreq} 
                  value={minFrequency} 
                  onChange={(e) => setMinFrequency(Number(e.target.value))}
                  className="w-24 accent-primary"
                />
              </div>
              <Tabs value={wordFilter} onValueChange={(v) => setWordFilter(v as any)}>
                <TabsList>
                  <TabsTrigger value="all">{t('all')}</TabsTrigger>
                  <TabsTrigger value="complaint">{t('complaints')}</TabsTrigger>
                  <TabsTrigger value="praise">{t('praises')}</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent className="flex justify-center items-center h-[400px]">
            <WordCloud words={filteredWords} width={500} height={400} onWordClick={setSelectedWord} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between pb-2">
            <div className="space-y-1">
              <CardTitle>{t('executiveSummary')}</CardTitle>
              <CardDescription>{t('executiveSummaryDesc')}</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleExportReport}>
              <Download className="h-4 w-4 mr-2" />
              {t('exportText')}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <Markdown>{data.executiveSummary}</Markdown>
            </div>
          </CardContent>
        </Card>
      </div>

      {selectedWord && (
        <Card className="border-primary/50 shadow-md animate-in fade-in slide-in-from-bottom-4">
          <CardHeader className="flex flex-row items-start justify-between pb-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                {t('top5Reviews')} "{selectedWord}"
                {selectedWordData && (
                  <span className={`text-xs px-2 py-0.5 rounded-full font-normal capitalize ${selectedWordData.type === 'complaint' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'}`}>
                    {selectedWordData.type === 'complaint' ? t('complaints').replace(/s$/, '') : t('praises').replace(/s$/, '')}
                  </span>
                )}
              </CardTitle>
              <CardDescription className="mt-1">
                {selectedWordData && (
                  <span className="mr-3">{t('frequency')}: <strong className="text-foreground">{selectedWordData.value}</strong> &bull;</span>
                )}
                {t('averageSentiment')}: <span className={avgSentiment > 0 ? 'text-green-500 font-medium' : avgSentiment < 0 ? 'text-red-500 font-medium' : 'font-medium'}>{avgSentiment.toFixed(2)}</span> ({allRelatedReviews.length} {t('totalReviews')})
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSelectedWord(null)}>
              &times;
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
              {relatedReviews.length > 0 ? (
                relatedReviews.map((r, i) => (
                  <div key={i} className="p-4 bg-muted/50 rounded-lg text-sm border">
                    <div className="flex justify-between text-xs text-muted-foreground mb-3">
                      <span>{r.date}</span>
                      <span className={r.sentimentScore > 0 ? 'text-green-500 font-medium' : r.sentimentScore < 0 ? 'text-red-500 font-medium' : 'font-medium'}>
                        {t('score')}: {r.sentimentScore.toFixed(2)}
                      </span>
                    </div>
                    <p className="leading-relaxed">{r.text}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground italic col-span-full">{t('noMatches')}</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
      
      <SystemSpecs />
    </div>
  );
}
