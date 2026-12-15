import {
  Controller,
  Delete,
  Get,
  HttpCode,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtGuard, type AuthUser } from '../auth/jwt.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SyncService } from '../sync/sync.service.js';

@ApiTags('me')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('me')
export class MeController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sync: SyncService,
  ) {}

  @Get()
  async me(@CurrentUser() user: AuthUser) {
    const found = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, email: true, locale: true },
    });
    if (!found) throw new UnauthorizedException(); // valid token for a deleted account
    return found;
  }

  /** KVKK: every row the user has, in the sync wire format. */
  @Get('export')
  export(@CurrentUser() user: AuthUser) {
    return this.sync.pull(user.id);
  }

  /** Deletes the account and, through cascades, all of its data and refresh tokens. */
  @Delete()
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser) {
    await this.prisma.user.deleteMany({ where: { id: user.id } });
  }
}
