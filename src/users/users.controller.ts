import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UsersService } from './users.service';
import { CreateProfileDto, AddFamilyMemberDto } from './users.dto';
import type { User } from '../common/store';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Post('profile')
  createProfile(@CurrentUser() user: User, @Body() dto: CreateProfileDto) {
    return this.usersService.createProfile(user, dto);
  }

  @Get('members')
  getMembers(@CurrentUser() user: User) {
    return this.usersService.getMembers(user.userId);
  }

  @Post('members')
  addMember(@CurrentUser() user: User, @Body() dto: AddFamilyMemberDto) {
    return this.usersService.addMember(user, dto);
  }
}
