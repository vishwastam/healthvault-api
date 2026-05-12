import { User } from '../common/store';
import { CreateProfileDto, AddFamilyMemberDto } from './users.dto';
export declare class UsersService {
    createProfile(user: User, dto: CreateProfileDto): {
        userId: string;
        memberId: string;
        name: string;
    };
    getMembers(userId: string): {
        memberId: string;
        name: string;
        dob: string | undefined;
        gender: string | undefined;
        isPrimary: boolean;
        createdAt: Date;
    }[];
    addMember(user: User, dto: AddFamilyMemberDto): {
        memberId: string;
        name: string;
    };
    assertMemberOwnership(userId: string, memberId: string): import("../common/store").FamilyMember;
}
