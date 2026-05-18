import {
  IsOptional,
  IsString,
  MaxLength,
  Matches,
  IsEnum,
} from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(32)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Username may only contain letters, numbers, and underscores',
  })
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  displayName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(190)
  bio?: string;

  @IsOptional()
  @IsEnum(['online', 'idle', 'dnd', 'offline'])
  status?: 'online' | 'idle' | 'dnd' | 'offline';

  @IsOptional()
  @IsString()
  @MaxLength(128)
  customStatus?: string;

  @IsOptional()
  @IsEnum(['dark', 'light', 'amoled'])
  theme?: string;

  @IsOptional()
  @IsString()
  @MaxLength(7)
  accentColor?: string;

  @IsOptional()
  @IsString()
  locale?: string;
}
