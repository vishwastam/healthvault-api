import { UsersService } from './users.service';
import { CreateProfileDto, AddFamilyMemberDto } from './users.dto';
import type { User } from '../common/store';
export declare class UsersController {
    private usersService;
    constructor(usersService: UsersService);
    createProfile(user: User, dto: CreateProfileDto): {
        userId: string;
        memberId: string;
        name: string;
    };
    getMembers(user: User): {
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
}
