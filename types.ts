export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  tag?: string;
}

export interface CodeIssue {
  line: number;
  severity: 'error' | 'warning';
  rule: string;
  explanation: string;
  fix: string;
}
