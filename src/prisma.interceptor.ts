import {
  CallHandler,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  NestInterceptor,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Observable, catchError } from 'rxjs';
import { ERR_TYPES } from '../lib/constants';

@Injectable()
export class PrismaInterceptor implements NestInterceptor {
  constructor() {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      catchError(async (error) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          console.error(error);
          throw new InternalServerErrorException({
            type: ERR_TYPES.prisma_err,
            message: error.meta.cause,
          });
        }
        throw error;
      }),
    );
  }
}
