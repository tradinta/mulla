import { Controller, Get, Post, Body } from '@nestjs/common';
import { AppService } from './app.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Post('notify-transaction')
  async notifyTransaction(
    @Body() body: { status: 'SUCCESS' | 'FAILED'; event: string; transaction: any },
  ) {
    const { status, event, transaction } = body;
    if (status === 'SUCCESS') {
      this.eventEmitter.emit('transaction.success', { event, transaction });
    } else {
      this.eventEmitter.emit('transaction.failed', { event, transaction });
    }
    return { success: true };
  }
}
