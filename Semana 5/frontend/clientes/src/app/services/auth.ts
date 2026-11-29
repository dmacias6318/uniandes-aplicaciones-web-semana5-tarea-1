import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface ICredenciales {
  username: string;
  password: string;
}

export interface IRespuestaLogin {
  username: string;
  expiresInSeconds: number;
}

export class ErrorSesion extends Error {
  constructor(
    mensaje: string,
    public readonly estado?: number,
    public readonly retryAfterSegundos?: number
  ) {
    super(mensaje);
    this.name = 'ErrorSesion';
  }
}

@Service()
export class Auth {

  readonly apiUrl: string = 'http://localhost/sexto/semana%205/backend';

  readonly usuario = signal<string | null>(null);

  motivoRedireccion: string | null = null;

  private _requestToken: string | null = null;
  private readonly _http = inject(HttpClient);

  csrfTokenActual(): string | null {
    return this._requestToken;
  }

  async csrf(): Promise<string> {
    const respuesta = await firstValueFrom(
      this._http.get<{ requestToken: string }>(
        `${this.apiUrl}/auth.php?action=csrf`,
        { withCredentials: true }
      )
    );
    this._requestToken = respuesta.requestToken;
    return respuesta.requestToken;
  }

  async login(credenciales: ICredenciales): Promise<string> {
    try {
      await this.csrf();
      const respuesta = await firstValueFrom(
        this._http.post<IRespuestaLogin>(
          `${this.apiUrl}/auth.php?action=login`,
          credenciales,
          { withCredentials: true }
        )
      );
      await this.csrf();
      this.usuario.set(respuesta.username);
      return respuesta.username;
    } catch (error) {
      throw this._traducirError(error);
    }
  }

  async me(): Promise<string> {
    try {
      const respuesta = await firstValueFrom(
        this._http.get<{ username: string }>(
          `${this.apiUrl}/auth.php?action=me`,
          { withCredentials: true }
        )
      );
      this.usuario.set(respuesta.username);
      try {
        await this.csrf();
      } catch {
      }
      return respuesta.username;
    } catch (error) {
      this.usuario.set(null);
      throw this._traducirError(error);
    }
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(
        this._http.post<void>(
          `${this.apiUrl}/auth.php?action=logout`,
          null,
          { withCredentials: true }
        )
      );
    } finally {
      this._requestToken = null;
      this.usuario.set(null);
    }
  }

  private _traducirError(error: unknown): Error {
    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 400:
          return new ErrorSesion(
            'Solicitud incompleta o token CSRF inválido. Intenta de nuevo.',
            error.status
          );
        case 401:
          return new ErrorSesion(
            'Tu sesión no existe o expiró. Inicia sesión para continuar.',
            error.status
          );
        case 403:
          return new ErrorSesion('No tienes permiso para esta operación.', error.status);
        case 429: {
          const espera = Number(error.headers.get('Retry-After')) || 60;
          return new ErrorSesion(
            `Demasiados intentos. Espera ${espera} segundos antes de reintentar.`,
            error.status,
            espera
          );
        }
        case 503:
          return new ErrorSesion(
            'El servidor de autenticación no está configurado. Reporta el problema al operador.',
            error.status
          );
        default:
          return new ErrorSesion(
            'No se pudo conectar con el servidor de autenticación.',
            error.status ?? 0
          );
      }
    }
    return new ErrorSesion('No se pudo conectar con el servidor de autenticación.');
  }
}
