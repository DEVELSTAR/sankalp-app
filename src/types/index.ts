export type ItemStatus = 'ACTIVE' | 'RETIRED';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  created_at?: string;
}

export interface Category {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Subcategory {
  id: number;
  category_id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface SankalpRecord {
  id: number;
  title: string;
  start_date: string;
  end_date: string;
  status: ItemStatus;
  retired_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NoteRecord {
  id: number;
  category_id: number | null;
  subcategory_id: number | null;
  category_title?: string | null;
  subcategory_title?: string | null;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface TaskRecord {
  id: number;
  sankalp_id: number;
  sankalp_title?: string | null;
  title: string;
  status: ItemStatus;
  retired_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OverviewSubtask {
  id: number;
  task_id: number;
  title: string;
}

export interface OverviewTask extends TaskRecord {
  subtasks: OverviewSubtask[];
}

export interface OverviewSankalp extends SankalpRecord {
  tasks: OverviewTask[];
}

export interface SankalpOverviewResponse {
  sankalps: OverviewSankalp[];
}

export interface HomeSubtask {
  id: number;
  task_id: number;
  title: string;
  done: boolean;
}

export interface HomeTask {
  id: number;
  sankalp_id: number;
  title: string;
  hasSubtasks: boolean;
  done: boolean;
  progress: number;
  doneCount: number;
  totalCount: number;
  subtasks: HomeSubtask[];
}

export interface HomeSankalp {
  id: number;
  title: string;
  start_date?: string | null;
  end_date?: string | null;
  progress: number;
  doneCount: number;
  totalCount: number;
  done: boolean;
  tasks: HomeTask[];
}

export interface HomeResponse {
  date: string;
  today: string;
  sankalps: HomeSankalp[];
  summary: {
    dayPercent: number;
    completedTasks: number;
    totalTasks: number;
  };
}

export interface TrackDayCell {
  percent: number;
  done: boolean;
}

export interface TrackSubtaskRow {
  id: number;
  task_id: number;
  title: string;
  avgPercent: number;
  days: Record<string, TrackDayCell>;
}

export interface TrackTaskRow {
  id: number;
  sankalp_id: number;
  title: string;
  hasSubtasks: boolean;
  avgPercent: number;
  days: Record<string, TrackDayCell>;
  subtasks: TrackSubtaskRow[];
}

export interface PerSankalpTracker {
  id: number;
  title: string;
  start_date: string;
  end_date: string;
  totalDays: number;
  daysElapsed: number;
  phase: 'ACTIVE' | 'UPCOMING' | 'COMPLETED';
  dates: string[];
  summary: {
    todayPercent: number | null;
    yesterdayPercent: number | null;
    avg7d: number;
    avg30d: number;
    overallAvg: number;
    streak: number;
    trend: 'up' | 'down' | 'steady';
  };
  dailySeries: Array<{
    date: string;
    percent: number;
    completedTasks: number;
    totalTasks: number;
  }>;
  sankalpDays: Record<string, TrackDayCell>;
  tasks: TrackTaskRow[];
}

export interface TrackResponse {
  days: number;
  today: string;
  sankalps: PerSankalpTracker[];
}
