import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Req,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { ChannelsService } from './channels.service';

@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  private getUserId(req: Request): string {
    const id = (req as any).user?.id;
    if (!id) throw new BadRequestException('Not authenticated');
    return id;
  }

  @Post('server/:serverId')
  create(
    @Req() req: Request,
    @Param('serverId') serverId: string,
    @Body() body: { name: string; type?: 'text' | 'voice' | 'announcement'; topic?: string },
  ) {
    return this.channelsService.create(
      serverId,
      this.getUserId(req),
      body.name,
      body.type,
      body.topic,
    );
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.channelsService.findById(id);
  }

  @Delete(':id')
  delete(@Req() req: Request, @Param('id') id: string) {
    return this.channelsService.delete(id, this.getUserId(req));
  }
}
