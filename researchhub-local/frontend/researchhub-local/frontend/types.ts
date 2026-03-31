
export enum ResearchType {
  ARTICLE = 'ARTICLE',
  PAPER = 'PAPER',
  SNIPPET = 'SNIPPET',
  LINK = 'LINK'
}

export interface User {
  id: string;
  email: string;
  role: string;
}

export interface ResearchItem {
  id: string;
  title: string;
  content: string;
  url?: string;
  type: ResearchType;
  tags: string[];
  summary: string;
  createdAt: number;
}

export interface AISuggestions {
  summary: string;
  tags: string[];
  suggestedTitle?: string;
}

export interface PasswordChangeRequest {
  id: string;
  userId?: string;
  userEmail?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  processedAt?: number;
  processedBy?: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: number;
  relatedId?: string | null;
}
