import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class UploadService {
  private supabase: SupabaseClient | undefined;
  private bucket: string;

  constructor(private config: ConfigService) {
    this.bucket = this.config.get<string>('SUPABASE_STORAGE_BUCKET') ?? 'sendme-uploads';
    const url = this.config.get<string>('SUPABASE_URL');
    const key = this.config.get<string>('SUPABASE_SERVICE_KEY');
    if (url && key) {
      this.supabase = createClient(url, key);
    }
  }

  private ensureClient(): void {
    if (!this.supabase) {
      throw new Error(
        'File uploads are not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY.',
      );
    }
  }

  async uploadFile(
    buffer: Buffer,
    filename: string,
    mimeType: string,
    folder: 'avatars' | 'attachments',
  ): Promise<{ url: string; path: string }> {
    const ext = filename.split('.').pop() ?? 'bin';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    this.ensureClient();
    const { error } = await this.supabase!.storage
      .from(this.bucket)
      .upload(path, buffer, { contentType: mimeType, upsert: false });

    if (error) {
      throw new BadRequestException(`Upload failed: ${error.message}`);
    }

    const { data } = this.supabase!.storage.from(this.bucket).getPublicUrl(path);
    return { url: data.publicUrl, path };
  }

  async deleteFile(path: string): Promise<void> {
    this.ensureClient();
    const { error } = await this.supabase!.storage
      .from(this.bucket)
      .remove([path]);
    if (error) {
      throw new BadRequestException(`Delete failed: ${error.message}`);
    }
  }
}
