import { Notification } from '../models/index.js';

class MockGovernmentSMSGateway {
  sendSms(phoneNumber, message) {
    console.log(`[GOV-SMS-GATEWAY] Dispatched to ${phoneNumber}: '${message}'`);
    return true;
  }
}

class MockWebPushGateway {
  sendPush(recipientId, title, body) {
    console.log(`[WEB-PUSH] To ${recipientId} - '${title}': '${body}'`);
    return true;
  }
}

class NotificationService {
  constructor() {
    this.smsGateway = new MockGovernmentSMSGateway();
    this.pushGateway = new MockWebPushGateway();
  }

  async dispatchTurnAlerts({ tokenNumber, phoneNumber = null, position, counterName = null }) {
    let notificationType = null;
    let message = '';

    if (position === 5) {
      notificationType = 'POSITION_5_ALERT';
      message = 'You are 5 positions away from your turn.';
    } else if (position === 2) {
      notificationType = 'TURN_APPROACHING';
      message = 'Your turn is approaching. Please proceed to the service counter.';
    } else if (position === 0) {
      notificationType = 'YOUR_TURN';
      const cName = counterName || 'the assigned counter';
      message = `It's your turn. Please proceed to ${cName}.`;
    }

    if (!notificationType) {
      return null;
    }

    const notif = await Notification.create({
      customer_phone: phoneNumber || null,
      token_number: tokenNumber,
      type: notificationType,
      message,
      channel: phoneNumber ? 'SMS' : 'BROWSER',
      status: 'SENT',
      sent_at: new Date()
    });

    if (phoneNumber) {
      this.smsGateway.sendSms(phoneNumber, `[SMARTQ] ${message} (Token: ${tokenNumber})`);
    }
    this.pushGateway.sendPush(tokenNumber, 'SmartQ Alert', message);

    return notif;
  }
}

export const notificationService = new NotificationService();

