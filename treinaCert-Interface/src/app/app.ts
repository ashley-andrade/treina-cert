import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { futuras } from './app.routes';
@Component({ selector: 'app-root', imports: [RouterOutlet, RouterLink, RouterLinkActive], template: `
<aside class="no-print">
  <b>TreinaCert</b>
  <nav>
    @for (m of menu; track m[0]) {<a [routerLink]="m[0]" routerLinkActive="on" [routerLinkActiveOptions]="{exact:true}">{{m[1]}}</a>}
    
  </nav>
</aside>
<div class="main"><div class="top no-print"><span>Empresa Demonstração</span><span>Administrador</span></div><main><router-outlet/></main></div>` })
export class App { menu = [['/', 'Visão geral'], ['/treinamentos', 'Treinamentos'], ['/presenca', 'Lista de presença'], ['/colaboradores', 'Colaboradores']]; futuras = futuras; }
