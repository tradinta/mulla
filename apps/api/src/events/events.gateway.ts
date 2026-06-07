import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as cookie from 'cookie';

interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    username: string;
    email: string;
    role: string;
  };
}

@Injectable()
@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);

  constructor(private readonly prisma: PrismaService) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      this.logger.log(`New connection attempt: ${client.id}`);
      
      const token = this.extractToken(client);
      if (!token) {
        this.logger.warn(`Connection rejected: No auth token found. Socket ID: ${client.id}`);
        client.disconnect(true);
        return;
      }

      // Verify session token in the database
      const session = await this.prisma.session.findUnique({
        where: { token },
        include: { user: true },
      });

      if (!session || new Date() > session.expiresAt) {
        this.logger.warn(`Connection rejected: Invalid or expired session. Socket ID: ${client.id}`);
        client.disconnect(true);
        return;
      }

      // Attach authenticated user metadata to the socket session
      const user = session.user;
      client.user = {
        id: user.id,
        username: user.username.toLowerCase(),
        email: user.email,
        role: user.role,
      };

      // Automatically join the user's secure private room based on userId and username
      const userRoom = `user:${client.user.username}`;
      const userIdRoom = `user_id:${client.user.id}`;
      client.join(userRoom);
      client.join(userIdRoom);

      // Join the admin room if the user is an admin or system user
      if (client.user.role === 'admin' || client.user.role === 'system') {
        client.join('admins');
        this.logger.log(`Connection authorized: @${client.user.username} joined the 'admins' room.`);
      } else {
        this.logger.log(`Connection authorized: @${client.user.username} (Socket ID: ${client.id})`);
      }
    } catch (error: any) {
      this.logger.error(`Error during socket connection handshake: ${error.message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.user) {
      this.logger.log(`User disconnected: @${client.user.username} (Socket ID: ${client.id})`);
    } else {
      this.logger.log(`Client disconnected: ${client.id}`);
    }
  }

  // Subscribe to merchant alerts (for ecommerce dashboards)
  @SubscribeMessage('subscribe_merchant')
  async handleSubscribeMerchant(
    @MessageBody() data: { merchantId: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.user) {
      return { status: 'error', message: 'Unauthorized' };
    }
    
    const roomName = `merchant:${data.merchantId}`;
    client.join(roomName);
    this.logger.log(`User @${client.user.username} subscribed to merchant room: ${roomName}`);
    return { status: 'ok', room: roomName };
  }

  // Subscribe to streaming / widget overlay alerts (donation alerts, sub alerts)
  @SubscribeMessage('subscribe_streamer')
  async handleSubscribeStreamer(
    @MessageBody() data: { streamerUsername: string },
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.user) {
      return { status: 'error', message: 'Unauthorized' };
    }
    
    const cleanUsername = data.streamerUsername.toLowerCase().trim().replace('@', '');
    const roomName = `streamer:${cleanUsername}`;
    client.join(roomName);
    this.logger.log(`User @${client.user.username} subscribed to streamer room: ${roomName}`);
    return { status: 'ok', room: roomName };
  }

  // Helper method to send real-time notification to a specific user
  sendToUser(username: string, event: string, payload: any) {
    const cleanUsername = username.toLowerCase().trim().replace('@', '');
    const roomName = `user:${cleanUsername}`;
    this.logger.log(`Broadcasting event "${event}" to user room "${roomName}"`);
    this.server.to(roomName).emit(event, payload);
  }

  // Helper method to broadcast to a merchant / ecommerce business room
  sendToMerchant(merchantId: string, event: string, payload: any) {
    const roomName = `merchant:${merchantId}`;
    this.logger.log(`Broadcasting event "${event}" to merchant room "${roomName}"`);
    this.server.to(roomName).emit(event, payload);
  }

  // Helper method to send a streamer overlay event
  sendToStreamer(streamerUsername: string, event: string, payload: any) {
    const cleanUsername = streamerUsername.toLowerCase().trim().replace('@', '');
    const roomName = `streamer:${cleanUsername}`;
    this.logger.log(`Broadcasting event "${event}" to streamer room "${roomName}"`);
    this.server.to(roomName).emit(event, payload);
  }

  private extractToken(client: Socket): string | null {
    // 1. Check Authorization header
    const authHeader = client.handshake.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // 2. Check query params (useful for simple client-side scripts)
    const tokenQuery = client.handshake.query['token'];
    if (tokenQuery && typeof tokenQuery === 'string') {
      return tokenQuery;
    }

    // 3. Parse cookies
    const cookieHeader = client.handshake.headers['cookie'];
    if (cookieHeader) {
      const parsedCookies = cookie.parse(cookieHeader);
      return parsedCookies['better-auth.session_token'] || null;
    }

    return null;
  }
}
