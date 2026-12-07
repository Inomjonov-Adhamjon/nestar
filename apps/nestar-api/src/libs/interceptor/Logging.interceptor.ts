
import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {

    private readonly logger: Logger = new Logger();


    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const recordTimd = Date.now();
        const requestType = context.getType<GqlContextType>();

        if (requestType === "http") {
            // Develop if needed
        } else if (requestType === "graphql") {
            // (1) print request
            const gqlContext = GqlExecutionContext.create(context);
            this.logger.log(`${this.stringify(gqlContext.getContext().req.body)}`, 'Request');

            // (2) Errors handling via GraphQl

            // (3) No Errors, giving response belov
            return next
                .handle()
                .pipe(
                    tap((context) => {
                        const responseTime = Date.now() - recordTimd
                        this.logger.log(`${this.stringify(context)}-${responseTime}ms \n\n`, 'Response')
                    }),
                );

        }
        return next.handle();
    }
    private stringify(context: ExecutionContext): string {
        return JSON.stringify(context).slice(0, 76);
    }
};
