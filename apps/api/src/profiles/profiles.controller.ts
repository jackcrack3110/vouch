import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.type';
import { ProfilesService } from './profiles.service';
import { UpsertProfileDto } from './dto/upsert-profile.dto';
import { UpsertPreferencesDto } from './dto/upsert-preferences.dto';
import { PutPromptsDto } from './dto/put-prompts.dto';
import { CreatePhotoDto } from './dto/create-photo.dto';

@Controller('me')
@UseGuards(AuthGuard)
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Get('profile')
  getProfile(@CurrentUser() user: AuthUser) {
    return this.profiles.getProfile(user.id);
  }

  @Put('profile')
  upsertProfile(@CurrentUser() user: AuthUser, @Body() dto: UpsertProfileDto) {
    return this.profiles.upsertProfile(user.id, dto);
  }

  @Get('preferences')
  getPreferences(@CurrentUser() user: AuthUser) {
    return this.profiles.getPreferences(user.id);
  }

  @Put('preferences')
  upsertPreferences(@CurrentUser() user: AuthUser, @Body() dto: UpsertPreferencesDto) {
    return this.profiles.upsertPreferences(user.id, dto);
  }

  @Get('prompts')
  listPrompts(@CurrentUser() user: AuthUser) {
    return this.profiles.listPrompts(user.id);
  }

  @Put('prompts')
  replacePrompts(@CurrentUser() user: AuthUser, @Body() dto: PutPromptsDto) {
    return this.profiles.replacePrompts(user.id, dto);
  }

  @Get('photos')
  listPhotos(@CurrentUser() user: AuthUser) {
    return this.profiles.listPhotos(user.id);
  }

  @Post('photos')
  addPhoto(@CurrentUser() user: AuthUser, @Body() dto: CreatePhotoDto) {
    return this.profiles.addPhoto(user.id, dto);
  }

  @Delete('photos/:id')
  deletePhoto(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.profiles.deletePhoto(user.id, id);
  }
}
