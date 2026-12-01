import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

export interface ConfirmarDados {
  titulo: string;
  mensagem: string;
  botao?: string;
}

/** Janela de confirmação reutilizada nas exclusões. Fecha com true ao confirmar. */
@Component({
  selector: 'app-confirmar',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ dados.titulo }}</h2>
    <mat-dialog-content>{{ dados.mensagem }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false">Cancelar</button>
      <button mat-flat-button [mat-dialog-close]="true">{{ dados.botao ?? 'Excluir' }}</button>
    </mat-dialog-actions>
  `,
})
export class Confirmar {
  dados = inject<ConfirmarDados>(MAT_DIALOG_DATA);
}
