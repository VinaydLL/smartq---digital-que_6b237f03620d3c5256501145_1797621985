import { WebSocketServer, WebSocket } from 'ws';

class ConnectionManager {
  constructor() {
    this.activeQueueConnections = new Map(); // queueId (number) -> Set<WebSocket>
    this.adminConnections = new Set(); // Set<WebSocket>
    this.wss = null;
  }

  attachToServer(httpServer) {
    if (this.wss) return;
    this.wss = new WebSocketServer({ noServer: true });

    httpServer.on('upgrade', (request, socket, head) => {
      const urlPath = (request.url || '').split('?')[0];

      const queueMatch = urlPath.match(/^\/ws\/queues\/(\d+)$/);
      const isAdminWs = urlPath === '/ws/admin';

      if (!queueMatch && !isAdminWs) {
        socket.destroy();
        return;
      }

      this.wss.handleUpgrade(request, socket, head, (ws) => {
        if (queueMatch) {
          const queueId = Number(queueMatch[1]);
          this.connectQueue(queueId, ws);
          ws.on('close', () => this.disconnectQueue(queueId, ws));
          ws.on('error', () => this.disconnectQueue(queueId, ws));
        } else {
          this.connectAdmin(ws);
          ws.on('close', () => this.disconnectAdmin(ws));
          ws.on('error', () => this.disconnectAdmin(ws));
        }

        // Keep socket alive and accept ping/pong or client text frames
        ws.on('message', () => {});
      });
    });
  }

  connectQueue(queueId, ws) {
    if (!this.activeQueueConnections.has(queueId)) {
      this.activeQueueConnections.set(queueId, new Set());
    }
    this.activeQueueConnections.get(queueId).add(ws);
  }

  disconnectQueue(queueId, ws) {
    const clients = this.activeQueueConnections.get(queueId);
    if (!clients) return;
    clients.delete(ws);
    if (clients.size === 0) {
      this.activeQueueConnections.delete(queueId);
    }
  }

  connectAdmin(ws) {
    this.adminConnections.add(ws);
  }

  disconnectAdmin(ws) {
    this.adminConnections.delete(ws);
  }

  async broadcastQueueEvent(queueId, eventType, data) {
    const payload = JSON.stringify({
      event: eventType,
      queue_id: queueId,
      data
    });

    const queueClients = this.activeQueueConnections.get(Number(queueId));
    if (queueClients) {
      for (const client of Array.from(queueClients)) {
        if (client.readyState === WebSocket.OPEN) {
          try {
            client.send(payload);
          } catch {
            this.disconnectQueue(Number(queueId), client);
          }
        } else {
          this.disconnectQueue(Number(queueId), client);
        }
      }
    }

    for (const adminClient of Array.from(this.adminConnections)) {
      if (adminClient.readyState === WebSocket.OPEN) {
        try {
          adminClient.send(payload);
        } catch {
          this.disconnectAdmin(adminClient);
        }
      } else {
        this.disconnectAdmin(adminClient);
      }
    }
  }
}

export const wsManager = new ConnectionManager();

