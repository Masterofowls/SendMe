import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { validateEnv } from './config/env';
import { DbModule } from './db/db.module';
import { auth } from '../lib/auth';
import { UploadModule } from './upload/upload.module';
import { ProfileModule } from './profile/profile.module';
import { ServersModule } from './servers/servers.module';
import { ChannelsModule } from './channels/channels.module';
import { MessagesModule } from './messages/messages.module';
import { DirectMessagesModule } from './direct-messages/direct-messages.module';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    MulterModule.register({ storage: memoryStorage() }),
    DbModule,
    AuthModule.forRoot({ auth }),
    UploadModule,
    ProfileModule,
    ServersModule,
    ChannelsModule,
    MessagesModule,
    DirectMessagesModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
