import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { StorageService } from '../storage/storage.service';
import { PresignDto } from './dto/presign.dto';

@Controller('uploads')
@UseGuards(AuthGuard)
export class UploadsController {
  constructor(private readonly storage: StorageService) {}

  /**
   * Returns a short-lived presigned PUT url. The client uploads the file
   * directly to R2, then references the returned `key` (photos) or submits it
   * for verification (selfies).
   */
  @Post('presign')
  async presign(@CurrentUser() user: AuthUser, @Body() dto: PresignDto) {
    const key = this.storage.buildKey(dto.kind, user.id, dto.contentType);
    const uploadUrl = await this.storage.presignPut(key, dto.contentType);
    return {
      key,
      uploadUrl,
      publicUrl: dto.kind === 'photo' ? this.storage.publicUrl(key) : null,
    };
  }
}
