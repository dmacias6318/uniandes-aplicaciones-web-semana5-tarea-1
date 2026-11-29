import { Routes } from '@angular/router';
import { Clientes } from './views/clientes/clientes';
import { NuevoCliente } from './views/clientes/nuevo-cliente/nuevo-cliente';
import { Login } from './views/login/login';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
    { path: 'login', component: Login },
    { path: '', component: Clientes, pathMatch: 'full', canActivate: [authGuard] },
    { path: 'nuevo-cliente', component: NuevoCliente, canActivate: [authGuard] },
    { path: 'editar-cliente/:id', component: NuevoCliente, canActivate: [authGuard] },
    { path: '**', redirectTo: '' }
];
