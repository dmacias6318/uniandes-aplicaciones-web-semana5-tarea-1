import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import Swal from 'sweetalert2';
import { Auth } from '../../services/auth';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {

  readonly auth = inject(Auth);
  private readonly router = inject(Router);

  async cerrarSesion(): Promise<void> {
    const resultado = await Swal.fire({
      title: '¿Cerrar sesión?',
      text: 'Tu sesión actual terminará y volverás a la pantalla de inicio de sesión.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, cerrar sesión',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d'
    });

    if (!resultado.isConfirmed) {
      return;
    }

    try {
      await this.auth.logout();
    } catch {
    }
    await this.router.navigate(['/login']);
  }
}
