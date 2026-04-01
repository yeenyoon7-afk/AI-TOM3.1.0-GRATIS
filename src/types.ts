export interface ReviewData {
  date: string; // ISO format or YYYY-MM-DD
  sentimentScore: number; // -1 to 1
  text: string;
}

export interface WordFrequency {
  text: string;
  value: number; // frequency or weight
  type: 'complaint' | 'praise';
}

export interface DashboardData {
  reviews: ReviewData[];
  wordFrequencies: WordFrequency[];
  executiveSummary: string;
  actionableAreas: string[];
}
