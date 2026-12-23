import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { FIREBASE_ADMIN_AUTH } from './firebase-admin.constants';
import { firebaseAdminProvider } from './firebase-admin.provider';

@Global()
@Module({
  controllers: [AuthController],
  providers: [firebaseAdminProvider, AuthService],
  exports: [FIREBASE_ADMIN_AUTH],
})
export class AuthModule {}
