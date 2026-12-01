import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ApiService, mensagemErro } from '../../core/api.service';
import { Plano } from '../../core/models';

@Component({
  selector: 'app-plano-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ plano ? 'Editar plano' : 'Novo plano' }}</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <mat-dialog-content>
        <mat-form-field class="campo-largo">
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" />
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>Valor (R$)</mat-label>
          <input matInput type="number" min="0.01" step="0.01" formControlName="valor" />
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>Duração (meses)</mat-label>
          <input matInput type="number" min="1" max="36" step="1" formControlName="meses" />
        </mat-form-field>
        <mat-form-field class="campo-largo">
          <mat-label>Treinos por semana</mat-label>
          <input matInput type="number" min="1" max="7" step="1" formControlName="freq" />
        </mat-form-field>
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
})
export class PlanoDialog {
  private api = inject(ApiService);
  private ref = inject(MatDialogRef<PlanoDialog>);
  plano = inject<Plano | null>(MAT_DIALOG_DATA);

  salvando = signal(false);
  erro = signal('');
  form = inject(NonNullableFormBuilder).group({
    nome: [this.plano?.nome ?? '', Validators.required],
    valor: [this.plano?.valor ?? 0, [Validators.required, Validators.min(0.01)]],
    meses: [this.plano?.meses ?? 1, [Validators.required, Validators.min(1), Validators.max(36)]],
    freq: [this.plano?.freq ?? 3, [Validators.required, Validators.min(1), Validators.max(7)]],
  });

  salvar() {
    if (this.form.invalid) return;
    this.salvando.set(true);
    this.api.salvarPlano(this.form.getRawValue(), this.plano?.id).subscribe({
      next: () => this.ref.close(true),
      error: (e) => {
        this.erro.set(mensagemErro(e));
        this.salvando.set(false);
      },
    });
  }
}
