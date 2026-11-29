import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Auth, ErrorSesion } from './auth';

describe('Auth', () => {
  let servicio: Auth;
  let httpMock: HttpTestingController;
  const api = 'http://localhost/sexto/semana%205/backend';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        Auth,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    servicio = TestBed.inject(Auth);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    try {
      httpMock.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });

  it('csrf(): guarda el requestToken en memoria y lo devuelve', async () => {
    const promesa = servicio.csrf();
    const req = httpMock.expectOne(`${api}/auth.php?action=csrf`);
    expect(req.request.withCredentials).toBe(true);
    req.flush({ requestToken: 'token-anonimo' });

    const token = await promesa;
    expect(token).toBe('token-anonimo');
    expect(servicio.csrfTokenActual()).toBe('token-anonimo');
  });

  it('login(): pide CSRF antes, renueva el token tras el login y fija el usuario', async () => {
    const promesa = servicio.login({ username: 'admin', password: 'admin123' });

    const csrf1 = httpMock.expectOne(`${api}/auth.php?action=csrf`);
    csrf1.flush({ requestToken: 'token-pre' });
    await new Promise((r) => setTimeout(r, 0));

    const login = httpMock.expectOne(`${api}/auth.php?action=login`);
    expect(login.request.withCredentials).toBe(true);
    expect(login.request.body).toEqual({ username: 'admin', password: 'admin123' });
    login.flush({ username: 'admin', expiresInSeconds: 1800 });
    await new Promise((r) => setTimeout(r, 0));

    const csrf2 = httpMock.expectOne(`${api}/auth.php?action=csrf`);
    csrf2.flush({ requestToken: 'token-post' });

    const usuario = await promesa;
    expect(usuario).toBe('admin');
    expect(servicio.csrfTokenActual()).toBe('token-post');
    expect(servicio.usuario()).toBe('admin');
  });

  it('login(): credenciales inválidas (401) lanza ErrorSesion sin dejar usuario', async () => {
    const promesa = servicio.login({ username: 'x', password: 'y' });
    httpMock.expectOne(`${api}/auth.php?action=csrf`).flush({ requestToken: 't' });
    await new Promise((r) => setTimeout(r, 0));

    httpMock.expectOne(`${api}/auth.php?action=login`)
      .flush('', { status: 401, statusText: 'Unauthorized' });

    const error = await promesa.catch((e) => e);
    expect(error).toBeInstanceOf(ErrorSesion);
    expect((error as ErrorSesion).estado).toBe(401);
    expect(servicio.usuario()).toBeNull();
  });

  it('login(): 429 respeta Retry-After y lo expone en segundos', async () => {
    const promesa = servicio.login({ username: 'admin', password: 'x' });
    httpMock.expectOne(`${api}/auth.php?action=csrf`).flush({ requestToken: 't' });
    await new Promise((r) => setTimeout(r, 0));

    httpMock.expectOne(`${api}/auth.php?action=login`).flush('', {
      status: 429,
      statusText: 'Too Many Requests',
      headers: { 'Retry-After': '60' }
    });

    const error = await promesa.catch((e) => e);
    expect(error).toBeInstanceOf(ErrorSesion);
    expect((error as ErrorSesion).estado).toBe(429);
    expect((error as ErrorSesion).retryAfterSegundos).toBe(60);
  });

  it('me(): con sesión devuelve el usuario, centraliza la señal y renueva el CSRF', async () => {
    const promesa = servicio.me();
    const req = httpMock.expectOne(`${api}/auth.php?action=me`);
    expect(req.request.withCredentials).toBe(true);
    req.flush({ username: 'admin' });

    await new Promise((r) => setTimeout(r, 0));
    httpMock.expectOne(`${api}/auth.php?action=csrf`).flush({ requestToken: 't-post-me' });

    const usuario = await promesa;
    expect(usuario).toBe('admin');
    expect(servicio.usuario()).toBe('admin');
    expect(servicio.csrfTokenActual()).toBe('t-post-me');
  });

  it('me(): sin sesión (401) limpia el usuario y lanza ErrorSesion', async () => {
    const promesa = servicio.me();
    httpMock.expectOne(`${api}/auth.php?action=me`)
      .flush('', { status: 401, statusText: 'Unauthorized' });

    const error = await promesa.catch((e) => e);
    expect(error).toBeInstanceOf(ErrorSesion);
    expect(servicio.usuario()).toBeNull();
  });

  it('logout(): siempre limpia el token y el usuario, aun si el servidor falla', async () => {
    const promesa = servicio.logout();
    const req = httpMock.expectOne(`${api}/auth.php?action=logout`);
    expect(req.request.withCredentials).toBe(true);
    req.flush(null, { status: 204, statusText: 'No Content' });

    await promesa;
    expect(servicio.csrfTokenActual()).toBeNull();
    expect(servicio.usuario()).toBeNull();
  });
});
