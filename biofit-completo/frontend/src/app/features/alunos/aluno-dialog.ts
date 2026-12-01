import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ApiService, mensagemErro } from '../../core/api.service';
import { hojeIso, mascaraCpf, moeda } from '../../core/formatos';
import { Aluno, Plano } from '../../core/models';

export interface AlunoDialogDados {
  aluno: Aluno | null;
  planos: Plano[];
}

const cpfCompleto = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/;

@Component({
  selector: 'app-aluno-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>{{ aluno ? 'Editar aluno' : 'Novo aluno' }}</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <mat-dialog-content>
        <mat-form-field class="campo-largo">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" />
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>CPF</mat-label>
          <input matInput formControlName="cpf" inputmode="numeric" (input)="formatarCpf()" />
          @if (form.controls.cpf.touched && form.controls.cpf.invalid) {
            <mat-error>Informe os 11 dígitos do CPF.</mat-error>
          }
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>Telefone</mat-label>
          <input matInput type="tel" formControlName="telefone" />
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>E-mail</mat-label>
          <input matInput type="email" formControlName="email" />
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>Plano</mat-label>
          <mat-select formControlName="planoId">
            @for (p of dados.planos; track p.id) {
              <mat-option [value]="p.id">{{ p.nome }} — {{ moeda(p.valor) }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>Início</mat-label>
          <input matInput type="date" formControlName="inicio" />
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>Status</mat-label>
          <mat-select formControlName="status">
            <mat-option value="ATIVO">Ativo</mat-option>
            <mat-option value="INATIVO">Inativo</mat-option>
          </mat-select>
        </mat-form-field>
        <p class="dica">O vencimento é calculado somando a duração do plano à data de início.</p>
        @if (erro()) {
          <p class="inadimplente">{{ erro() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button [disabled]="form.invalid || salvando()">Salvar</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `.dica { color: var(--mat-sys-outline); font: var(--mat-sys-body-small); margin: 0 0 8px; }`,
})
export class AlunoDialog {
  private api = inject(ApiService);
  private ref = inject(MatDialogRef<AlunoDialog>);
  dados = inject<AlunoDialogDados>(MAT_DIALOG_DATA);
  aluno = this.dados.aluno;
  moeda = moeda;

  salvando = signal(false);
  erro = signal('');
  form = inject(NonNullableFormBuilder).group({
    nome: [this.aluno?.nome ?? '', Validators.required],
    cpf: [this.aluno?.cpf ?? '', [Validators.required, Validators.pattern(cpfCompleto)]],
    telefone: [this.aluno?.telefone ?? ''],
    email: [this.aluno?.email ?? '', Validators.email],
    planoId: [this.aluno?.planoId ?? this.dados.planos[0]?.id ?? 0, [Validators.required, Validators.min(1)]],
    inicio: [this.aluno?.inicio ?? hojeIso(), Validators.required],
    status: [this.aluno?.status ?? ('ATIVO' as 'ATIVO' | 'INATIVO')],
  });

  formatarCpf() {
    const c = this.form.controls.cpf;
    c.setValue(mascaraCpf(c.value), { emitEvent: false });
  }

  salvar() {
    if (this.form.invalid) return;
    this.salvando.set(true);
    this.api.salvarAluno(this.form.getRawValue(), this.aluno?.id).subscribe({
      next: () => this.ref.close(true),
      error: (e) => {
        this.erro.set(mensagemErro(e));
        this.salvando.set(false);
      },
    });
  }
}
