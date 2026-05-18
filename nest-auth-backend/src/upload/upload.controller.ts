import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('avatar')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAvatar(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<{ url: string }> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestException('File too large (max 5 MB)');
    }

    const { url } = await this.uploadService.uploadFile(
      file.buffer,
      file.originalname,
      file.mimetype,
      'avatars',
    );
    return { url };
  }

  @Post('attachment')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAttachment(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<{ url: string; filename: string; mimeType: string; size: number }> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }
    if (file.size > 25 * 1024 * 1024) {
      throw new BadRequestException('File too large (max 25 MB)');
    }

    const { url } = await this.uploadService.uploadFile(
      file.buffer,
      file.originalname,
      file.mimetype,
      'attachments',
    );
    return {
      url,
      filename: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  }
}
