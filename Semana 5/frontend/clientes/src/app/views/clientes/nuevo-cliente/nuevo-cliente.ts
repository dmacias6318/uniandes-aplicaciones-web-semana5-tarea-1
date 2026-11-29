import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { ICliente } from '../../../interfases/icliente';
import { Cliente } from '../../../services/cliente';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-nuevo-cliente',
  styleUrl: './nuevo-cliente.css',
  templateUrl: './nuevo-cliente.html',
})
export class NuevoCliente implements OnInit {

  frmClientes:FormGroup;
  id: number = 0;

  constructor(private fb:FormBuilder, private readonly _clienteServicio:Cliente, 
    private readonly router:Router, private readonly parametros:ActivatedRoute, 
    private readonly _cdr: ChangeDetectorRef
  ){
    this.frmClientes = fb.group({
      nombre:['', Validators.required],
      apellido:['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      telefono:['', Validators.required]
    })
  }

  ngOnInit(): void {
    this.id = Number(this.parametros.snapshot.paramMap.get('id'))
    if (this.id <= 0) {
      return
    }
    this._clienteServicio.uno(this.id).subscribe({
      next: cliente =>{
        if(cliente){
          this.frmClientes.patchValue(cliente)
          this._cdr.detectChanges()
        }
      },
      error: error =>{
        console.log(error)
        Swal.fire({
          title: 'Error',
          text: 'Ocurrio un error al cargar la informacion.',
          icon: 'error'
        })
      }
    })
  }

  grabar(){
    if(this.frmClientes.invalid){
      this.frmClientes.markAllAsTouched()
      return
    }
    const cliente:ICliente = this.frmClientes.value
    cliente.id = this.id || undefined

    const operacion = this.id > 0
      ? this._clienteServicio.editar(cliente)
      : this._clienteServicio.insertar(cliente)

    operacion.subscribe(
      {
        next : () =>{
          Swal.fire({
            title: 'Guardado',
            text: this.id > 0 ? 'El cliente se actualizo con exito.' : 'El cliente se guardo con exito.',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
          }).then(() => {
            this.frmClientes.reset();
            this.router.navigate(['/'])
          })
        },
        error: error =>{
          console.log(error)
          Swal.fire({
            title: 'Error',
            text: 'Ocurrio un error al guardar.',
            icon: 'error'
          })
        }
      }
    );
  }


}
