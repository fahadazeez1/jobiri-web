import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, throwError } from 'rxjs';
import { ConstantExtension } from '../constants/constant-extension';

/** Set this on a request when the page shows the problem itself, or when a failure does not matter. */
export const SILENT = new HttpContextToken<boolean>(() => false);

/** The backend explains every refusal in "detail". No detail means that it did not answer. */
export const errorText = (error: unknown): string => {
  const detail: unknown = error instanceof HttpErrorResponse ? (error.error as { detail?: unknown } | null)?.detail : null;
  return typeof detail === 'string' ? detail : ConstantExtension.SERVER_DOWN;
};

export const apiErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const message = inject(NzMessageService);
  return next(request).pipe(
    catchError((error: unknown) => {
      if (!request.context.get(SILENT)) {
        message.error(errorText(error));
      }
      return throwError(() => error);
    }),
  );
};
