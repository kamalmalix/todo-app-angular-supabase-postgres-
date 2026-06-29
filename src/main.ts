import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { TodoService } from './app/todo.service';
import { Todo } from './app/supabase.client';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="app">
      <header class="header">
        <div class="header-inner">
          <h1>Todo CRUD</h1>
          <p class="subtitle">Angular + Supabase (Postgres)</p>
        </div>
      </header>

      <main class="main">
        @if (svc.error(); as err) {
          <div class="error" role="alert">
            <span>{{ err }}</span>
            <button class="error-close" (click)="svc.clearError()" aria-label="Dismiss">×</button>
          </div>
        }

        <form class="add-form" (ngSubmit)="add()">
          <input
            class="add-input"
            name="title"
            placeholder="What needs to be done?"
            [(ngModel)]="newTitle"
            autocomplete="off"
          />
          <button class="btn btn-primary" type="submit" [disabled]="!newTitle.trim()">
            Add
          </button>
        </form>

        <div class="stats">
          <span class="stat">{{ svc.remaining() }} active</span>
          <span class="stat-divider"></span>
          <span class="stat">{{ svc.completed() }} done</span>
          <span class="stat-divider"></span>
          <span class="stat">{{ svc.todos().length }} total</span>
        </div>

        @if (svc.loading()) {
          <div class="state">Loading…</div>
        } @else if (svc.todos().length === 0) {
          <div class="state empty">
            <p>No todos yet.</p>
            <p class="muted">Add your first one above.</p>
          </div>
        } @else {
          <ul class="list">
            @for (todo of svc.todos(); track todo.id) {
              <li class="item" [class.done]="todo.completed">
                @if (editingId() === todo.id) {
                  <input
                    class="edit-input"
                    name="editTitle"
                    [(ngModel)]="editTitle"
                    (keyup.enter)="saveEdit(todo)"
                    (keyup.escape)="cancelEdit()"
                    autofocus
                  />
                  <div class="item-actions">
                    <button class="btn btn-sm btn-primary" (click)="saveEdit(todo)">Save</button>
                    <button class="btn btn-sm btn-ghost" (click)="cancelEdit()">Cancel</button>
                  </div>
                } @else {
                  <button
                    class="check"
                    [class.checked]="todo.completed"
                    (click)="svc.toggle(todo)"
                    [attr.aria-label]="todo.completed ? 'Mark as not done' : 'Mark as done'"
                  >
                    @if (todo.completed) {
                      <svg viewBox="0 0 24 24" width="16" height="16"><path d="M9 16.2l-3.5-3.5L4 14.2 9 19.2 20 8.2l-1.5-1.5z" fill="currentColor"/></svg>
                    }
                  </button>
                  <span class="title" (dblclick)="startEdit(todo)">{{ todo.title }}</span>
                  <div class="item-actions">
                    <button class="btn btn-sm btn-ghost" (click)="startEdit(todo)">Edit</button>
                    <button class="btn btn-sm btn-danger" (click)="remove(todo.id)">Delete</button>
                  </div>
                }
              </li>
            }
          </ul>
        }
      </main>

      <footer class="footer">
        <span>Double-click a title to edit</span>
      </footer>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      background: #f4f5f7;
      color: #1a1d23;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
    .app {
      max-width: 640px;
      margin: 0 auto;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .header {
      background: #ffffff;
      border-bottom: 1px solid #e5e7eb;
      padding: 32px 24px 24px;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #0f172a;
    }
    .subtitle {
      margin: 4px 0 0;
      font-size: 14px;
      color: #64748b;
    }
    .main {
      flex: 1;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .error {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
      padding: 12px 16px;
      border-radius: 10px;
      font-size: 14px;
    }
    .error-close {
      background: none;
      border: none;
      color: #b91c1c;
      font-size: 20px;
      cursor: pointer;
      line-height: 1;
      padding: 0 4px;
    }
    .add-form {
      display: flex;
      gap: 8px;
    }
    .add-input, .edit-input {
      flex: 1;
      padding: 12px 14px;
      border: 1px solid #d1d5db;
      border-radius: 10px;
      font-size: 15px;
      background: #fff;
      color: #1a1d23;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .add-input:focus, .edit-input:focus {
      outline: none;
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
    }
    .btn {
      border: none;
      border-radius: 10px;
      padding: 12px 18px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, opacity 0.15s, transform 0.05s;
    }
    .btn:active { transform: translateY(1px); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary { background: #2563eb; color: #fff; }
    .btn-primary:hover:not(:disabled) { background: #1d4ed8; }
    .btn-ghost { background: transparent; color: #475569; }
    .btn-ghost:hover { background: #e2e8f0; }
    .btn-danger { background: transparent; color: #dc2626; }
    .btn-danger:hover { background: #fef2f2; }
    .btn-sm { padding: 6px 12px; font-size: 13px; border-radius: 8px; }
    .stats {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 13px;
      color: #64748b;
      padding: 0 4px;
    }
    .stat-divider {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: #cbd5e1;
    }
    .state {
      text-align: center;
      padding: 48px 24px;
      color: #64748b;
      font-size: 15px;
    }
    .state.empty p { margin: 4px 0; }
    .muted { color: #94a3b8; font-size: 14px; }
    .list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .item {
      display: flex;
      align-items: center;
      gap: 12px;
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 12px 14px;
      transition: border-color 0.15s, background 0.15s;
    }
    .item:hover { border-color: #cbd5e1; }
    .item.done { background: #f8fafc; }
    .item.done .title {
      text-decoration: line-through;
      color: #94a3b8;
    }
    .check {
      flex-shrink: 0;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 2px solid #cbd5e1;
      background: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      transition: background 0.15s, border-color 0.15s;
    }
    .check.checked {
      background: #16a34a;
      border-color: #16a34a;
    }
    .title {
      flex: 1;
      font-size: 15px;
      cursor: pointer;
      word-break: break-word;
    }
    .item-actions {
      display: flex;
      gap: 4px;
      flex-shrink: 0;
    }
    .edit-input { flex: 1; }
    .footer {
      padding: 16px 24px 24px;
      text-align: center;
      font-size: 13px;
      color: #94a3b8;
    }
    @media (max-width: 480px) {
      .header { padding: 24px 16px 20px; }
      .main { padding: 16px; }
      .item-actions { gap: 2px; }
      .btn-sm { padding: 6px 8px; }
    }
  `],
})
export class App implements OnInit {
  protected readonly svc: TodoService = inject(TodoService);
  protected newTitle = '';
  protected editingId = signal<string | null>(null);
  protected editTitle = '';

  ngOnInit(): void {
    this.svc.load();
  }

  protected async add(): Promise<void> {
    if (!this.newTitle.trim()) return;
    await this.svc.add(this.newTitle);
    this.newTitle = '';
  }

  protected startEdit(todo: Todo): void {
    this.editingId.set(todo.id);
    this.editTitle = todo.title;
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.editTitle = '';
  }

  protected async saveEdit(todo: Todo): Promise<void> {
    if (!this.editTitle.trim()) return;
    await this.svc.updateTitle(todo, this.editTitle);
    this.cancelEdit();
  }

  protected async remove(id: string): Promise<void> {
    await this.svc.remove(id);
  }
}

bootstrapApplication(App);
