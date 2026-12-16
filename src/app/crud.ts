import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Store, Row } from './store';

export interface Campo { k: string; l: string; t?: string; op?: string[]; opcional?: boolean; col?: boolean; }

@Component({ selector: 'app-crud', imports: [ReactiveFormsModule], template: `
<header class="head"><h1>{{titulo()}}</h1><button class="btn" (click)="abrir()">+ {{novo()}}</button></header>
<div class="bar">
  <input placeholder="Pesquisar" aria-label="Pesquisar" (input)="busca.set($any($event.target).value); pagina.set(0)">
  <select aria-label="Filtrar" (change)="filtro.set($any($event.target).value); pagina.set(0)">
    <option value="">Todos: {{rotulo()}}</option>@for (o of opcoes(); track o) {<option>{{o}}</option>}
  </select>
</div>
@if (aviso()) {<p class="toast" role="status">{{aviso()}}</p>}
<div class="card scroll"><table>
  <tr>@for (c of colunas(); track c.k) {<th>{{c.l}}</th>}<th>Ações</th></tr>
  @for (r of visiveis(); track r.id) {
    <tr>@for (c of colunas(); track c.k) {<td>{{r[c.k]}}</td>}
    <td><button class="link" (click)="abrir(r)">Editar</button><button class="link danger" (click)="excluir(r)">Excluir</button></td></tr>
  } @empty {<tr><td [attr.colspan]="colunas().length + 1">Nenhum registro encontrado.</td></tr>}
</table></div>
<div class="bar"><button class="link" [disabled]="pagina() === 0" (click)="pagina.set(pagina()-1)">Anterior</button>
Página {{pagina()+1}} de {{paginas()}}
<button class="link" [disabled]="pagina()+1 >= paginas()" (click)="pagina.set(pagina()+1)">Próxima</button></div>
@if (form(); as f) {
<div class="overlay"><form class="modal" [formGroup]="f" (ngSubmit)="salvar()">
  <h2>{{editando ? 'Editar' : novo()}}</h2>
  <div class="grid">@for (c of campos(); track c.k) {
    <label>{{c.l}}
      @if (c.op) {<select [formControlName]="c.k">@for (o of c.op; track o) {<option>{{o}}</option>}</select>}
      @else {<input [type]="c.t || 'text'" [formControlName]="c.k">}
      @if (f.get(c.k)?.touched && f.get(c.k)?.invalid) {<small>Preencha um valor válido.</small>}
    </label>}
  </div>
  <div class="bar end"><button type="button" class="link" (click)="form.set(null)">Cancelar</button><button class="btn">Salvar</button></div>
</form></div>}
` })
export class Crud {
  store = inject(Store);
  // recebidos dos dados da rota
  chave = input.required<'colaboradores' | 'treinamentos'>();
  titulo = input.required<string>(); novo = input.required<string>();
  campos = input.required<Campo[]>(); grupo = input.required<string>();
  busca = linkedSignal(() => (this.chave(), ''));
  filtro = linkedSignal(() => (this.chave(), ''));
  pagina = linkedSignal(() => (this.chave(), 0));
  aviso = linkedSignal(() => (this.chave(), ''));
  form = signal<FormGroup | null>(null);
  editando?: Row;
  colunas = computed(() => this.campos().filter(c => c.col));
  rotulo = computed(() => this.campos().find(c => c.k === this.grupo())!.l);
  opcoes = computed(() => [...new Set(this.store.db()[this.chave()].map(r => r[this.grupo()]))]);
  filtrados = computed(() => this.store.db()[this.chave()].filter(r =>
    (!this.filtro() || r[this.grupo()] === this.filtro()) &&
    Object.values(r).join(' ').toLowerCase().includes(this.busca().toLowerCase())));
  paginas = computed(() => Math.max(1, Math.ceil(this.filtrados().length / 8)));
  visiveis = computed(() => this.filtrados().slice(this.pagina() * 8, this.pagina() * 8 + 8));

  abrir(r?: Row) {
    this.editando = r;
    this.form.set(new FormGroup(Object.fromEntries(this.campos().map(c => [c.k, new FormControl(r?.[c.k] ?? c.op?.[0] ?? '', {
      nonNullable: true,
      validators: c.opcional ? [] : [Validators.required, Validators.pattern(/.*\S.*/), ...(c.t === 'email' ? [Validators.email] : [])]
    })]))));
  }
  salvar() {
    const f = this.form()!;
    f.markAllAsTouched();
    if (f.invalid) return;
    const row = { ...f.getRawValue(), id: this.editando?.id ?? crypto.randomUUID() } as Row;
    const dup = this.chave() === 'colaboradores' && this.store.db().colaboradores.some(c => c.id !== row.id && c['matricula'] === row['matricula']);
    if (dup) { this.aviso.set('CPF/matrícula já cadastrado.'); this.form.set(null); return; }
    this.aviso.set(this.store.save(this.chave(), row) ? 'Registro salvo.' : this.store.erro);
    this.form.set(null);
  }
  excluir(r: Row) {
    if (confirm(`Excluir "${r['nome']}"?`)) this.aviso.set(this.store.remove(this.chave(), r.id));
  }
}
