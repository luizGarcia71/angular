import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { forkJoin } from 'rxjs';
import { ApiService, mensagemErro } from '../../core/api.service';
import { dataBr, moeda } from '../../core/formatos';
import { Aluno, Pagamento, Plano } from '../../core/models';
import { PagamentoDialog } from './pagamento-dialog';

@Component({
  selector: 'app-pagamentos',
  imports: [MatTableModule, MatButtonModule],
  template: `
    <section class="pagina">
      <h1>Pagamentos</h1>
      <div class="barra">
        <button mat-flat-button (click)="novo()">Novo pagamento</button>
      </div>
      <div class="tabela mat-elevation-z1">
        <table mat-table [dataSource]="pagamentos()">
          <ng-container matColumnDef="data">
            <th mat-header-cell *matHeaderCellDef>Data</th>
            <td mat-cell *matCellDef="let p">{{ dataBr(p.data) }}</td>
          </ng-container>
          <ng-container matColumnDef="aluno">
            <th mat-header-cell *matHeaderCellDef>Aluno</th>
            <td mat-cell *matCellDef="let p">{{ p.aluno }}</td>
          </ng-container>
          <ng-container matColumnDef="plano">
            <th mat-header-cell *matHeaderCellDef>Plano</th>
            <td mat-cell *matCellDef="let p">{{ p.plano ?? '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="valor">
            <th mat-header-cell *matHeaderCellDef>Valor</th>
            <td mat-cell *matCellDef="let p">{{ moeda(p.valor) }}</td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let p" class="em-dia">{{ p.status === 'PAGO' ? 'Pago' : p.status }}</td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="colunas"></tr>
          <tr mat-row *matRowDef="let row; columns: colunas"></tr>
        </table>
        @if (!pagamentos().length) {
          <p class="vazio">Nenhum pagamento ainda. Registre o primeiro com "Novo pagamento".</p>
        }
      </div>
    </section>
  `,
})
export class Pagamentos implements OnInit {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private aviso = inject(MatSnackBar);

  pagamentos = signal<Pagamento[]>([]);
  private alunos: Aluno[] = [];
  private planos: Plano[] = [];
  colunas = ['data', 'aluno', 'plano', 'valor', 'status'];
  dataBr = dataBr;
  moeda = moeda;

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    forkJoin({ pagamentos: this.api.pagamentos(), alunos: this.api.alunos(), planos: this.api.planos() }).subscribe({
      next: (r) => {
        this.pagamentos.set(r.pagamentos);
        this.alunos = r.alunos;
        this.planos = r.planos;
      },
      error: (e) => this.aviso.open(mensagemErro(e), 'Fechar', { duration: 4000 }),
    });
  }

  novo() {
    if (!this.alunos.length) {
      this.aviso.open('Cadastre um aluno primeiro.', 'Fechar', { duration: 3000 });
      return;
    }
    this.dialog
      .open(PagamentoDialog, { data: { alunos: this.alunos, planos: this.planos }, width: '420px' })
      .afterClosed()
      .subscribe((venc?: string) => {
        if (venc) {
          this.aviso.open(`Pagamento registrado. Novo vencimento: ${dataBr(venc)}`, undefined, { duration: 3500 });
          this.carregar();
        }
      });
  }
}
