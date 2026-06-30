import { IsIn } from 'class-validator';

export class PresignDto {
  @IsIn(['photo', 'selfie'])
  kind!: 'photo' | 'selfie';

  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  contentType!: string;
}
