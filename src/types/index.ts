export type ItemStatus = 'ACTIVE' | 'RETIRED';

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
  category_id: number | null;
  subcategory_id: number | null;
  category_title?: string | null;
  subcategory_title?: string | null;
  title: string;
  status: ItemStatus;
  retired_at: string | null;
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
  categories: Category[];
  subcategories: Subcategory[];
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
  category_id: number | null;
  subcategory_id: number | null;
  category_title: string | null;
  subcategory_title: string | null;
  title: string;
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

export interface TrackSankalpRow {
  id: number;
  title: string;
  category_title: string | null;
  subcategory_title: string | null;
  avgPercent: number;
  days: Record<string, TrackDayCell>;
  tasks: TrackTaskRow[];
}

export interface TrackFilterSankalp {
  id: number;
  title: string;
  tasks: Array<{
    id: number;
    title: string;
    subtasks: Array<{ id: number; title: string }>;
  }>;
}

export interface TrackResponse {
  days: number;
  today: string;
  yesterday: string;
  dates: string[];
  filterOptions: TrackFilterSankalp[];
  summary: {
    todayPercent: number;
    yesterdayPercent: number;
    avg7d: number;
    avg30d: number;
    streak: number;
    trend: 'up' | 'down' | 'steady';
  };
  dailySeries: Array<{
    date: string;
    percent: number;
    completedTasks: number;
    totalTasks: number;
  }>;
  matrix: TrackSankalpRow[];
}
