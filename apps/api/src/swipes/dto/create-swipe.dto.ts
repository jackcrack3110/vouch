import { IsEnum, IsUUID } from 'class-validator';
import { SwipeAction } from '@vouch/database';

export class CreateSwipeDto {
  @IsUUID()
  targetId!: string;

  @IsEnum(SwipeAction)
  action!: SwipeAction;
}
