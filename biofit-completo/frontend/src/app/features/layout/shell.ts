import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule],
  template: `
    <mat-toolbar class="topo">
      <span class="logo">Bio<b>fit</b></span>
      <nav>
        @for (l of links; track l.rota) {
          <a mat-button [routerLink]="l.rota" routerLinkActive="ativo">{{ l.texto }}</a>
        }
      </nav>
      <span class="espaco"></span>
      <span class="email">{{ auth.email() }}</span>
      <button mat-stroked-button (click)="auth.sair()">Sair</button>
    </mat-toolbar>
    <router-outlet />
  `,
  styles: `
    .topo { position: sticky; top: 0; z-index: 10; gap: 8px; background: var(--mat-sys-surface); border-bottom: 1px solid var(--mat-sys-outline-variant); }
    .logo { font-weight: 800; font-size: 20px; margin-right: 12px; }
    .logo b { color: var(--mat-sys-primary); }
    nav { display: flex; gap: 2px; overflow-x: auto; }
    .ativo { background: var(--mat-sys-primary-container); }
    .espaco { flex: 1; }
    .email { font: var(--mat-sys-body-small); color: var(--mat-sys-outline); }
    @media (max-width: 700px) { .email { display: none; } }
  `,
})
export class Shell {
  auth = inject(AuthService);
  links = [
    { rota: '/painel', texto: 'Painel' },
    { rota: '/alunos', texto: 'Alunos' },
    { rota: '/planos', texto: 'Planos' },
    { rota: '/pagamentos', texto: 'Pagamentos' },
  ];
}
