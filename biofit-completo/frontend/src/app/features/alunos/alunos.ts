import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { forkJoin } from 'rxjs';
import { ApiService, mensagemErro } from '../../core/api.service';
import { Confirmar } from '../../core/confirmar';
import { SITUACAO, dataBr } from '../../core/formatos';
import { Aluno, Plano } from '../../core/models';
import { PagamentoDialog } from '../pagamentos/pagamento-dialog';
import { AlunoDialog } from './aluno-dialog';

@Component({
  selector: 'app-alunos',
  imports: [MatTableModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="pagina">
      <h1>Alunos</h1>
      <div class="barra">
        <mat-form-field class="busca" subscriptSizing="dynamic">
          <mat-label>Buscar por nome ou CPF</mat-label>
          <input matInput (input)="busca.set($any($event.target).value)" />
        </mat-form-field>
        <button mat-flat-button (click)="abrir()">Novo aluno</button>
      </div>
      <div class="tabela mat-elevation-z1">
        <table mat-table [dataSource]="filtrados()">
          <ng-container matColumnDef="nome">
            <th mat-header-cell *matHeaderCellDef>Nome</th>
            <td mat-cell *matCellDef="let a">{{ a.nome }}</td>
          </ng-container>
          <ng-container matColumnDef="cpf">
            <th mat-header-cell *matHeaderCellDef>CPF</th>
            <td mat-cell *matCellDef="let a">{{ a.cpf }}</td>
          </ng-container>
          <ng-container matColumnDef="plano">
            <th mat-header-cell *matHeaderCellDef>Plano</th>
            <td mat-cell *matCellDef="let a">{{ a.plano ?? '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="vencimento">
            <th mat-header-cell *matHeaderCellDef>Vencimento</th>
            <td mat-cell *matCellDef="let a">{{ dataBr(a.vencimento) }}</td>
          </ng-container>
          <ng-container matColumnDef="situacao">
            <th mat-header-cell *matHeaderCellDef>Situação</th>
            <td mat-cell *matCellDef="let a" [class]="sit(a).classe">
              {{ sit(a).texto }}
            </td>
          </ng-container>
          <ng-container matColumnDef="acoes">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let a">
              <div class="acoes">
                <button mat-stroked-button (click)="pagar(a)">Pagar</button>
                <button mat-button (click)="abrir(a)">Editar</button>
                <button mat-button (click)="excluir(a)">Excluir</button>
              </div>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="colunas"></tr>
          <tr mat-row *matRowDef="let row; columns: colunas" [class.linha-atrasada]="$any(row).situacao === 'INADIMPLENTE'"></tr>
        </table>
        @if (!filtrados().length) {
          <p class="vazio">Nenhum aluno encontrado. Use "Novo aluno" para cadastrar.</p>
        }
      </div>
    </section>
  `,
  styles: `.linha-atrasada { box-shadow: inset 3px 0 #c62828; }`,
})
export class Alunos implements OnInit {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private aviso = inject(MatSnackBar);

  alunos = signal<Aluno[]>([]);
  planos = signal<Plano[]>([]);
  busca = signal('');
  filtrados = computed(() => {
    const q = this.busca().trim().toLowerCase();
    return this.alunos().filter((a) => a.nome.toLowerCase().includes(q) || a.cpf.includes(q));
  });
  colunas = ['nome', 'cpf', 'plano', 'vencimento', 'situacao', 'acoes'];
  dataBr = dataBr;

  /** Texto e classe CSS da situação do aluno (em dia, inadimplente, inativo). */
  sit(a: Aluno): { texto: string; classe: string } {
    return SITUACAO[a.situacao];
  }

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    forkJoin({ alunos: this.api.alunos(), planos: this.api.planos() }).subscribe({
      next: ({ alunos, planos }) => {
        this.alunos.set(alunos);
        this.planos.set(planos);
      },
      error: (e) => this.aviso.open(mensagemErro(e), 'Fechar', { duration: 4000 }),
    });
  }

  abrir(aluno?: Aluno) {
    if (!this.planos().length) {
      this.aviso.open('Cadastre um plano primeiro.', 'Fechar', { duration: 3000 });
      return;
    }
    this.dialog
      .open(AlunoDialog, { data: { aluno: aluno ?? null, planos: this.planos() }, width: '480px' })
      .afterClosed()
      .subscribe((ok) => {
        if (ok) {
          this.aviso.open('Aluno salvo', undefined, { duration: 2500 });
          this.carregar();
        }
      });
  }

  pagar(aluno: Aluno) {
    this.dialog
      .open(PagamentoDialog, { data: { alunos: this.alunos(), planos: this.planos(), alunoId: aluno.id }, width: '420px' })
      .afterClosed()
      .subscribe((venc?: string) => {
        if (venc) {
          this.aviso.open(`Pagamento registrado. Novo vencimento: ${dataBr(venc)}`, undefined, { duration: 3500 });
          this.carregar();
        }
      });
  }

  excluir(a: Aluno) {
    this.dialog
      .open(Confirmar, {
        data: { titulo: 'Excluir aluno', mensagem: `Excluir ${a.nome} e o histórico de pagamentos dele?` },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.api.excluirAluno(a.id).subscribe({
          next: () => {
            this.aviso.open('Aluno excluído', undefined, { duration: 2500 });
            this.carregar();
          },
          error: (e) => this.aviso.open(mensagemErro(e), 'Fechar', { duration: 5000 }),
        });
      });
  }
}
