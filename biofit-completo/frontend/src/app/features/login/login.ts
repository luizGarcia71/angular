import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../core/auth.service';
import { mensagemErro } from '../../core/api.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  template: `
    <main class="login">
      <mat-card appearance="outlined">
        <mat-card-content>
          <h1 class="logo">Bio<b>fit</b></h1>
          <p class="sub">Entre para gerenciar a academia.</p>
          <form [formGroup]="form" (ngSubmit)="entrar()">
            <mat-form-field class="campo-largo">
              <mat-label>E-mail</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="username" />
            </mat-form-field>
            <mat-form-field class="campo-largo">
              <mat-label>Senha</mat-label>
              <input matInput type="password" formControlName="senha" autocomplete="current-password" />
            </mat-form-field>
            @if (erro()) {
              <p class="erro">{{ erro() }}</p>
            }
            <button mat-flat-button class="campo-largo" [disabled]="form.invalid || enviando()">
              {{ enviando() ? 'Entrando…' : 'Entrar' }}
            </button>
          </form>
        </mat-card-content>
      </mat-card>
    </main>
  `,
  styles: `
    .login { min-height: 100vh; display: grid; place-items: center; padding: 16px; }
    mat-card { width: min(380px, 100%); }
    .logo { font-size: 32px; margin: 8px 0 4px; letter-spacing: -0.02em; }
    .logo b { color: var(--mat-sys-primary); }
    .sub { color: var(--mat-sys-outline); margin: 0 0 16px; }
    .erro { color: #c62828; margin: 0 0 12px; }
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private fb = inject(NonNullableFormBuilder);

  enviando = signal(false);
  erro = signal('');
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  entrar() {
    if (this.form.invalid) return;
    this.enviando.set(true);
    this.erro.set('');
    const { email, senha } = this.form.getRawValue();
    this.auth.login(email.trim(), senha).subscribe({
      next: () => this.router.navigate(['/painel']),
      error: (e) => {
        this.erro.set(mensagemErro(e));
        this.enviando.set(false);
      },
    });
  }
}
