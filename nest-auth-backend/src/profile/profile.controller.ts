import {
  Controller,
  Get,
  Patch,
  Body,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ProfileService } from './profile.service';
import { UploadService } from '../upload/upload.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import type { Request } from 'express';

@Controller('profile')
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly uploadService: UploadService,
  ) {}

  /** GET /profile/me — get own profile (needs session) */
  @Get('me')
  async getMe(@Req() req: Request) {
    const userId = (req as any).user?.id;
    if (!userId) throw new BadRequestException('Not authenticated');
    return this.profileService.getOrCreate(userId);
  }

  /** PATCH /profile/me — update own profile */
  @Patch('me')
  async updateMe(
    @Req() req: Request,
    @Body() dto: UpdateProfileDto,
  ) {
    const userId = (req as any).user?.id;
    if (!userId) throw new BadRequestException('Not authenticated');
    return this.profileService.update(userId, dto);
  }

  /** POST /profile/me/avatar — upload avatar */
  @Post('me/avatar')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAvatar(
    @Req() req: Request,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const userId = (req as any).user?.id;
    if (!userId) throw new BadRequestException('Not authenticated');
    if (!file) throw new BadRequestException('No file');

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('File too large');
    }

    const { url } = await this.uploadService.uploadFile(
      file.buffer,
      file.originalname,
      file.mimetype,
      'avatars',
    );
    return this.profileService.updateAvatar(userId, url);
  }

  /** GET /profile/:username — public profile */
  @Get(':username')
  async getByUsername(@Param('username') username: string) {
    return this.profileService.getByUsername(username);
  }
}
