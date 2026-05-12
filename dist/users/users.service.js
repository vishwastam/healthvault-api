"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const store_1 = require("../common/store");
let UsersService = class UsersService {
    createProfile(user, dto) {
        const existing = store_1.db.findMembersByUser(user.userId).find((m) => m.isPrimary);
        if (existing) {
            existing.name = dto.name;
            if (dto.dob)
                existing.dob = dto.dob;
            if (dto.gender)
                existing.gender = dto.gender;
            return { userId: user.userId, memberId: existing.memberId, name: existing.name };
        }
        const memberId = (0, uuid_1.v4)();
        store_1.db.familyMembers.set(memberId, {
            memberId, userId: user.userId,
            name: dto.name, dob: dto.dob, gender: dto.gender,
            isPrimary: true, createdAt: new Date(),
        });
        return { userId: user.userId, memberId, name: dto.name };
    }
    getMembers(userId) {
        return store_1.db.findMembersByUser(userId).map(({ memberId, name, dob, gender, isPrimary, createdAt }) => ({
            memberId, name, dob, gender, isPrimary, createdAt,
        }));
    }
    addMember(user, dto) {
        const memberId = (0, uuid_1.v4)();
        store_1.db.familyMembers.set(memberId, {
            memberId, userId: user.userId,
            name: dto.name, dob: dto.dob, gender: dto.gender,
            isPrimary: false, createdAt: new Date(),
        });
        return { memberId, name: dto.name };
    }
    assertMemberOwnership(userId, memberId) {
        const member = store_1.db.familyMembers.get(memberId);
        if (!member)
            throw new common_1.NotFoundException('Member not found');
        if (member.userId !== userId)
            throw new common_1.ForbiddenException('Access denied');
        return member;
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)()
], UsersService);
//# sourceMappingURL=users.service.js.map