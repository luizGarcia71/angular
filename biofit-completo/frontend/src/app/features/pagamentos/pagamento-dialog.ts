import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ApiService, mensagemErro } from '../../core/api.service';
import { Aluno, Plano } from '../../core/models';

export interface PagamentoDialogDados {
  alunos: Aluno[];
  planos: Plano[];
  alunoId?: number;
}

@Component({
  selector: 'app-pagamento-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Novo pagamento</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <mat-dialog-content>
        <mat-form-field class="campo-largo">
          <mat-label>Aluno</mat-label>
          <mat-select formControlName="alunoId" (selectionChange)="preencherValor()">
            @for (a of alunos; track a.id) {
              <mat-option [value]="a.id">{{ a.nome }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>Valor (R$)</mat-label>
          <input matInput type="number" min="0.01" step="0.01" formControlName="valor" />
        </mat-form-field>
        <p class="dica">O valor vem do plano do aluno e pode ser alterado, por exemplo para um desconto. O vencimento avança pela duração do plano.</p>
        @if (erro()) {
          <p class="inadimplente">{{ erro() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button [disabled]="form.invalid || salvando()">Registrar</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `.dica { color: var(--mat-sys-outline); font: var(--mat-sys-body-small); margin: 0 0 8px; }`,
})
export class PagamentoDialog {
  private api = inject(ApiService);
  private ref = inject(MatDialogRef<PagamentoDialog>);
  private dados = inject<PagamentoDialogDados>(MAT_DIALOG_DATA);

  alunos = [...this.dados.alunos].sort((a, b) => a.nome.localeCompare(b.nome));
  salvando = signal(false);
  erro = signal('');
  form = inject(NonNullableFormBuilder).group({
    alunoId: [this.dados.alunoId ?? this.alunos[0]?.id ?? 0, [Validators.required, Validators.min(1)]],
    valor: [0, [Validators.required, Validators.min(0.01)]],
  });

  constructor() {
    this.preencherValor();
  }

  preencherValor() {
    const aluno = this.alunos.find((a) => a.id === this.form.controls.alunoId.value);
    const plano = this.dados.planos.find((p) => p.id === aluno?.planoId);
    this.form.controls.valor.setValue(plano?.valor ?? 0);
  }

  salvar() {
    if (this.form.invalid) return;
    this.salvando.set(true);
    const { alunoId, valor } = this.form.getRawValue();
    this.api.registrarPagamento(alunoId, valor).subscribe({
      next: (r) => this.ref.close(r.vencimento),
      error: (e) => {
        this.erro.set(mensagemErro(e));
        this.salvando.set(false);
      },
    });
  }
}
