import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Auth } from './auth';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const token = auth.csrfTokenActual();
  const esMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  const esBackendNet = req.url.startsWith(auth.apiUrl);

  if (token && esMutation && esBackendNet) {
    req = req.clone({ setHeaders: { 'X-XSRF-TOKEN': token } });
  }

  return next(req);
};
