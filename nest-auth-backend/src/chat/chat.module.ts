import { Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { MessagesModule } from '../messages/messages.module';
import { DirectMessagesModule } from '../direct-messages/direct-messages.module';

@Module({
  imports: [MessagesModule, DirectMessagesModule],
  providers: [ChatGateway],
})
export class ChatModule {}
