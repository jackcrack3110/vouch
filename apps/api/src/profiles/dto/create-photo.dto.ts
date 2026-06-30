import { IsInt, IsString, Min } from 'class-validator';

/**
 * Stores photo metadata (R2 object key/URL). The actual presigned R2 upload
 * flow lands in Sprint 2 (verification + discovery). For now the client
 * provides the stored object reference.
 */
export class CreatePhotoDto {
  @IsString()
  url!: string;

  @IsInt()
  @Min(0)
  position!: number;
}
