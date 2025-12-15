export interface FeedSource {
  id: string;
  url: string;
  title: string;
  icon?: string;
}

export interface RSSItem {
  id: string; // Unique ID (guid or link)
  sourceId: string;
  title: string;
  link: string;
  pubDate: string;
  contentSnippet: string;
  isoDate?: string;
}

export interface ProcessedItem extends RSSItem {
  category: string;
  tag: string; // 2-4 Chinese words
  relevanceScore: number;
  reason: string;
  isRelevant: boolean; // New field to track if Gemini thought it should be shown
}

export interface FilterStandard {
  id: string;
  text: string;
  active: boolean;
}

export type FeedbackType = 'click' | 'like' | 'dislike' | 'recover_hidden';

export interface FeedbackItem {
  id: string;
  itemId: string;
  itemTitle: string;
  itemCategory: string;
  type: FeedbackType;
  timestamp: number;
}

export type ProcessingStatus = 'idle' | 'fetching_rss' | 'analyzing_feedback' | 'processing_gemini' | 'complete' | 'error';
