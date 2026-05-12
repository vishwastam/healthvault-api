import { Injectable, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { db, User } from '../common/store';
import { CreateProfileDto, AddFamilyMemberDto } from './users.dto';

@Injectable()
export class UsersService {
  createProfile(user: User, dto: CreateProfileDto) {
    // Idempotent: if primary member already exists, return it
    const existing = db.findMembersByUser(user.userId).find((m) => m.isPrimary);
    if (existing) {
      existing.name = dto.name;
      if (dto.dob) existing.dob = dto.dob;
      if (dto.gender) existing.gender = dto.gender;
      return { userId: user.userId, memberId: existing.memberId, name: existing.name };
    }

    const memberId = uuidv4();
    db.familyMembers.set(memberId, {
      memberId, userId: user.userId,
      name: dto.name, dob: dto.dob, gender: dto.gender,
      isPrimary: true, createdAt: new Date(),
    });

    return { userId: user.userId, memberId, name: dto.name };
  }

  getMembers(userId: string) {
    return db.findMembersByUser(userId).map(({ memberId, name, dob, gender, isPrimary, createdAt }) => ({
      memberId, name, dob, gender, isPrimary, createdAt,
    }));
  }

  addMember(user: User, dto: AddFamilyMemberDto) {
    const memberId = uuidv4();
    db.familyMembers.set(memberId, {
      memberId, userId: user.userId,
      name: dto.name, dob: dto.dob, gender: dto.gender,
      isPrimary: false, createdAt: new Date(),
    });
    return { memberId, name: dto.name };
  }

  assertMemberOwnership(userId: string, memberId: string) {
    const member = db.familyMembers.get(memberId);
    if (!member) throw new NotFoundException('Member not found');
    if (member.userId !== userId) throw new ForbiddenException('Access denied');
    return member;
  }
}
