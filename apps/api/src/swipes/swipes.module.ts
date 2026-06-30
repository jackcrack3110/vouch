import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { SwipesService } from './swipes.service';
import { SwipesController } from './swipes.controller';
import { LikesController } from './likes.controller';

@Module({
  imports: [AuthModule],
  providers: [SwipesService],
  controllers: [SwipesController, LikesController],
})
export class SwipesModule {}
