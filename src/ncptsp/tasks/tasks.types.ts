/** Mirror ncptsp `QueueEntry` / `myQueue` groups — do not reshape. */
export interface TaskQueueItem {
  id: string;
  st_code: string | null;
  code: string | null;
  name: string;
  what: string;
  when?: string | null;
  tone?: 'warn' | 'bad';
  href?: string;
}

export interface TaskQueueGroup {
  title: string;
  items: TaskQueueItem[];
  passive?: boolean;
}

export interface TasksPayload {
  groups: TaskQueueGroup[];
  total: number;
}
