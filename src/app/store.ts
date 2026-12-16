import { Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject } from 'rxjs';

export type Row = { id: string } & Record<string, string>;
export interface Presenca { id: string; nome: string; matricula: string; departamento: string; presente: boolean; registro: string; }
export interface Lista { id: string; treinamento: Row; itens: Presenca[]; salvaEm: string; }
export interface Db { colaboradores: Row[]; treinamentos: Row[]; listas: Lista[]; }

const seed: Db = {
  colaboradores: [
    { id: 'c1', nome: 'Ana Souza', matricula: 'MT-001', email: 'ana@empresa.com', telefone: '(79) 99999-0001', cargo: 'Técnica de Segurança', departamento: 'SST', admissao: '2022-03-14', status: 'Ativo' },
    { id: 'c2', nome: 'Bruno Lima', matricula: 'MT-002', email: 'bruno@empresa.com', telefone: '(79) 99999-0002', cargo: 'Eletricista', departamento: 'Manutenção', admissao: '2021-08-02', status: 'Ativo' },
    { id: 'c3', nome: 'Carla Mendes', matricula: 'MT-003', email: 'carla@empresa.com', telefone: '(79) 99999-0003', cargo: 'Analista de RH', departamento: 'RH', admissao: '2023-01-09', status: 'Ativo' }],
  treinamentos: [
    { id: 't1', nome: 'NR-10 Segurança em Eletricidade', descricao: 'Formação básica', categoria: 'Segurança', norma: 'NR-10', data: '2026-12-10', horario: '08:00', carga: '40', instrutor: 'Marcos Reis', local: 'Sala 2', validade: '2028-12-10', status: 'Realizado' }],
  listas: []
};

/** Ponto único de acesso aos dados: troque load/commit por chamadas ao Supabase. */
@Injectable({ providedIn: 'root' })
export class Store {
  erro = '';
  private state$ = new BehaviorSubject<Db>(this.load());
  db = toSignal(this.state$, { requireSync: true });
  private load(): Db {
    try { return JSON.parse(localStorage.getItem('treinacert') ?? 'null') ?? seed; }
    catch { return seed; }
  }
  private commit(db: Db): boolean {
    try { localStorage.setItem('treinacert', JSON.stringify(db)); this.state$.next(db); return true; }
    catch { this.erro = 'Não foi possível salvar. Verifique o armazenamento do navegador.'; return false; }
  }
  save<K extends keyof Db>(key: K, item: Db[K][number]) {
    const all = this.db()[key] as { id: string }[];
    const next = all.some(x => x.id === item.id) ? all.map(x => x.id === item.id ? item : x) : [...all, item];
    return this.commit({ ...this.db(), [key]: next });
  }
  remove(key: 'colaboradores' | 'treinamentos', id: string): string {
    const usado = this.db().listas.some(l => key === 'treinamentos' ? l.treinamento.id === id : l.itens.some(i => i.id === id));
    if (usado) return 'Registro usado em lista de presença. Altere o status em vez de excluir.';
    return this.commit({ ...this.db(), [key]: this.db()[key].filter(x => x.id !== id) }) ? 'Registro excluído.' : this.erro;
  }
}
