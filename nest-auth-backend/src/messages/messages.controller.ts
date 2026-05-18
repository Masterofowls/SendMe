import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { MessagesService } from './messages.service';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  private getUserId(req: Request): string {
    const id = (req as any).user?.id;
    if (!id) throw new BadRequestException('Not authenticated');
    return id;
  }

  @Get('channel/:channelId')
  getMessages(
    @Param('channelId') channelId: string,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
  ) {
    return this.messagesService.getChannelMessages(
      channelId,
      limit ? parseInt(limit, 10) : 50,
      before,
    );
  }

  @Post('channel/:channelId')
  send(
    @Req() req: Request,
    @Param('channelId') channelId: string,
    @Body()
    body: {
      content: string;
      replyToId?: string;
      mentionedUserIds?: string[];
    },
  ) {
    return this.messagesService.send(
      channelId,
      this.getUserId(req),
      body.content,
      body.replyToId,
      undefined,
      body.mentionedUserIds,
    );
  }

  @Patch(':id')
  edit(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { content: string },
  ) {
    return this.messagesService.edit(id, this.getUserId(req), body.content);
  }

  @Delete(':id')
  delete(@Req() req: Request, @Param('id') id: string) {
    return this.messagesService.delete(id, this.getUserId(req));
  }

  @Post(':id/react')
  react(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { emoji: string },
  ) {
    return this.messagesService.addReaction(id, this.getUserId(req), body.emoji);
  }

  @Get(':id/reactions')
  reactions(@Param('id') id: string) {
    return this.messagesService.getReactions(id);
  }

  @Post(':id/pin')
  pin(@Req() req: Request, @Param('id') id: string) {
    return this.messagesService.pin(id, this.getUserId(req));
  }
}
