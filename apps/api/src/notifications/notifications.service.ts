import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { EventsGateway } from '../events/events.gateway';

interface Job {
  id: string;
  name: string;
  data: any;
  attempts: number;
  maxAttempts: number;
  backoffDelay: number;
}

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private queue: Job[] = [];
  private isProcessing = false;

  constructor(private readonly eventsGateway: EventsGateway) {}

  onModuleInit() {
    this.logger.log('Memory-based Notifications Queue Initialized.');
  }

  async enqueueUserAlert(username: string, type: string, message: string, payload: any) {
    this.addJob('user_alert', { username, type, message, payload }, { attempts: 3, backoffDelay: 1000 });
  }

  async enqueueMerchantAlert(merchantId: string, type: string, payload: any) {
    this.addJob('merchant_alert', { merchantId, type, payload }, { attempts: 5, backoffDelay: 2000 });
  }

  async enqueueStreamerAlert(
    streamerUsername: string,
    type: string,
    donorName: string,
    amount: number,
    note: string,
  ) {
    this.addJob(
      'streamer_alert',
      { streamerUsername, type, donorName, amount, note },
      { attempts: 1 },
    );
  }

  private addJob(name: string, data: any, options: { attempts?: number; backoffDelay?: number } = {}) {
    const job: Job = {
      id: Math.random().toString(36).substring(7),
      name,
      data,
      attempts: 0,
      maxAttempts: options.attempts ?? 3,
      backoffDelay: options.backoffDelay ?? 1000,
    };

    this.logger.log(`[Queue] Added job ${job.name} (ID: ${job.id})`);
    this.queue.push(job);
    this.triggerProcessing();
  }

  private triggerProcessing() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    setImmediate(async () => {
      await this.processQueue();
    });
  }

  private async processQueue() {
    while (this.queue.length > 0) {
      const job = this.queue.shift();
      if (!job) continue;

      try {
        job.attempts++;
        this.logger.log(`[Queue] Processing job ${job.name} (ID: ${job.id}, Attempt ${job.attempts}/${job.maxAttempts})`);
        await this.executeJob(job);
        this.logger.log(`[Queue] Job ${job.name} completed successfully (ID: ${job.id})`);
      } catch (error: any) {
        this.logger.error(`[Queue] Job ${job.name} failed (ID: ${job.id}): ${error.message}`);

        if (job.attempts < job.maxAttempts) {
          const delay = job.backoffDelay * Math.pow(2, job.attempts - 1);
          this.logger.warn(`[Queue] Retrying job ${job.name} in ${delay}ms...`);
          setTimeout(() => {
            this.queue.push(job);
            this.triggerProcessing();
          }, delay);
        } else {
          this.logger.error(`[Queue] Job ${job.name} (ID: ${job.id}) exceeded maximum retries. Job dropped.`);
        }
      }
    }

    this.isProcessing = false;
  }

  private async executeJob(job: Job): Promise<void> {
    switch (job.name) {
      case 'user_alert':
        return this.processUserAlert(job.data);
      case 'merchant_alert':
        return this.processMerchantAlert(job.data);
      case 'streamer_alert':
        return this.processStreamerAlert(job.data);
      default:
        this.logger.warn(`[Queue] Unknown job type: ${job.name}`);
    }
  }

  private async processUserAlert(data: any): Promise<void> {
    const { username, type, message, payload } = data;
    this.eventsGateway.sendToUser(username, 'user_alert', {
      type,
      message,
      payload,
      timestamp: new Date().toISOString(),
    });
  }

  private async processMerchantAlert(data: any): Promise<void> {
    const { merchantId, type, payload } = data;

    this.eventsGateway.sendToMerchant(merchantId, 'checkout_success', {
      type,
      payload,
      timestamp: new Date().toISOString(),
    });

    const webhookUrl = payload.webhookUrl || null;
    if (webhookUrl) {
      this.logger.log(`[Queue Webhook] Dispatching POST to: ${webhookUrl}`);

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Mulla-Signature': 'mock_sha256_signature_header_value',
        },
        body: JSON.stringify({
          event: 'checkout.paid',
          merchantId,
          data: payload,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (response.status < 200 || response.status >= 300) {
        throw new Error(`Merchant webhook responded with HTTP status ${response.status}`);
      }

      this.logger.log(`[Queue Webhook] Webhook successfully delivered to ${webhookUrl}`);
    }
  }

  private async processStreamerAlert(data: any): Promise<void> {
    const { streamerUsername, type, donorName, amount, note } = data;
    this.eventsGateway.sendToStreamer(streamerUsername, 'donation_overlay', {
      type,
      donorName,
      amount,
      note,
      timestamp: new Date().toISOString(),
    });
  }
}
