import axios from 'axios';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';

dotenv.config();

export class WhatsAppService {
  apiVersion: string;
  phoneNumberId: string;
  accessToken: string;
  baseUrl: string;

  constructor() {
    this.apiVersion = process.env.WHATSAPP_API_VERSION || 'v21.0';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';

    this.baseUrl = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}`;
  }
 
  async sendMessage(to: string, message: string): Promise<any> {
    try {
      console.log("access token", this.accessToken);
      console.log("phone number id", this.phoneNumberId);
      if (!this.accessToken) {
        console.error('[WhatsApp] Access token is missing');
        return {
          success: false,
          error: 'WhatsApp access token is not configured',
          errorDetails: {
            message: 'Access token missing',
            type: 'ConfigurationError',
            code: 'MISSING_TOKEN'
          }
        };
      }

      if (!this.phoneNumberId) {
        console.error('[WhatsApp] Phone number ID is missing');
        return {
          success: false,
          error: 'WhatsApp phone number ID is not configured',
          errorDetails: {
            message: 'Phone number ID missing',
            type: 'ConfigurationError',
            code: 'MISSING_PHONE_ID'
          }
        };
      }

      const formattedNumber = to.replace(/[\s+]/g, '');
      console.log(`[WhatsApp] Sending message to formatted number: ${formattedNumber}`);
      console.log(`[WhatsApp] Using base URL: ${this.baseUrl}`);

      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedNumber,
        type: 'text',
        text: {
          preview_url: false,
          body: message
        }
      };

      console.log(`[WhatsApp] Request payload:`, {
        ...payload,
        text: { ...payload.text, body: `[${message.length} chars]` }
      });

      const response = await axios.post(
        `${this.baseUrl}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const messageId = response.data.messages[0].id;
      console.log(`[WhatsApp] Success! Message ID: ${messageId}`);
      
      if (response.data.messages && response.data.messages[0]) {
        const messageData = response.data.messages[0];
        if (messageData.message_status) {
          console.log(`[WhatsApp] Message status: ${messageData.message_status}`);
        }
      }

      console.log(`[WhatsApp] ⚠️  IMPORTANT: If this is the first message to this number, you must use a template message.`);
      console.log(`[WhatsApp] ⚠️  Free-form text messages only work within 24 hours after the user messages you.`);

