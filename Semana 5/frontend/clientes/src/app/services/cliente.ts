import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { ICliente } from '../interfases/icliente';

@Service()
export class Cliente {

    ruta:string = 'http://localhost/sexto/semana%205/backend/api.php';

    private readonly _http = inject(HttpClient)

    todos():Observable<ICliente[]>{
        return this._http.get<ICliente[]>(this.ruta, { withCredentials: true })
    }
    uno(id:number):Observable<ICliente>{
        return this._http.get<ICliente>(`${this.ruta}?id=${id}`, { withCredentials: true })
    }
    insertar(cliente:ICliente):Observable<ICliente>{
        return this._http.post<ICliente>(this.ruta, cliente, { withCredentials: true })
    }
    editar(cliente:ICliente):Observable<ICliente>{
        return this._http.put<ICliente>(`${this.ruta}?id=${cliente.id}`, cliente, { withCredentials: true })
    }
    eliminar(id:number):Observable<void>{
        return this._http.delete<void>(`${this.ruta}?id=${id}`, { withCredentials: true })
    }

}
