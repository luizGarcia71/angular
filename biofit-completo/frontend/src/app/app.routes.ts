import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./features/layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'painel' },
      {
        path: 'painel',
        title: 'Painel — Biofit',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'alunos',
        title: 'Alunos — Biofit',
        loadComponent: () => import('./features/alunos/alunos').then((m) => m.Alunos),
      },
      {
        path: 'planos',
        title: 'Planos — Biofit',
        loadComponent: () => import('./features/planos/planos').then((m) => m.Planos),
      },
      {
        path: 'pagamentos',
        title: 'Pagamentos — Biofit',
        loadComponent: () => import('./features/pagamentos/pagamentos').then((m) => m.Pagamentos),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
