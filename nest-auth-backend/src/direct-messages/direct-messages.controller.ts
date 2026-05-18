import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { DirectMessagesService } from './direct-messages.service';

@Controller('dm')
export class DirectMessagesController {
  constructor(private readonly dmService: DirectMessagesService) {}

  private getUserId(req: Request): string {
    const id = (req as any).user?.id;
    if (!id) throw new BadRequestException('Not authenticated');
    return id;
  }

  @Get('conversations')
  getConversations(@Req() req: Request) {
    return this.dmService.getConversations(this.getUserId(req));
  }

  @Post('conversations/:userId')
  openConversation(@Req() req: Request, @Param('userId') otherUserId: string) {
    return this.dmService.getOrCreateConversation(this.getUserId(req), otherUserId);
  }

  @Get('conversations/:id/messages')
  getMessages(@Req() req: Request, @Param('id') id: string) {
    return this.dmService.getMessages(id, this.getUserId(req));
  }

  @Post('conversations/:id/messages')
  send(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { content: string; replyToId?: string },
  ) {
    return this.dmService.send(id, this.getUserId(req), body.content, body.replyToId);
  }

  @Patch('messages/:id')
  edit(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { content: string },
  ) {
    return this.dmService.edit(id, this.getUserId(req), body.content);
  }

  @Delete('messages/:id')
  delete(@Req() req: Request, @Param('id') id: string) {
    return this.dmService.delete(id, this.getUserId(req));
  }

  @Post('messages/:id/react')
  react(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { emoji: string },
  ) {
    return this.dmService.addReaction(id, this.getUserId(req), body.emoji);
  }
}
