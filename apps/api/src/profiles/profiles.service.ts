import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@vouch/database';
import { AGE } from '@vouch/shared';
import { UpsertProfileDto } from './dto/upsert-profile.dto';
import { UpsertPreferencesDto } from './dto/upsert-preferences.dto';
import { PutPromptsDto } from './dto/put-prompts.dto';
import { CreatePhotoDto } from './dto/create-photo.dto';

/** Whole years between dob and now. */
function ageFrom(dob: Date, now = new Date()): number {
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
}

@Injectable()
export class ProfilesService {
  getProfile(userId: string) {
    return prisma.profile.findUnique({ where: { userId } });
  }

  async upsertProfile(userId: string, dto: UpsertProfileDto) {
    const dob = new Date(dto.dob);
    if (Number.isNaN(dob.getTime())) throw new BadRequestException('Invalid date of birth');

    const age = ageFrom(dob);
    if (age < AGE.MIN || age > AGE.MAX) {
      throw new BadRequestException(`Age must be between ${AGE.MIN} and ${AGE.MAX}`);
    }

    const data = {
      displayName: dto.displayName,
      dob,
      gender: dto.gender,
      intent: dto.intent,
      bio: dto.bio ?? null,
      religion: dto.religion ?? null,
      community: dto.community ?? null,
      languages: dto.languages ?? [],
      city: dto.city ?? null,
      lat: dto.lat ?? null,
      lng: dto.lng ?? null,
      heightCm: dto.heightCm ?? null,
    };

    return prisma.profile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }

  getPreferences(userId: string) {
    return prisma.preference.findUnique({ where: { userId } });
  }

  upsertPreferences(userId: string, dto: UpsertPreferencesDto) {
    if (dto.ageMin > dto.ageMax) {
      throw new BadRequestException('ageMin cannot exceed ageMax');
    }
    const data = {
      ageMin: dto.ageMin,
      ageMax: dto.ageMax,
      distanceKm: dto.distanceKm,
      genderPref: dto.genderPref,
      religionFilter: dto.religionFilter ?? [],
      communityFilter: dto.communityFilter ?? [],
      languageFilter: dto.languageFilter ?? [],
    };
    return prisma.preference.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }

  listPrompts(userId: string) {
    return prisma.prompt.findMany({ where: { userId }, orderBy: { position: 'asc' } });
  }

  /** Replace the user's prompt set atomically. */
  async replacePrompts(userId: string, dto: PutPromptsDto) {
    await prisma.$transaction([
      prisma.prompt.deleteMany({ where: { userId } }),
      prisma.prompt.createMany({
        data: dto.prompts.map((p) => ({
          userId,
          promptKey: p.promptKey,
          answer: p.answer,
          position: p.position,
        })),
      }),
    ]);
    return this.listPrompts(userId);
  }

  listPhotos(userId: string) {
    return prisma.photo.findMany({ where: { userId }, orderBy: { position: 'asc' } });
  }

  addPhoto(userId: string, dto: CreatePhotoDto) {
    return prisma.photo.create({
      data: { userId, url: dto.url, position: dto.position },
    });
  }

  async deletePhoto(userId: string, photoId: string) {
    const photo = await prisma.photo.findUnique({ where: { id: photoId } });
    if (!photo || photo.userId !== userId) throw new NotFoundException('Photo not found');
    await prisma.photo.delete({ where: { id: photoId } });
    return { deleted: true };
  }
}
