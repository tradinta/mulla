import { Module } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { LedgerController } from './ledger.controller';
import { LedgerListener } from './ledger.listener';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [LedgerController],
  providers: [LedgerService, LedgerListener],
  exports: [LedgerService],
})
export class LedgerModule {}