      return {
        success: true,
        messageId: messageId,
        message: 'WhatsApp message sent successfully',
        warning: 'If this is the first message to this number, you must use a template message. Free-form text only works within 24-hour window.'
      };
    } catch (error: any) {
      console.error('[WhatsApp] Error sending message:');
      console.error('[WhatsApp] Error message:', error.message);
      
      const errorData = error.response?.data?.error || {};
      const errorCode = errorData.code;
      const errorMessage = errorData.message || error.message;
      
      if (errorCode === 131047) {
        console.error('[WhatsApp] ❌ Error 131047: Message template required for first message to this number');
        console.error('[WhatsApp] Solution: Use sendTemplateMessage() instead, or ensure user has messaged you in last 24 hours');
      } else if (errorCode === 131026) {
        console.error('[WhatsApp] ❌ Error 131026: Phone number not in test list (for development)');
        console.error('[WhatsApp] Solution: Add phone number to test numbers list in Meta Business Manager');
      } else if (errorCode === 131031) {
        console.error('[WhatsApp] ❌ Error 131031: Invalid phone number format');
        console.error('[WhatsApp] Solution: Ensure phone number includes country code (e.g., 911234567890)');
      }
      
      return {
        success: false,
        error: errorMessage,
        errorDetails: errorData,
        statusCode: error.response?.status,
        errorCode: errorCode
      };
    }
  }

  async sendTemplateMessage(to: string, templateName: string, languageCode = 'en', parameters: any[] = []): Promise<any> {
    try {
      const formattedNumber = to.replace(/[\s+]/g, '');

      const payload: any = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedNumber,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: languageCode
          }
        }
      };

      if (parameters.length > 0) {
        payload.template.components = [
          {
            type: 'body',
            parameters: parameters.map(param => ({
              type: typeof param === 'number' ? 'text' : 'text',
              text: String(param)
            }))
          }
        ];
      }

      const response = await axios.post(
        `${this.baseUrl}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return {
        success: true,
        messageId: response.data.messages[0].id,
        message: 'WhatsApp template message sent successfully'
      };
    } catch (error: any) {
      console.error('Error sending template message:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message
      };
    }
  }

  async sendTemplateMessageWithComponents(to: string, templateName: string, languageCode = 'en', components: any = {}): Promise<any> {
    try {
      if (!this.accessToken) {
        return { success: false, error: 'WhatsApp access token is not configured' };
      }

      if (!this.phoneNumberId) {
        return { success: false, error: 'WhatsApp phone number ID is not configured' };
      }

      if (!templateName || typeof templateName !== 'string' || templateName.trim() === '') {
        throw new Error('Template name is required and cannot be empty');
      }

      const formattedNumber = to.replace(/[\s+]/g, '');
      if (!formattedNumber || formattedNumber.length < 10) {
        throw new Error('Invalid phone number format');
      }

      const payload: any = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedNumber,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: languageCode
          },
          components: []
        }
      };

      if (components.header && components.header.length > 0) {
        const headerParams = components.header.map((param: any) => {
          if (param.type === 'text') {
            return { type: 'text', text: String(param.text || '') };
          } else if (param.type === 'image') {
            if (param.link) {
              return { type: 'image', image: { id: String(param.link).trim() } };
            } else if (param.url) {
              return { type: 'image', image: { link: String(param.url).trim() } };
            }
          }
          throw new Error(`Unsupported header parameter type`);
        });

        if (headerParams.length > 0) {
          payload.template.components.push({ type: 'header', parameters: headerParams });
        }
      }

      if (components.body && components.body.length > 0) {
        const bodyParams = components.body.map((param: any, index: number) => {
          if (param.type === 'text') {
            const paramObj: any = { type: 'text', text: String(param.text || '').trim() };
            if (param.parameter_name) paramObj.parameter_name = param.parameter_name;
            return paramObj;
          }
          throw new Error(`Unsupported body parameter`);
        });

        if (bodyParams.length > 0) {
          payload.template.components.push({ type: 'body', parameters: bodyParams });
        }
      }

      if (components.buttons && components.buttons.length > 0) {
        payload.template.components.push({
          type: 'button',
          sub_type: 'url',
          index: '0', 
          parameters: components.buttons.map((param: any) => {
            if (param.type === 'text') {
              return { type: 'text', text: String(param.text) };
            } else if (param.type === 'payload') {
              return { type: 'payload', payload: String(param.payload) };
            }
            return param;
          })
        });
      }

      const response = await axios.post(
        `${this.baseUrl}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return {
        success: true,
        messageId: response.data.messages[0].id,
        message: 'WhatsApp template message sent successfully'
      };
    } catch (error: any) {
      console.error('[WhatsApp Template] Error message:', error.message);
      return { success: false, error: error.message };
    }
  }

  async uploadMedia(filePath: string): Promise<string> {
    try {
      if (!this.accessToken || !this.phoneNumberId) {
        throw new Error('WhatsApp credentials not configured');
      }

      const imageBuffer = fs.readFileSync(filePath);
      const formData = new FormData();
      formData.append('messaging_product', 'whatsapp');
      formData.append('type', 'image');
      formData.append('file', imageBuffer, {
        filename: path.basename(filePath),
        contentType: 'image/png'
      });

      const uploadResponse = await axios.post(
        `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/media`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            ...formData.getHeaders()
          }
        }
      );

      return uploadResponse.data.id;
    } catch (error: any) {
      console.error('[WhatsApp] Error uploading media:', error.message);
      throw error;
    }
  }

  formatDailyReport(entries: any[], date: string): string {
    const reportDate = new Date(date).toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    const dateObj = new Date(date);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;

    let message = `Pls find the daily report for date : ${formattedDate}\n\n\n`;
    message += `📊 Daily Dyeing Report\n\n📅 ${reportDate}\n\n━━━━━━━━━━━━━━━━━━━━\n\n\n`;

    if (entries.length === 0) {
      message += `⚠️ No entries found for this date.\n`;
      return message;
    }

    const totalWeight = entries.reduce((sum, entry) => {
      const weightStr = entry.weight || '0';
      const weightNum = parseFloat(weightStr.toString().replace(/[^0-9.]/g, '')) || 0;
      return sum + weightNum;
    }, 0);

    const dayShiftEntries = entries.filter(entry => {
      if (!entry.loadingTime) return false;
      const hour = parseInt(entry.loadingTime.split(':')[0]);
      return hour >= 6 && hour < 18;
    });

    const nightShiftEntries = entries.filter(entry => {
      if (!entry.loadingTime) return false;
      const hour = parseInt(entry.loadingTime.split(':')[0]);
      return hour < 6 || hour >= 18;
    });

    message += `📈 Summary\n`;
    message += `•⁠  ⁠Total Entries: ${entries.length}\n`;
    message += `•⁠  ⁠Day Shift: ${dayShiftEntries.length}\n`;
    message += `•⁠  ⁠Night Shift: ${nightShiftEntries.length}\n`;
    message += `•⁠  ⁠Total Weight: ${totalWeight.toFixed(2)} kg\n\n`;
    message += `━━━━━━━━━━━━━━━━━━━━\n📋 Entries\n\n\n`;

    entries.forEach((entry, index) => {
      const isDayShift = dayShiftEntries.includes(entry);
      const shift = isDayShift ? '☀️ Day' : '🌙 Night';
      
      const machineColor = entry.machine && entry.color 
        ? `${entry.machine} - ${entry.color}`
        : entry.machine || entry.color || '-';
      
      message += `${index + 1}.⁠  ⁠${machineColor}\n`;
      
      if (entry.customer) message += `   Customer: ${entry.customer}\n`;
      if (entry.dcNo) message += `   D.C. No: ${entry.dcNo}\n`;
      if (entry.weight) {
        const weightValue = entry.weight.toString().replace(/\s*kg\s*/i, '').trim();
        message += `   Weight: ${weightValue} kg\n`;
      }
      if (entry.loadingTime && entry.unloadingTime) {
        message += `   Time: ${entry.loadingTime} - ${entry.unloadingTime}\n`;
      }
      if (entry.totalHours) message += `   Hours: ${entry.totalHours}h\n`;
      if (entry.process) message += `   Process: ${entry.process}\n`;
      if (entry.remarks) message += `   Remarks: ${entry.remarks}\n`;
      message += `   Shift: ${shift}\n\n\n`;
    });

    message += `━━━━━━━━━━━━━━━━━━━━\n`;
    message += `Generated at ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;

    return message;
  }

  async sendImage(to: string, imagePath: string, caption = '', deleteAfterSend = true): Promise<any> {
    try {
      if (!this.accessToken || !this.phoneNumberId) {
        return { success: false, error: 'WhatsApp credentials not configured' };
      }

      const formattedNumber = to.replace(/[\s+]/g, '');
      
      if (caption && caption.trim()) {
        await this.sendMessage(formattedNumber, caption);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      const imageBuffer = fs.readFileSync(imagePath);
      
      const formData = new FormData();
      formData.append('messaging_product', 'whatsapp');
      formData.append('type', 'image');
      formData.append('file', imageBuffer, {
        filename: path.basename(imagePath),
        contentType: 'image/png'
      });

      const uploadResponse = await axios.post(
        `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/media`,
        formData,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            ...formData.getHeaders()
          }
        }
      );

      const mediaId = uploadResponse.data.id;

      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedNumber,
        type: 'image',
        image: { id: mediaId }
      };

      const response = await axios.post(
        `${this.baseUrl}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (deleteAfterSend) {
        try { fs.unlinkSync(imagePath); } catch (e) {}
      }

      return { success: true, messageId: response.data.messages[0].id };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

}

export const whatsappService = new WhatsAppService();
