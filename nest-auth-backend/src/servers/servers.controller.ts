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
import { ServersService } from './servers.service';
import { CreateServerDto } from './dto/create-server.dto';

@Controller('servers')
export class ServersController {
  constructor(private readonly serversService: ServersService) {}

  private getUserId(req: Request): string {
    const id = (req as any).user?.id;
    if (!id) throw new BadRequestException('Not authenticated');
    return id;
  }

  @Post()
  create(@Req() req: Request, @Body() dto: CreateServerDto) {
    return this.serversService.create(this.getUserId(req), dto);
  }

  @Get()
  getMyServers(@Req() req: Request) {
    return this.serversService.findUserServers(this.getUserId(req));
  }

  @Get(':id')
  getServer(@Param('id') id: string) {
    return this.serversService.findById(id);
  }

  @Get(':id/channels')
  getChannels(@Param('id') id: string) {
    return this.serversService.getChannels(id);
  }

  @Post('join/:inviteCode')
  join(@Req() req: Request, @Param('inviteCode') inviteCode: string) {
    return this.serversService.joinByInvite(this.getUserId(req), inviteCode);
  }

  @Delete(':id/leave')
  leave(@Req() req: Request, @Param('id') id: string) {
    return this.serversService.leave(id, this.getUserId(req));
  }
}
