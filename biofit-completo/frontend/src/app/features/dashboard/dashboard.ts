import { Component, ElementRef, OnDestroy, OnInit, effect, inject, signal, viewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';
import { ApiService, mensagemErro } from '../../core/api.service';
import { mesCurto, moeda } from '../../core/formatos';
import { Painel } from '../../core/models';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

@Component({
  selector: 'app-dashboard',
  imports: [MatCardModule],
  template: `
    <section class="pagina">
      <h1>Painel</h1>
      @if (erro()) {
        <p class="inadimplente">{{ erro() }}</p>
      }
      @if (dados(); as d) {
        <div class="cards">
          <mat-card appearance="outlined">
            <mat-card-content>
              <div class="rotulo">Receita do mês</div>
              <div class="numero destaque">{{ moeda(d.receitaMes) }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card appearance="outlined">
            <mat-card-content>
              <div class="rotulo">Alunos em dia</div>
              <div class="numero">{{ d.emDia }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card appearance="outlined">
            <mat-card-content>
              <div class="rotulo">Inadimplentes</div>
              <div class="numero" [class.inadimplente]="d.inadimplentes > 0">{{ d.inadimplentes }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card appearance="outlined">
            <mat-card-content>
              <div class="rotulo">Novos no mês</div>
              <div class="numero">{{ d.novosMes }}</div>
            </mat-card-content>
          </mat-card>
        </div>
      }
      <mat-card appearance="outlined">
        <mat-card-content>
          <div class="rotulo">Receita dos últimos 6 meses</div>
          <div class="grafico"><canvas #grafico aria-label="Receita mensal" role="img"></canvas></div>
        </mat-card-content>
      </mat-card>
    </section>
  `,
  styles: `
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 16px; }
    .rotulo { color: var(--mat-sys-outline); font: var(--mat-sys-label-large); }
    .numero { font-size: 32px; font-weight: 800; letter-spacing: -0.03em; margin-top: 4px; }
    .destaque { color: var(--mat-sys-primary); }
    .grafico { position: relative; height: 260px; margin-top: 8px; }
  `,
})
export class Dashboard implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private canvas = viewChild<ElementRef<HTMLCanvasElement>>('grafico');
  private chart?: Chart;

  dados = signal<Painel | null>(null);
  erro = signal('');
  moeda = moeda;

  constructor() {
    effect(() => {
      const c = this.canvas();
      const d = this.dados();
      if (c && d) this.desenhar(c.nativeElement, d);
    });
  }

  ngOnInit() {
    this.api.painel().subscribe({
      next: (d) => this.dados.set(d),
      error: (e) => this.erro.set(mensagemErro(e)),
    });
  }

  private desenhar(canvas: HTMLCanvasElement, d: Painel) {
    this.chart?.destroy();
    const laranja = '#f26b1d'; // cor da identidade visual da Academia Biofit
    this.chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: d.receitaSeisMeses.map((m) => mesCurto(m.mes)),
        datasets: [{ label: 'Receita', data: d.receitaSeisMeses.map((m) => m.total), backgroundColor: laranja, borderRadius: 6 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          tooltip: { callbacks: { label: (ctx) => moeda(Number(ctx.raw)) } },
        },
        scales: {
          y: { beginAtZero: true, ticks: { callback: (v) => moeda(Number(v)) } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  ngOnDestroy() {
    this.chart?.destroy();
  }
}
