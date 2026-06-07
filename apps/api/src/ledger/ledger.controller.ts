import { Controller, Post, Body, BadRequestException } from '@nestjs/common';
import { LedgerService, LedgerResult } from './ledger.service';

@Controller('ledger')
export class LedgerController {
  constructor(private readonly ledgerService: LedgerService) {}

  @Post('mint')
  async mint(
    @Body() body: { receiverUsername: string; amount: number; note?: string },
  ): Promise<LedgerResult> {
    const { receiverUsername, amount, note } = body;
    if (!receiverUsername || amount === undefined) {
      throw new BadRequestException('receiverUsername and amount are required');
    }
    return this.ledgerService.mintCoins(receiverUsername, amount, note);
  }

  @Post('transfer')
  async transfer(
    @Body() body: { senderUsername: string; receiverUsername: string; amount: number; note?: string },
  ): Promise<LedgerResult> {
    const { senderUsername, receiverUsername, amount, note } = body;
    if (!senderUsername || !receiverUsername || amount === undefined) {
      throw new BadRequestException('senderUsername, receiverUsername, and amount are required');
    }
    return this.ledgerService.sendMoney(senderUsername, receiverUsername, amount, note);
  }

  @Post('deposit')
  async deposit(
    @Body() body: { username: string; amount: number },
  ): Promise<LedgerResult> {
    const { username, amount } = body;
    if (!username || amount === undefined) {
      throw new BadRequestException('username and amount are required');
    }
    return this.ledgerService.depositToSavings(username, amount);
  }

  @Post('withdraw')
  async withdraw(
    @Body() body: { username: string; amount: number },
  ): Promise<LedgerResult> {
    const { username, amount } = body;
    if (!username || amount === undefined) {
      throw new BadRequestException('username and amount are required');
    }
    return this.ledgerService.withdrawFromSavings(username, amount);
  }

  @Post('interest')
  async interest(
    @Body() body: { username: string; amount: number },
  ): Promise<LedgerResult> {
    const { username, amount } = body;
    if (!username || amount === undefined) {
      throw new BadRequestException('username and amount are required');
    }
    return this.ledgerService.payoutSavingsInterest(username, amount);
  }

  @Post('cashout')
  async cashout(
    @Body() body: { username: string; amount: number; isInstant: boolean },
  ): Promise<LedgerResult> {
    const { username, amount, isInstant } = body;
    if (!username || amount === undefined || isInstant === undefined) {
      throw new BadRequestException('username, amount, and isInstant are required');
    }
    return this.ledgerService.cashOut(username, amount, isInstant);
  }
}
