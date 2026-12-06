import { LoggerModule } from 'nestjs-pino';
import type { Env } from './env';
import { ENV } from './config.module';

/** Structured JSON logs; pretty-printed in development. */
export const loggerModule = (service: 'api' | 'worker') =>
  LoggerModule.forRootAsync({
    inject: [ENV],
    useFactory: (env: Env) => ({
      pinoHttp: {
        level: env.LOG_LEVEL,
        base: { service },
        transport:
          env.NODE_ENV === 'development'
            ? { target: 'pino-pretty', options: { singleLine: true } }
            : undefined,
        autoLogging: { ignore: (req) => req.url === '/health' },
      },
    }),
  });
