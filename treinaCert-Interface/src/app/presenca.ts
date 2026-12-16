import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store, Lista, Presenca, Row } from './store';

@Component({ selector: 'app-presenca', imports: [ReactiveFormsModule, DatePipe], template: `
<header class="head no-print">
  <h1>Lista de presença</h1>
  <button class="btn" (click)="nova()">Nova lista</button>
</header>
  @if (aviso()) {<p class="toast no-print" role="status">{{aviso()}}</p>}
<div class="bar no-print">
  <select [formControl]="treino" aria-label="Treinamento"><option value="">Selecione um treinamento</option>
    @for (t of store.db().treinamentos; track t.id) {<option [value]="t.id">{{t['nome']}}</option>}
  </select>
  <input [formControl]="busca" placeholder="Pesquisar colaborador pelo nome">
</div>
  @if (atual(); as t) {
  <div class="card no-print">@if (busca.value) {
    @for (c of candidatos(); track c.id) {<button class="link" (click)="adicionar(c)">Adicionar {{c['nome']}}</button>}
    @empty {Nenhum colaborador ativo disponível.}
  } @else {Digite um nome para adicionar colaboradores.}</div>
  <section class="card doc">
    <h2>TreinaCert · Lista de presença</h2>
    <p>
      <b>{{t['nome']}}</b> {{t['norma']}}<br>Data: {{t['data'] | date:'dd/MM/yyyy'}} às {{t['horario']}}. Carga horária: {{t['carga']}} h<br>Instrutor: {{t['instrutor']}}. Local: {{t['local']}}</p>
    <div class="scroll"><table>
      <tr><th>Nome</th><th>CPF/matrícula</th><th>Departamento</th><th>Presença</th><th>Registro</th><th class="print-only">Assinatura</th><th class="no-print">Ações</th></tr>
      @for (i of itens(); track i.id) {
        <tr><td>{{i.nome}}</td><td>{{i.matricula}}</td><td>{{i.departamento}}</td>
        <td><button class="chip" [class.on]="i.presente" (click)="marcar(i)">{{i.presente ? 'Presente' : 'Ausente'}}</button></td>
        <td>{{i.registro | date:'dd/MM/yyyy HH:mm'}}</td><td class="print-only sign"></td>
        <td class="no-print"><button class="link danger" (click)="retirar(i)">Remover</button></td></tr>
      } @empty {<tr><td colspan="7">Nenhum colaborador na lista.</td></tr>}
    </table></div>
  </section>
  <div class="bar no-print"><button class="link" (click)="todos()">Marcar todos como presentes</button>
    <button class="btn" (click)="salvar()">Salvar lista de presença</button>
    <button class="link" [disabled]="!itens().length" (click)="imprimir()">Imprimir ou salvar PDF</button></div>
}
<h2 class="no-print">Listas salvas</h2>
<div class="card no-print">@for (l of store.db().listas; track l.id) {
  <div class="head"><span>{{l.treinamento['nome']}}, salva em {{l.salvaEm | date:'dd/MM/yyyy HH:mm'}} ({{presentes(l)}}/{{l.itens.length}} presentes)</span>
  <button class="link" (click)="abrir(l)">Visualizar lista</button></div>
} @empty {Nenhuma lista salva ainda.}</div>
` })
export class ListaPresenca {
  store = inject(Store);
  treino = new FormControl('', { nonNullable: true });
  busca = new FormControl('', { nonNullable: true });
  private treinoId = toSignal(this.treino.valueChanges, { initialValue: '' });
  private termo = toSignal(this.busca.valueChanges, { initialValue: '' });
  itens = signal<Presenca[]>([]);
  aviso = signal('');
  private aberta = signal<Lista | null>(null);
  atual = computed(() => this.aberta()?.treinamento ?? this.store.db().treinamentos.find(t => t.id === this.treinoId()));
  candidatos = computed(() => this.store.db().colaboradores.filter(c => c['status'] === 'Ativo' &&
    !this.itens().some(i => i.id === c.id) && c['nome'].toLowerCase().includes(this.termo().toLowerCase())));
  constructor() {
    // trocar de treinamento inicia uma lista nova
    this.treino.valueChanges.subscribe(() => { this.aberta.set(null); this.itens.set([]); this.aviso.set(''); });
  }
  nova() { this.treino.setValue(''); this.busca.setValue(''); }
  adicionar(c: Row) {
    this.itens.update(l => [...l, { id: c.id, nome: c['nome'], matricula: c['matricula'], departamento: c['departamento'], presente: false, registro: new Date().toISOString() }]);
    this.busca.setValue('');
  }
  marcar(x: Presenca) { this.itens.update(l => l.map(i => i.id === x.id ? { ...i, presente: !i.presente, registro: new Date().toISOString() } : i)); }
  todos() { this.itens.update(l => l.map(i => i.presente ? i : { ...i, presente: true, registro: new Date().toISOString() })); }
  retirar(x: Presenca) { if (confirm(`Remover ${x.nome} da lista?`)) this.itens.update(l => l.filter(i => i.id !== x.id)); }
  salvar() {
    if (!this.itens().length) { this.aviso.set('Adicione ao menos um colaborador.'); return; }
    const lista = { id: this.aberta()?.id ?? crypto.randomUUID(), treinamento: this.atual()!, itens: this.itens(), salvaEm: new Date().toISOString() };
    if (this.store.save('listas', lista)) { this.aberta.set(lista); this.aviso.set('Lista salva.'); }
    else this.aviso.set(this.store.erro);
  }
  abrir(l: Lista) {
    this.treino.setValue(l.treinamento.id);
    this.aberta.set(l); this.itens.set(l.itens); scrollTo(0, 0);
  }
  presentes(l: Lista) { return l.itens.filter(i => i.presente).length; }
  imprimir() { print(); }
}
