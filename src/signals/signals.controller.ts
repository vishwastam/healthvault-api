import { Controller, Get, Post, Param, UseGuards, ForbiddenException } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { SignalsService } from './signals.service';
import type { User } from '../common/store';
import { db } from '../common/store';

@Controller('signals')
@UseGuards(JwtAuthGuard)
export class SignalsController {
  constructor(private readonly svc: SignalsService) {}

  @Get('insurer/population')
  getPopulation() {
    return this.svc.getPopulationSummary();
  }

  @Get(':userId/:memberId')
  getSignals(
    @CurrentUser() user: User,
    @Param('userId') userId: string,
    @Param('memberId') memberId: string,
  ) {
    if (user.userId !== userId) throw new ForbiddenException('Access denied');
    return this.svc.getSignalsForMember(memberId);
  }

  @Get(':userId/:memberId/summary')
  getSummary(
    @CurrentUser() user: User,
    @Param('userId') userId: string,
    @Param('memberId') memberId: string,
  ) {
    if (user.userId !== userId) throw new ForbiddenException('Access denied');
    return this.svc.getSummary(memberId);
  }

  @Post(':userId/:memberId/:signalId/acknowledge')
  acknowledge(
    @CurrentUser() user: User,
    @Param('userId') userId: string,
    @Param('signalId') signalId: string,
  ) {
    if (user.userId !== userId) throw new ForbiddenException('Access denied');
    return this.svc.acknowledge(signalId);
  }

  @Post(':userId/recompute')
  recompute(
    @CurrentUser() user: User,
    @Param('userId') userId: string,
  ) {
    if (user.userId !== userId) throw new ForbiddenException('Access denied');
    // Recompute signals for ALL members belonging to this user
    const members = db.findMembersByUser(userId);
    const results = members.map(member => {
      const age = member.dob
        ? Math.floor((Date.now() - new Date(member.dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
        : 35;
      return {
        memberId: member.memberId,
        memberName: member.name,
        signals: this.svc.computeForMember(userId, member.memberId, member.gender ?? 'Male', age),
      };
    });
    return results;
  }
}
