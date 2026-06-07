import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationsService } from '../notifications/notifications.service';
import { EventsGateway } from '../events/events.gateway';

@Injectable()
export class LedgerListener {
  private readonly logger = new Logger(LedgerListener.name);

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly eventsGateway: EventsGateway,
  ) {}

  @OnEvent('transaction.success')
  async handleTransactionSuccess(payload: { event: string; transaction: any }) {
    const { event, transaction } = payload;
    const cleanTransaction = {
      ...transaction,
      amount: Number(transaction.amount),
      fee: Number(transaction.fee),
    };

    // Broadcast update to all connected administrators
    this.eventsGateway.server.to('admins').emit('admin_ledger_update', {
      event,
      transaction: cleanTransaction,
    });

    // 1. Notify Receiver (User Alert)
    if (transaction.receiverUsername && transaction.receiverUsername !== 'EXTERNAL_BANK') {
      await this.notificationsService.enqueueUserAlert(
        transaction.receiverUsername,
        'PAYMENT_RECEIVED',
        `You received ${cleanTransaction.amount.toFixed(2)} Mulla!`,
        cleanTransaction,
      );
    }

    // 2. Notify Sender (User Alert)
    if (
      transaction.senderUsername &&
      transaction.senderUsername !== 'SYSTEM_MINT' &&
      transaction.senderUsername !== 'CENTRAL_RESERVE'
    ) {
      await this.notificationsService.enqueueUserAlert(
        transaction.senderUsername,
        'PAYMENT_SENT',
        `Successfully processed ${event.toLowerCase()} of ${cleanTransaction.amount.toFixed(2)} Mulla`,
        cleanTransaction,
      );
    }

    // 3. Process Business Checkout / Streamer Alert Integrations
    if (transaction.metadata) {
      try {
        const metadata = JSON.parse(transaction.metadata);
        
        // Dispatch to Merchant Ecommerce Integration
        if (metadata.merchantId) {
          await this.notificationsService.enqueueMerchantAlert(
            metadata.merchantId,
            'MERCHANT_PAYMENT_SUCCESS',
            {
              transactionId: transaction.id,
              refNumber: transaction.refNumber,
              amount: cleanTransaction.amount,
              senderUsername: transaction.senderUsername,
              webhookUrl: metadata.webhookUrl,
              orderId: metadata.orderId,
            },
          );
        }

        // Dispatch to Streamer Overlay Alerts (Donation screen widget alerts)
        if (metadata.streamerUsername) {
          await this.notificationsService.enqueueStreamerAlert(
            metadata.streamerUsername,
            'STREAMER_DONATION',
            transaction.senderUsername,
            cleanTransaction.amount,
            transaction.note || '',
          );
        }
      } catch (err: any) {
        this.logger.error(`Failed to parse transaction metadata: ${err.message}`);
      }
    }
  }

  @OnEvent('transaction.failed')
  async handleTransactionFailed(payload: { event: string; transaction: any }) {
    const { event, transaction } = payload;
    this.logger.warn(`Received failed event for ${event}: ${transaction.id}`);

    const cleanTransaction = {
      ...transaction,
      amount: Number(transaction.amount),
      fee: Number(transaction.fee),
    };

    // Broadcast failure update to all connected administrators
    this.eventsGateway.server.to('admins').emit('admin_ledger_update', {
      event,
      transaction: cleanTransaction,
    });

    if (transaction.senderUsername && transaction.senderUsername !== 'SYSTEM_MINT') {
      await this.notificationsService.enqueueUserAlert(
        transaction.senderUsername,
        'TRANSACTION_FAILED',
        transaction.note || `Transaction of type ${event} failed.`,
        cleanTransaction,
      );
    }
  }
}
