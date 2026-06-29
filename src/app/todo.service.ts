import { Injectable, signal, computed } from '@angular/core';
import { supabase, Todo, TodoInsert, TodoUpdate } from './supabase.client';

@Injectable({ providedIn: 'root' })
export class TodoService {
  private readonly _todos = signal<Todo[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly todos = this._todos.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly remaining = computed(
    () => this._todos().filter((t) => !t.completed).length
  );
  readonly completed = computed(
    () => this._todos().filter((t) => t.completed).length
  );

  async load(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      this._error.set(error.message);
    } else {
      this._todos.set(data as Todo[]);
    }
    this._loading.set(false);
  }

  async add(title: string): Promise<void> {
    const trimmed = title.trim();
    if (!trimmed) return;
    const payload: TodoInsert = { title: trimmed };
    const { data, error } = await supabase
      .from('todos')
      .insert(payload)
      .select()
      .single();
    if (error) {
      this._error.set(error.message);
      return;
    }
    this._todos.update((list) => [data as Todo, ...list]);
    this._error.set(null);
  }

  async toggle(todo: Todo): Promise<void> {
    const patch: TodoUpdate = { completed: !todo.completed };
    const { error } = await supabase
      .from('todos')
      .update(patch)
      .eq('id', todo.id);
    if (error) {
      this._error.set(error.message);
      return;
    }
    this._todos.update((list) =>
      list.map((t) => (t.id === todo.id ? { ...t, ...patch } : t))
    );
    this._error.set(null);
  }

  async updateTitle(todo: Todo, title: string): Promise<void> {
    const trimmed = title.trim();
    if (!trimmed) return;
    const patch: TodoUpdate = { title: trimmed };
    const { error } = await supabase
      .from('todos')
      .update(patch)
      .eq('id', todo.id);
    if (error) {
      this._error.set(error.message);
      return;
    }
    this._todos.update((list) =>
      list.map((t) => (t.id === todo.id ? { ...t, ...patch } : t))
    );
    this._error.set(null);
  }

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('todos').delete().eq('id', id);
    if (error) {
      this._error.set(error.message);
      return;
    }
    this._todos.update((list) => list.filter((t) => t.id !== id));
    this._error.set(null);
  }

  clearError(): void {
    this._error.set(null);
  }
}
