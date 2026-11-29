import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Cliente } from '../../services/cliente';
import { ICliente } from '../../interfases/icliente';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';

@Component({
  imports: [RouterLink],
  selector: 'app-clientes',
  styleUrl: './clientes.css',
  templateUrl: './clientes.html',
})
export class Clientes implements OnInit {

  listaClientes:ICliente[] = []
  mensajeEstado:string | null = null
  cargando = true

  constructor(
    private _clienteServicio:Cliente,
    private _cdr:ChangeDetectorRef

  ){}

  ngOnInit(): void {
    this.cargarLista()
  }

  cargarLista(){
    this.cargando = true
    this.mensajeEstado = null
    this._clienteServicio.todos().subscribe(
      {
        next: datos =>{
          this.listaClientes = datos
          this.cargando = false
          this._cdr.detectChanges()
        },
        error: error =>{
          console.log(error)
          this.cargando = false
          this.mensajeEstado = 'No se pudo cargar la lista de clientes. Verifica que el backend esté en ejecución.'
          this._cdr.detectChanges()
        }
      }
    )
  }

  async eliminar(cliente:ICliente){
    if(!cliente.id){
      return
    }
    const resultado = await Swal.fire({
      title: `¿Eliminar a ${cliente.nombre} ${cliente.apellido}?`,
      text: 'Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d'
    })

    if(!resultado.isConfirmed){
      return
    }

    this._clienteServicio.eliminar(cliente.id).subscribe(
      {
        next: () =>{
          Swal.fire({
            title: 'Eliminado',
            text: 'El cliente fue eliminado.',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
          })
          this.cargarLista()
        },
        error: error =>{
          console.log(error)
          Swal.fire({
            title: 'Error',
            text: 'Ocurrio un error al eliminar.',
            icon: 'error'
          })
        }
      }
    )
  }


}
