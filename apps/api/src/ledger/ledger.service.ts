import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Decimal } from '@prisma/client/runtime/library';
import * as crypto from 'crypto';

export interface LedgerResult {
  success: boolean;
  message: string;
  txid: string;
  refNumber?: string;
  transaction?: any;
}

@Injectable()
export class LedgerService {
  private readonly logger = new Logger(LedgerService.name);

  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  private generateRef(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let ref = 'REF-';
    for (let i = 0; i < 8; i++) {
      ref += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return ref;
  }

  calculateFee(amount: number, type: string): number {
    if (type !== 'TRANSFER') return 0;
    const rawFee = amount * 0.01;
    return Math.min(Math.max(rawFee, 0.10), 10.00);
  }

  // 1. MINT COINS (Admin only)
  async mintCoins(
    receiverUsername: string,
    amount: number,
    note: string = 'Coins minted by admin',
  ): Promise<LedgerResult> {
    const txid = crypto.randomUUID();

    if (amount <= 0) {
      const failedTx = await this.prisma.transaction.create({
        data: {
          id: txid,
          type: 'MINT',
          senderUsername: 'SYSTEM_MINT',
          receiverUsername,
          amount: new Decimal(amount),
          fee: new Decimal(0),
          status: 'FAILED',
          note: 'Mint amount must be greater than zero',
          metadata: JSON.stringify({ error: 'Invalid amount' }),
        },
      });
      this.eventEmitter.emit('transaction.failed', { event: 'MINT', transaction: failedTx });
      return { success: false, message: 'Mint amount must be greater than zero', txid };
    }

    try {
      return await this.prisma.$transaction(async (tx: any) => {
        const receiver = await tx.user.findUnique({
          where: { username: receiverUsername },
        });

        if (!receiver) {
          const failedTx = await tx.transaction.create({
            data: {
              id: txid,
              type: 'MINT',
              senderUsername: 'SYSTEM_MINT',
              receiverUsername,
              amount: new Decimal(amount),
              fee: new Decimal(0),
              status: 'FAILED',
              note: `Receiver ${receiverUsername} not found`,
              metadata: JSON.stringify({ error: 'User not found' }),
            },
          });
          this.eventEmitter.emit('transaction.failed', { event: 'MINT', transaction: failedTx });
          return { success: false, message: `User @${receiverUsername} does not exist`, txid };
        }

        const refNumber = this.generateRef();

        const updatedReceiver = await tx.user.update({
          where: { username: receiverUsername },
          data: {
            balance: {
              increment: new Decimal(amount),
            },
          },
        });

        const transaction = await tx.transaction.create({
          data: {
            id: txid,
            refNumber,
            type: 'MINT',
            senderUsername: 'SYSTEM_MINT',
            receiverUsername,
            amount: new Decimal(amount),
            fee: new Decimal(0),
            status: 'SUCCESS',
            note,
            metadata: JSON.stringify({
              receiver_previous_balance: receiver.balance.toString(),
              receiver_new_balance: updatedReceiver.balance.toString(),
            }),
          },
        });

        this.eventEmitter.emit('transaction.success', { event: 'MINT', transaction });
        return {
          success: true,
          message: `Successfully minted ${amount.toFixed(2)} Mulla to @${receiverUsername}`,
          txid,
          refNumber,
          transaction,
        };
      });
    } catch (error: any) {
      this.logger.error('Minting transaction error:', error);
      return { success: false, message: error.message || 'Database transaction error', txid };
    }
  }

  // 2. SEND MONEY (Transfer between users)
  async sendMoney(
    senderUsername: string,
    receiverUsername: string,
    amount: number,
    note: string = '',
  ): Promise<LedgerResult> {
    const txid = crypto.randomUUID();
    const fee = this.calculateFee(amount, 'TRANSFER');

    if (amount <= 0) {
      const failedTx = await this.prisma.transaction.create({
        data: {
          id: txid,
          type: 'TRANSFER',
          senderUsername,
          receiverUsername,
          amount: new Decimal(amount),
          fee: new Decimal(fee),
          status: 'FAILED',
          note: 'Transfer amount must be greater than zero',
        },
      });
      this.eventEmitter.emit('transaction.failed', { event: 'TRANSFER', transaction: failedTx });
      return { success: false, message: 'Transfer amount must be greater than zero', txid };
    }

    if (senderUsername === receiverUsername) {
      const failedTx = await this.prisma.transaction.create({
        data: {
          id: txid,
          type: 'TRANSFER',
          senderUsername,
          receiverUsername,
          amount: new Decimal(amount),
          fee: new Decimal(fee),
          status: 'FAILED',
          note: 'Cannot send money to yourself',
        },
      });
      this.eventEmitter.emit('transaction.failed', { event: 'TRANSFER', transaction: failedTx });
      return { success: false, message: 'Cannot send money to yourself', txid };
    }

    try {
      return await this.prisma.$transaction(async (tx: any) => {
        const sender = await tx.user.findUnique({
          where: { username: senderUsername },
        });

        if (!sender) {
          const failedTx = await tx.transaction.create({
            data: {
              id: txid,
              type: 'TRANSFER',
              senderUsername,
              receiverUsername,
              amount: new Decimal(amount),
              fee: new Decimal(fee),
              status: 'FAILED',
              note: 'Sender account not found',
            },
          });
          this.eventEmitter.emit('transaction.failed', { event: 'TRANSFER', transaction: failedTx });
          return { success: false, message: 'Sender account not found', txid };
        }

        const receiver = await tx.user.findUnique({
          where: { username: receiverUsername },
        });

        if (!receiver) {
          const failedTx = await tx.transaction.create({
            data: {
              id: txid,
              type: 'TRANSFER',
              senderUsername,
              receiverUsername,
              amount: new Decimal(amount),
              fee: new Decimal(fee),
              status: 'FAILED',
              note: `Receiver @${receiverUsername} not found`,
            },
          });
          this.eventEmitter.emit('transaction.failed', { event: 'TRANSFER', transaction: failedTx });
          return { success: false, message: `Receiver @${receiverUsername} not found`, txid };
        }

        const totalDeduction = amount + fee;

        if (sender.balance.toNumber() < totalDeduction) {
          const failedTx = await tx.transaction.create({
            data: {
              id: txid,
              type: 'TRANSFER',
              senderUsername,
              receiverUsername,
              amount: new Decimal(amount),
              fee: new Decimal(fee),
              status: 'FAILED',
              note: `Insufficient balance (Need ${totalDeduction.toFixed(2)} including fee, but only have ${sender.balance.toFixed(2)})`,
            },
          });
          this.eventEmitter.emit('transaction.failed', { event: 'TRANSFER', transaction: failedTx });
          return { success: false, message: 'Insufficient balance', txid };
        }

        const refNumber = this.generateRef();

        const updatedSender = await tx.user.update({
          where: { username: senderUsername },
          data: {
            balance: {
              decrement: new Decimal(totalDeduction),
            },
          },
        });

        const updatedReceiver = await tx.user.update({
          where: { username: receiverUsername },
          data: {
            balance: {
              increment: new Decimal(amount),
            },
          },
        });

        const transaction = await tx.transaction.create({
          data: {
            id: txid,
            refNumber,
            type: 'TRANSFER',
            senderUsername,
            receiverUsername,
            amount: new Decimal(amount),
            fee: new Decimal(fee),
            status: 'SUCCESS',
            note,
            metadata: JSON.stringify({
              sender_previous_balance: sender.balance.toString(),
              sender_new_balance: updatedSender.balance.toString(),
              receiver_previous_balance: receiver.balance.toString(),
              receiver_new_balance: updatedReceiver.balance.toString(),
              fee_destination: 'CENTRAL_RESERVE',
            }),
          },
        });

        this.eventEmitter.emit('transaction.success', { event: 'TRANSFER', transaction });
        return {
          success: true,
          message: `Sent ${amount.toFixed(2)} Mulla to @${receiverUsername} (Fee: ${fee.toFixed(2)} Mulla)`,
          txid,
          refNumber,
          transaction,
        };
      });
    } catch (error: any) {
      this.logger.error('Transfer transaction error:', error);
      return { success: false, message: error.message || 'Database transaction error', txid };
    }
  }

  // 3. SAVINGS DEPOSIT
  async depositToSavings(username: string, amount: number): Promise<LedgerResult> {
    const txid = crypto.randomUUID();

    if (amount <= 0) {
      const failedTx = await this.prisma.transaction.create({
        data: {
          id: txid,
          type: 'SAVINGS_DEPOSIT',
          senderUsername: username,
          receiverUsername: username,
          amount: new Decimal(amount),
          fee: new Decimal(0),
          status: 'FAILED',
          note: 'Deposit amount must be greater than zero',
        },
      });
      this.eventEmitter.emit('transaction.failed', { event: 'SAVINGS_DEPOSIT', transaction: failedTx });
      return { success: false, message: 'Deposit amount must be greater than zero', txid };
    }

    try {
      return await this.prisma.$transaction(async (tx: any) => {
        const user = await tx.user.findUnique({
          where: { username },
        });

        if (!user) {
          return { success: false, message: 'User not found', txid };
        }

        if (user.balance.toNumber() < amount) {
          const failedTx = await tx.transaction.create({
            data: {
              id: txid,
              type: 'SAVINGS_DEPOSIT',
              senderUsername: username,
              receiverUsername: username,
              amount: new Decimal(amount),
              fee: new Decimal(0),
              status: 'FAILED',
              note: 'Insufficient main balance for savings deposit',
            },
          });
          this.eventEmitter.emit('transaction.failed', { event: 'SAVINGS_DEPOSIT', transaction: failedTx });
          return { success: false, message: 'Insufficient balance', txid };
        }

        const refNumber = this.generateRef();

        const updatedUser = await tx.user.update({
          where: { username },
          data: {
            balance: { decrement: new Decimal(amount) },
            savings: { increment: new Decimal(amount) },
          },
        });

        const transaction = await tx.transaction.create({
          data: {
            id: txid,
            refNumber,
            type: 'SAVINGS_DEPOSIT',
            senderUsername: username,
            receiverUsername: username,
            amount: new Decimal(amount),
            fee: new Decimal(0),
            status: 'SUCCESS',
            note: 'Deposited to savings wallet',
            metadata: JSON.stringify({
              previous_balance: user.balance.toString(),
              new_balance: updatedUser.balance.toString(),
              previous_savings: user.savings.toString(),
              new_savings: updatedUser.savings.toString(),
            }),
          },
        });

        this.eventEmitter.emit('transaction.success', { event: 'SAVINGS_DEPOSIT', transaction });
        return {
          success: true,
          message: `Deposited ${amount.toFixed(2)} Mulla to savings`,
          txid,
          refNumber,
          transaction,
        };
      });
    } catch (error: any) {
      return { success: false, message: error.message || 'Database transaction error', txid };
    }
  }

  // 4. SAVINGS WITHDRAWAL
  async withdrawFromSavings(username: string, amount: number): Promise<LedgerResult> {
    const txid = crypto.randomUUID();

    if (amount <= 0) {
      const failedTx = await this.prisma.transaction.create({
        data: {
          id: txid,
          type: 'SAVINGS_WITHDRAW',
          senderUsername: username,
          receiverUsername: username,
          amount: new Decimal(amount),
          fee: new Decimal(0),
          status: 'FAILED',
          note: 'Withdraw amount must be greater than zero',
        },
      });
      this.eventEmitter.emit('transaction.failed', { event: 'SAVINGS_WITHDRAW', transaction: failedTx });
      return { success: false, message: 'Withdraw amount must be greater than zero', txid };
    }

    try {
      return await this.prisma.$transaction(async (tx: any) => {
        const user = await tx.user.findUnique({
          where: { username },
        });

        if (!user) {
          return { success: false, message: 'User not found', txid };
        }

        if (user.savings.toNumber() < amount) {
          const failedTx = await tx.transaction.create({
            data: {
              id: txid,
              type: 'SAVINGS_WITHDRAW',
              senderUsername: username,
              receiverUsername: username,
              amount: new Decimal(amount),
              fee: new Decimal(0),
              status: 'FAILED',
              note: 'Insufficient savings balance for withdrawal',
            },
          });
          this.eventEmitter.emit('transaction.failed', { event: 'SAVINGS_WITHDRAW', transaction: failedTx });
          return { success: false, message: 'Insufficient savings balance', txid };
        }

        const refNumber = this.generateRef();

        const updatedUser = await tx.user.update({
          where: { username },
          data: {
            savings: { decrement: new Decimal(amount) },
            balance: { increment: new Decimal(amount) },
          },
        });

        const transaction = await tx.transaction.create({
          data: {
            id: txid,
            refNumber,
            type: 'SAVINGS_WITHDRAW',
            senderUsername: username,
            receiverUsername: username,
            amount: new Decimal(amount),
            fee: new Decimal(0),
            status: 'SUCCESS',
            note: 'Withdrew from savings wallet',
            metadata: JSON.stringify({
              previous_balance: user.balance.toString(),
              new_balance: updatedUser.balance.toString(),
              previous_savings: user.savings.toString(),
              new_savings: updatedUser.savings.toString(),
            }),
          },
        });

        this.eventEmitter.emit('transaction.success', { event: 'SAVINGS_WITHDRAW', transaction });
        return {
          success: true,
          message: `Withdrew ${amount.toFixed(2)} Mulla from savings`,
          txid,
          refNumber,
          transaction,
        };
      });
    } catch (error: any) {
      return { success: false, message: error.message || 'Database transaction error', txid };
    }
  }

  // 5. INTEREST PAYOUT
  async payoutSavingsInterest(username: string, amount: number): Promise<LedgerResult> {
    const txid = crypto.randomUUID();

    if (amount <= 0) {
      return { success: false, message: 'Interest amount must be positive', txid };
    }

    try {
      return await this.prisma.$transaction(async (tx: any) => {
        const user = await tx.user.findUnique({
          where: { username },
        });

        if (!user) {
          return { success: false, message: 'User not found', txid };
        }

        const refNumber = this.generateRef();

        const updatedUser = await tx.user.update({
          where: { username },
          data: {
            balance: { increment: new Decimal(amount) },
          },
        });

        const transaction = await tx.transaction.create({
          data: {
            id: txid,
            refNumber,
            type: 'INTEREST',
            senderUsername: 'CENTRAL_RESERVE',
            receiverUsername: username,
            amount: new Decimal(amount),
            fee: new Decimal(0),
            status: 'SUCCESS',
            note: 'Interest payout on savings',
            metadata: JSON.stringify({
              previous_balance: user.balance.toString(),
              new_balance: updatedUser.balance.toString(),
              savings_at_payout: user.savings.toString(),
            }),
          },
        });

        this.eventEmitter.emit('transaction.success', { event: 'INTEREST', transaction });
        return {
          success: true,
          message: `Paid ${amount.toFixed(2)} Mulla interest to @${username}`,
          txid,
          refNumber,
          transaction,
        };
      });
    } catch (error: any) {
      return { success: false, message: error.message || 'Database transaction error', txid };
    }
  }

  // 6. CASH OUT
  async cashOut(username: string, amount: number, isInstant: boolean): Promise<LedgerResult> {
    const txid = crypto.randomUUID();
    const fee = isInstant ? amount * 0.015 : 0;
    const totalDeduction = amount + fee;

    if (amount <= 0) {
      const failedTx = await this.prisma.transaction.create({
        data: {
          id: txid,
          type: 'CASH_OUT',
          senderUsername: username,
          receiverUsername: 'EXTERNAL_BANK',
          amount: new Decimal(amount),
          fee: new Decimal(fee),
          status: 'FAILED',
          note: 'Cash out amount must be greater than zero',
        },
      });
      this.eventEmitter.emit('transaction.failed', { event: 'CASH_OUT', transaction: failedTx });
      return { success: false, message: 'Cash out amount must be greater than zero', txid };
    }

    try {
      return await this.prisma.$transaction(async (tx: any) => {
        const user = await tx.user.findUnique({
          where: { username },
        });

        if (!user) {
          return { success: false, message: 'User not found', txid };
        }

        if (user.balance.toNumber() < totalDeduction) {
          const failedTx = await tx.transaction.create({
            data: {
              id: txid,
              type: 'CASH_OUT',
              senderUsername: username,
              receiverUsername: 'EXTERNAL_BANK',
              amount: new Decimal(amount),
              fee: new Decimal(fee),
              status: 'FAILED',
              note: `Insufficient balance (Need ${totalDeduction.toFixed(2)} including fee, but only have ${user.balance.toFixed(2)})`,
            },
          });
          this.eventEmitter.emit('transaction.failed', { event: 'CASH_OUT', transaction: failedTx });
          return { success: false, message: 'Insufficient balance', txid };
        }

        const refNumber = this.generateRef();

        const updatedUser = await tx.user.update({
          where: { username },
          data: {
            balance: { decrement: new Decimal(totalDeduction) },
          },
        });

        const transaction = await tx.transaction.create({
          data: {
            id: txid,
            refNumber,
            type: 'CASH_OUT',
            senderUsername: username,
            receiverUsername: 'EXTERNAL_BANK',
            amount: new Decimal(amount),
            fee: new Decimal(fee),
            status: 'SUCCESS',
            note: `Cash out to bank ${isInstant ? '(Instant)' : '(Standard)'}`,
            metadata: JSON.stringify({
              previous_balance: user.balance.toString(),
              new_balance: updatedUser.balance.toString(),
              fee_destination: 'CENTRAL_RESERVE',
            }),
          },
        });

        this.eventEmitter.emit('transaction.success', { event: 'CASH_OUT', transaction });
        return {
          success: true,
          message: `Withdrew ${amount.toFixed(2)} Mulla to bank (Fee: ${fee.toFixed(2)} Mulla)`,
          txid,
          refNumber,
          transaction,
        };
      });
    } catch (error: any) {
      return { success: false, message: error.message || 'Database transaction error', txid };
    }
  }
}
