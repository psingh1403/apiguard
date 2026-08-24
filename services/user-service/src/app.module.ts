import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { UserRepository } from './repositories/user.repository';
import { AccountRepository } from './repositories/account.repository';
import { AuthService } from './services/auth.service';
import { UserService } from './services/user.service';
import { AccountService } from './services/account.service';
import { AdminUserService } from './services/admin-user.service';
import { EmailService } from './services/email.service';
import { UserEventPublisher } from './events/user-event.publisher';
import { AuthController } from './controllers/auth.controller';
import { UserController } from './controllers/user.controller';
import { AccountController } from './controllers/account.controller';
import { AdminUserController } from './controllers/admin-user.controller';
import { HealthController } from './controllers/health.controller';
import { RbacGuard } from './guards/rbac.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { httpRequestsTotal, httpRequestDurationSeconds } from '@apiguard/shared-observability';
import { Request, Response, NextFunction } from 'express';

@Module({
  imports: [DatabaseModule],
  controllers: [
    AuthController,
    UserController,
    AccountController,
    AdminUserController,
    HealthController,
  ],
  providers: [
    UserRepository,
    AccountRepository,
    AuthService,
    UserService,
    AccountService,
    AdminUserService,
    EmailService,
    UserEventPublisher,
    RbacGuard,
    JwtAuthGuard,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply((req: Request, res: Response, next: NextFunction) => {
        const start = Date.now();
        res.on('finish', () => {
          const duration = (Date.now() - start) / 1000;
          const route = req.route?.path || req.baseUrl || req.path;
          httpRequestsTotal.inc({
            service: 'user-service',
            method: req.method,
            route,
            status_code: res.statusCode.toString(),
          });
          httpRequestDurationSeconds.observe(
            {
              service: 'user-service',
              method: req.method,
              route,
              status_code: res.statusCode.toString(),
            },
            duration
          );
        });
        next();
      })
      .forRoutes('*');
  }
}
