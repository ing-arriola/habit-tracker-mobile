export type User = {
  id: string;
  email: string;
  name: string;
  is_demo: boolean;
};

export type Habit = {
  id: string;
  name: string;
  icon: string;
  color: string;
  schedule: 'daily' | 'custom';
  weekdays: number[];
  reminder_time: string | null;
  archived: boolean;
  sort_order: number;
  created_on: string;
};

export type CheckIn = {
  habit_id: string;
  day: string;
};

export type AuthResponse = {
  access_token: string;
  token_type: string;
  user: User;
};

export type HabitInput = {
  name: string;
  icon: string;
  color: string;
  schedule: 'daily' | 'custom';
  weekdays: number[];
  reminder_time: string | null;
};
