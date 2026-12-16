import { Component, computed, inject, input } from '@angular/core';
import { Routes } from '@angular/router';
import { Campo, Crud } from './crud';
import { ListaPresenca } from './presenca';
import { Store } from './store';

@Component({ selector: 'app-dashboard', template: `<h1>Visão geral</h1><div class="grid">
@for (c of cards(); track c[0]) {<div class="card">{{c[0]}}<strong>{{c[1]}}</strong></div>}</div>` })
class Dashboard {
  store = inject(Store);
  cards = computed(() => { const d = this.store.db(); return [
    ['Colaboradores', d.colaboradores.length], ['Treinamentos', d.treinamentos.length], ['Listas salvas', d.listas.length],
    ['Participações', d.listas.flatMap(l => l.itens).filter(i => i.presente).length]]; });
}
@Component({ selector: 'app-futuro', template: `<h1>{{titulo()}}</h1><div class="card">Evolução futura: este módulo ainda não faz parte do MVP.</div>` })
class Futuro { titulo = input.required<string>(); }

const f = (k: string, l: string, extra: Partial<Campo> = {}): Campo => ({ k, l, ...extra });
export const futuras = ['Histórico de capacitações', 'Certificados', 'Controle de vencimentos', 'Relatórios', 'Configurações'];

export const routes: Routes = [
  { path: '', component: Dashboard },
  { path: 'treinamentos', component: Crud, data: { chave: 'treinamentos', titulo: 'Treinamentos', novo: 'Novo treinamento', grupo: 'status', campos: [
    f('nome', 'Nome', { col: true }), f('descricao', 'Descrição', { opcional: true }), f('categoria', 'Categoria', { col: true }),
    f('norma', 'Norma (NR)', { opcional: true, col: true }), f('data', 'Data', { t: 'date', col: true }), f('horario', 'Horário', { t: 'time' }),
    f('carga', 'Carga horária (h)', { t: 'number' }), f('instrutor', 'Instrutor', { col: true }), f('local', 'Local'),
    f('validade', 'Validade', { t: 'date', opcional: true }), f('status', 'Status', { op: ['Agendado', 'Realizado', 'Cancelado'], col: true })] } },
  { path: 'colaboradores', component: Crud, data: { chave: 'colaboradores', titulo: 'Colaboradores', novo: 'Novo colaborador', grupo: 'departamento', campos: [
    f('nome', 'Nome completo', { col: true }), f('matricula', 'CPF ou matrícula', { col: true }), f('email', 'E-mail', { t: 'email' }),
    f('telefone', 'Telefone', { t: 'tel' }), f('cargo', 'Cargo', { col: true }), f('departamento', 'Departamento', { col: true }),
    f('admissao', 'Admissão', { t: 'date' }), f('status', 'Status', { op: ['Ativo', 'Inativo'], col: true })] } },
  { path: 'presenca', component: ListaPresenca },
  ...futuras.map((titulo, i) => ({ path: `futuro-${i}`, component: Futuro, data: { titulo } })),
  { path: '**', redirectTo: '' }
];
