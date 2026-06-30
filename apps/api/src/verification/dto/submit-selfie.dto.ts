import { IsString, Matches } from 'class-validator';

export class SubmitSelfieDto {
  /** R2 object key returned by /uploads/presign (kind=selfie). */
  @IsString()
  @Matches(/^selfies\//, { message: 'key must be a selfie upload' })
  key!: string;
}
