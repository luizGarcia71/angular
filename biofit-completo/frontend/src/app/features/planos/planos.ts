import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ApiService, mensagemErro } from '../../core/api.service';
import { Confirmar } from '../../core/confirmar';
import { moeda } from '../../core/formatos';
import { Plano } from '../../core/models';
import { PlanoDialog } from './plano-dialog';

@Component({
  selector: 'app-planos',
  imports: [MatTableModule, MatButtonModule],
  template: `
    <section class="pagina">
      <h1>Planos</h1>
      <div class="barra">
        <button mat-flat-button (click)="abrir()">Novo plano</button>
      </div>
      <div class="tabela mat-elevation-z1">
        <table mat-table [dataSource]="planos()">
          <ng-container matColumnDef="nome">
            <th mat-header-cell *matHeaderCellDef>Nome</th>
            <td mat-cell *matCellDef="let p">{{ p.nome }}</td>
          </ng-container>
          <ng-container matColumnDef="valor">
            <th mat-header-cell *matHeaderCellDef>Valor</th>
            <td mat-cell *matCellDef="let p">{{ moeda(p.valor) }}</td>
          </ng-container>
          <ng-container matColumnDef="duracao">
            <th mat-header-cell *matHeaderCellDef>Duração</th>
            <td mat-cell *matCellDef="let p">{{ p.meses }} {{ p.meses > 1 ? 'meses' : 'mês' }}, {{ p.freq }} treinos por semana</td>
          </ng-container>
          <ng-container matColumnDef="alunos">
            <th mat-header-cell *matHeaderCellDef>Alunos</th>
            <td mat-cell *matCellDef="let p">{{ p.alunos ?? 0 }}</td>
          </ng-container>
          <ng-container matColumnDef="acoes">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let p">
              <div class="acoes">
                <button mat-button (click)="abrir(p)">Editar</button>
                <button mat-button (click)="excluir(p)">Excluir</button>
              </div>
            </td>
          </ng-container>
          <tr mat-header-row *matHeaderRowDef="colunas"></tr>
          <tr mat-row *matRowDef="let row; columns: colunas"></tr>
        </table>
        @if (!planos().length) {
          <p class="vazio">Nenhum plano. Crie o primeiro com "Novo plano".</p>
        }
      </div>
    </section>
  `,
})
export class Planos implements OnInit {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private aviso = inject(MatSnackBar);

  planos = signal<Plano[]>([]);
  colunas = ['nome', 'valor', 'duracao', 'alunos', 'acoes'];
  moeda = moeda;

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.api.planos().subscribe({
      next: (p) => this.planos.set(p),
      error: (e) => this.aviso.open(mensagemErro(e), 'Fechar', { duration: 4000 }),
    });
  }

  abrir(plano?: Plano) {
    this.dialog
      .open(PlanoDialog, { data: plano ?? null, width: '420px' })
      .afterClosed()
      .subscribe((ok) => {
        if (ok) {
          this.aviso.open('Plano salvo', undefined, { duration: 2500 });
          this.carregar();
        }
      });
  }

  excluir(p: Plano) {
    this.dialog
      .open(Confirmar, { data: { titulo: 'Excluir plano', mensagem: `Excluir o plano ${p.nome}?` } })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.api.excluirPlano(p.id).subscribe({
          next: () => {
            this.aviso.open('Plano excluído', undefined, { duration: 2500 });
            this.carregar();
          },
          error: (e) => this.aviso.open(mensagemErro(e), 'Fechar', { duration: 5000 }),
        });
      });
  }
}
