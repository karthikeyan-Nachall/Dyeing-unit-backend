import axios from 'axios';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';

dotenv.config();

class WhatsAppService {
  constructor() {
    this.apiVersion = process.env.WHATSAPP_API_VERSION || 'v21.0';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

    this.baseUrl = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}`;
  }
 
  /**
   * Send WhatsApp message using Business API
   * @param {string} to - Recipient phone number (format: 1234567890 with country code, no +)
   * @param {string} message - Message content
   */
  async sendMessage(to, message) {
    try {
      // Validate configuration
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

      // Format phone number (remove + and spaces)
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
      console.log(`[WhatsApp] Full response:`, JSON.stringify(response.data, null, 2));
      
      // Check for warnings or delivery issues
      if (response.data.messages && response.data.messages[0]) {
        const messageData = response.data.messages[0];
        if (messageData.message_status) {
          console.log(`[WhatsApp] Message status: ${messageData.message_status}`);
        }
      }

      // Important: WhatsApp Business API returns success even if message might not be delivered
      // For first message to a user, you MUST use a template message
      // Free-form text messages only work within 24-hour window after user messages you
      console.log(`[WhatsApp] ⚠️  IMPORTANT: If this is the first message to this number, you must use a template message.`);
      console.log(`[WhatsApp] ⚠️  Free-form text messages only work within 24 hours after the user messages you.`);

      return {
        success: true,
        messageId: messageId,
        message: 'WhatsApp message sent successfully',
        warning: 'If this is the first message to this number, you must use a template message. Free-form text only works within 24-hour window.'
      };
    } catch (error) {
      console.error('[WhatsApp] Error sending message:');
      console.error('[WhatsApp] Error response:', error.response?.data);
      console.error('[WhatsApp] Error status:', error.response?.status);
      console.error('[WhatsApp] Error message:', error.message);
      
      const errorData = error.response?.data?.error || {};
      const errorCode = errorData.code;
      const errorMessage = errorData.message || error.message;
      
      // Check for specific error codes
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

  /**
   * Send template message (for pre-approved templates)
   * @param {string} to - Recipient phone number
   * @param {string} templateName - Template name
   * @param {string} languageCode - Language code (e.g., 'en')
   * @param {Array} parameters - Template parameters (deprecated, use components instead)
   */
  async sendTemplateMessage(to, templateName, languageCode = 'en', parameters = []) {
    try {
      const formattedNumber = to.replace(/[\s+]/g, '');

      const payload = {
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

      // Add parameters if provided (backward compatibility)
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
    } catch (error) {
      console.error('Error sending template message:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message
      };
    }
  }

  /**
   * Send template message with full component support (header, body, buttons)
   * @param {string} to - Recipient phone number (format: 1234567890 with country code, no +)
   * @param {string} templateName - Template name (must be pre-approved in Meta Business Manager)
   * @param {string} languageCode - Language code (e.g., 'en', 'en_US', 'hi')
   * @param {Object} components - Template components
   * @param {Array} components.header - Header parameters (optional)
   * @param {Array} components.body - Body parameters (optional)
   * @param {Array} components.buttons - Button parameters (optional)
   * @example
   * await sendTemplateMessageWithComponents(
   *   '911234567890',
   *   'daily_report',
   *   'en',
   *   {
   *     header: [{ type: 'text', text: '2024-01-15' }],
   *     body: [{ type: 'text', text: '5' }, { type: 'text', text: '100.5' }],
   *     buttons: [{ type: 'text', text: 'VIEW_REPORT' }]
   *   }
   * )
   */
  async sendTemplateMessageWithComponents(to, templateName, languageCode = 'en', components = {}) {
    try {
      // Validate configuration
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

      // Validate template name
      if (!templateName || typeof templateName !== 'string' || templateName.trim() === '') {
        throw new Error('Template name is required and cannot be empty');
      }

      // Format phone number (remove + and spaces)
      const formattedNumber = to.replace(/[\s+]/g, '');
      if (!formattedNumber || formattedNumber.length < 10) {
        throw new Error('Invalid phone number format');
      }

      console.log(`[WhatsApp Template] Sending template "${templateName}" to: ${formattedNumber}`);

      const payload = {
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

      // Add header component if provided
      if (components.header && components.header.length > 0) {
        const headerParams = components.header.map(param => {
          if (param.type === 'text') {
            const textValue = String(param.text || '');
            if (!textValue) {
              throw new Error('Header text parameter cannot be empty');
            }
            return {
              type: 'text',
              text: textValue
            };
          } else if (param.type === 'image') {
            // If link is provided, use it directly (for media ID from uploadMedia)
            // Otherwise, if url is provided, use that
            if (param.link) {
              const mediaId = String(param.link).trim();
              if (!mediaId) {
                throw new Error('Image media ID cannot be empty');
              }
              return {
                type: 'image',
                image: {
                  id: mediaId // Media ID from uploadMedia
                }
              };
            } else if (param.url) {
              const imageUrl = String(param.url).trim();
              if (!imageUrl) {
                throw new Error('Image URL cannot be empty');
              }
              return {
                type: 'image',
                image: {
                  link: imageUrl
                }
              };
            } else {
              throw new Error('Image parameter must have either link (media ID) or url');
            }
          } else if (param.type === 'video' || param.type === 'document') {
            const mediaUrl = String(param.link || param.url || '').trim();
            if (!mediaUrl) {
              throw new Error(`${param.type} URL cannot be empty`);
            }
            return {
              type: param.type,
              [param.type]: {
                link: mediaUrl
              }
            };
          } else if (param.type === 'location') {
            if (typeof param.latitude !== 'number' || typeof param.longitude !== 'number') {
              throw new Error('Location parameters must have valid latitude and longitude');
            }
            return {
              type: 'location',
              location: {
                latitude: param.latitude,
                longitude: param.longitude
              }
            };
          }
          throw new Error(`Unsupported header parameter type: ${param.type}`);
        });

        if (headerParams.length > 0) {
          payload.template.components.push({
            type: 'header',
            parameters: headerParams
          });
        }
      }

      // Add body component if provided
      if (components.body && components.body.length > 0) {
        const bodyParams = components.body.map((param, index) => {
          if (param.type === 'text') {
            const textValue = String(param.text || '').trim();
            // WhatsApp doesn't allow empty text parameters
            if (textValue === '') {
              throw new Error(`Body parameter at index ${index} cannot be empty`);
            }
            const paramObj = {
              type: 'text',
              text: textValue
            };
            // Include parameter_name if provided
            if (param.parameter_name) {
              paramObj.parameter_name = param.parameter_name;
            }
            return paramObj;
          } else if (param.type === 'currency') {
            if (!param.fallbackValue || !param.amount1000) {
              throw new Error('Currency parameter must have fallbackValue and amount1000');
            }
            return {
              type: 'currency',
              currency: {
                fallback_value: String(param.fallbackValue),
                code: String(param.code || 'USD'),
                amount_1000: parseInt(param.amount1000)
              }
            };
          } else if (param.type === 'date_time') {
            if (!param.fallbackValue) {
              throw new Error('DateTime parameter must have fallbackValue');
            }
            return {
              type: 'date_time',
              date_time: {
                fallback_value: String(param.fallbackValue),
                day_of_week: param.dayOfWeek,
                year: parseInt(param.year),
                month: parseInt(param.month),
                day_of_month: parseInt(param.dayOfMonth),
                hour: parseInt(param.hour),
                minute: parseInt(param.minute)
              }
            };
          }
          throw new Error(`Unsupported body parameter type: ${param.type}`);
        });

        if (bodyParams.length > 0) {
          payload.template.components.push({
            type: 'body',
            parameters: bodyParams
          });
        }
      }

      // Add button component if provided
      if (components.buttons && components.buttons.length > 0) {
        payload.template.components.push({
          type: 'button',
          sub_type: 'url', // or 'quick_reply'
          index: '0', // Button index (0, 1, or 2)
          parameters: components.buttons.map(param => {
            if (param.type === 'text') {
              return {
                type: 'text',
                text: String(param.text)
              };
            } else if (param.type === 'payload') {
              return {
                type: 'payload',
                payload: String(param.payload)
              };
            }
            return param;
          })
        });
      }

      // Log the payload for debugging
      console.log(`[WhatsApp Template] Payload:`, JSON.stringify(payload, null, 2));
      console.log(`[WhatsApp Template] Template name: ${templateName}`);
      console.log(`[WhatsApp Template] Language code: ${languageCode}`);
      console.log(`[WhatsApp Template] Components count: ${payload.template.components.length}`);
      payload.template.components.forEach((comp, idx) => {
        console.log(`[WhatsApp Template] Component ${idx}: type=${comp.type}, parameters=${comp.parameters?.length || 0}`);
        if (comp.parameters) {
          comp.parameters.forEach((param, pIdx) => {
            console.log(`[WhatsApp Template]   Parameter ${pIdx}: type=${param.type}, value=${JSON.stringify(param)}`);
          });
        }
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
      console.log(`[WhatsApp Template] Success! Message ID: ${messageId}`);

      return {
        success: true,
        messageId: messageId,
        message: 'WhatsApp template message sent successfully'
      };
    } catch (error) {
      console.error('[WhatsApp Template] Error sending template message:');
      console.error('[WhatsApp Template] Error response:', error.response?.data);
      console.error('[WhatsApp Template] Error status:', error.response?.status);
      console.error('[WhatsApp Template] Error message:', error.message);

      const errorData = error.response?.data?.error || {};
      const errorCode = errorData.code;
      const errorMessage = errorData.message || error.message;

      // Check for specific error codes
      if (errorCode === 132000) {
        console.error('[WhatsApp Template] ❌ Error 132000: Template not found or not approved');
        console.error('[WhatsApp Template] Solution: Ensure template name is correct and approved in Meta Business Manager');
      } else if (errorCode === 132001) {
        console.error('[WhatsApp Template] ❌ Error 132001: Template language not supported');
        console.error('[WhatsApp Template] Solution: Check language code (e.g., "en", "en_US", "hi")');
      } else if (errorCode === 132005) {
        console.error('[WhatsApp Template] ❌ Error 132005: Template parameter mismatch');
        console.error('[WhatsApp Template] Solution: Ensure parameters match template structure');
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

  /**
   * Upload media file to WhatsApp and get media ID
   * @param {string} filePath - Path to the media file
   * @returns {string} - Media ID for use in template messages
   */
  async uploadMedia(filePath) {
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

      const mediaId = uploadResponse.data.id;
      console.log(`[WhatsApp] Media uploaded. Media ID: ${mediaId}`);
      return mediaId;
    } catch (error) {
      console.error('[WhatsApp] Error uploading media:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Format daily report as WhatsApp message
   * @param {Array} entries - Array of dyeing entries
   * @param {string} date - Report date
   */
  formatDailyReport(entries, date) {
    const reportDate = new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Format date for prefix message (YYYY-MM-DD format)
    const dateObj = new Date(date);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;

    let message = `Pls find the daily report for date : ${formattedDate}\n\n\n`;
    message += `📊 Daily Dyeing Report\n\n`;
    message += `📅 ${reportDate}\n\n`;
    message += `━━━━━━━━━━━━━━━━━━━━\n\n\n`;

    if (entries.length === 0) {
      message += `⚠️ No entries found for this date.\n`;
      return message;
    }

    // Calculate summary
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

    message += `━━━━━━━━━━━━━━━━━━━━\n`;
    message += `📋 Entries\n\n\n`;

    // Format each entry with details
    entries.forEach((entry, index) => {
      const isDayShift = dayShiftEntries.includes(entry);
      const shift = isDayShift ? '☀️ Day' : '🌙 Night';
      
      // Machine - Color format
      const machineColor = entry.machine && entry.color 
        ? `${entry.machine} - ${entry.color}`
        : entry.machine || entry.color || '-';
      
      message += `${index + 1}.⁠  ⁠${machineColor}\n`;
      
      if (entry.customer) {
        message += `   Customer: ${entry.customer}\n`;
      }
      if (entry.dcNo) {
        message += `   D.C. No: ${entry.dcNo}\n`;
      }
      if (entry.weight) {
        // Remove 'kg' if already present, we'll add it
        const weightValue = entry.weight.toString().replace(/\s*kg\s*/i, '').trim();
        message += `   Weight: ${weightValue} kg\n`;
      }
      if (entry.loadingTime && entry.unloadingTime) {
        message += `   Time: ${entry.loadingTime} - ${entry.unloadingTime}\n`;
      }
      if (entry.totalHours) {
        message += `   Hours: ${entry.totalHours}h\n`;
      }
      if (entry.process) {
        message += `   Process: ${entry.process}\n`;
      }
      if (entry.remarks) {
        message += `   Remarks: ${entry.remarks}\n`;
      }
      message += `   Shift: ${shift}\n\n\n`;
    });

    message += `━━━━━━━━━━━━━━━━━━━━\n`;
    message += `Generated at ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`;

    return message;
  }

  /**
   * Send WhatsApp image using Business API
   * @param {string} to - Recipient phone number
   * @param {string} imagePath - Path to image file
   * @param {string} caption - Optional caption text
   * @param {boolean} deleteAfterSend - Whether to delete the image file after sending (default: true)
   */
  async sendImage(to, imagePath, caption = '', deleteAfterSend = true) {
    try {
      // Validate configuration
      if (!this.accessToken || !this.phoneNumberId) {
        return {
          success: false,
          error: 'WhatsApp credentials not configured'
        };
      }

      const formattedNumber = to.replace(/[\s+]/g, '');
      
      // Send caption as a separate text message first if provided
      if (caption && caption.trim()) {
        console.log(`[WhatsApp] Sending caption as text message first (${caption.length} chars)`);
        await this.sendMessage(formattedNumber, caption);
        // Small delay to ensure message order
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      // Read image file
      const imageBuffer = fs.readFileSync(imagePath);
      
      // Upload image to WhatsApp media API using FormData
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
      console.log(`[WhatsApp] Image uploaded. Media ID: ${mediaId}`);

      // Send image
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedNumber,
        type: 'image',
        image: {
          id: mediaId
        }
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

      // Clean up temporary image file if requested
      if (deleteAfterSend) {
        try {
          fs.unlinkSync(imagePath);
        } catch (cleanupError) {
          console.warn('[WhatsApp] Could not delete temporary image file:', cleanupError);
        }
      }

      return {
        success: true,
        messageId: response.data.messages[0].id,
        message: 'WhatsApp image sent successfully'
      };
    } catch (error) {
      console.error('[WhatsApp] Error sending image:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message,
        errorDetails: error.response?.data?.error
      };
    }
  }

}

export default new WhatsAppService();

