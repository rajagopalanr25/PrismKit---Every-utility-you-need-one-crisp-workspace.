export interface Category {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface ToolMeta {
  slug: string;
  name: string;
  category: string;
  description: string;
  tags: string[];
  accepts: string[];
  featured: boolean;
  runs: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Preset {
  id: number;
  toolSlug: string;
  title: string;
  config: Record<string, unknown>;
  createdAt?: string;
}

export interface HistoryItem {
  id: number;
  tool_slug: string;
  summary: string | null;
  created_at: string;
}

export interface ToolRequestItem {
  id: number;
  title: string;
  category: string;
  description: string;
  upvotes: number;
  status: string;
  created_at: string;
}

export interface ShareItem {
  id: string;
  tool_slug: string;
  title: string;
  content: string;
  language: string;
  created_at: string;
  expires_at: string;
}
