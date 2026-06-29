import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../environments/environment';

export const supabase: SupabaseClient = createClient(
  environment.supabaseUrl,
  environment.supabaseAnonKey
);

export interface Todo {
  id: string;
  title: string;
  completed: boolean;
  created_at: string;
}

export type TodoInsert = Omit<Todo, 'id' | 'created_at' | 'completed'> & {
  completed?: boolean;
};

export type TodoUpdate = Partial<Omit<Todo, 'id' | 'created_at'>>;
