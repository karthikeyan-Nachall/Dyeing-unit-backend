import axios from 'axios';
import dotenv from 'dotenv';
import { createCanvas } from 'canvas';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import FormData from 'form-data';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
   * @param {Array} parameters - Template parameters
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

      // Add parameters if provided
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
   * Format detailed caption for image
   * @param {Array} entries - Array of dyeing entries
   * @param {string} date - Report date
   * @returns {string} - Formatted caption text
   */
  formatImageCaption(entries, date) {
    const reportDate = new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    let caption = `📊 Daily Dyeing Report\n\n`;
    caption += `📅 ${reportDate}\n\n`;
    caption += `━━━━━━━━━━━━━━━━━━━━\n\n`;

    if (entries.length === 0) {
      caption += `⚠️ No entries found for this date.\n`;
      return caption;
    }

    // Calculate summary
    const totalWeight = entries.reduce((sum, entry) => {
      return sum + parseFloat(entry.weight || 0);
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

    caption += `📈 Summary\n`;
    caption += `•  Total Entries: ${entries.length}\n`;
    caption += `•  Day Shift: ${dayShiftEntries.length}\n`;
    caption += `•  Night Shift: ${nightShiftEntries.length}\n`;
    caption += `•  Total Weight: ${totalWeight.toFixed(2)} kg\n\n`;

    caption += `━━━━━━━━━━━━━━━━━━━━\n`;
    caption += `📋 Entries\n\n`;

    // Format each entry with details
    entries.forEach((entry, index) => {
      const isDayShift = dayShiftEntries.includes(entry);
      const shift = isDayShift ? '☀️ Day' : '🌙 Night';
      
      // Machine - Color format
      const machineColor = entry.machine && entry.color 
        ? `${entry.machine} - ${entry.color}`
        : entry.machine || entry.color || '-';
      
      caption += `${index + 1}.  ${machineColor}\n`;
      
      if (entry.customer) {
        caption += `   Customer: ${entry.customer}\n`;
      }
      if (entry.dcNo) {
        caption += `   D.C. No: ${entry.dcNo}\n`;
      }
      if (entry.weight) {
        caption += `   Weight: ${entry.weight} kg\n`;
      }
      if (entry.loadingTime && entry.unloadingTime) {
        caption += `   Time: ${entry.loadingTime} - ${entry.unloadingTime}\n`;
      }
      if (entry.totalHours) {
        caption += `   Hours: ${entry.totalHours}h\n`;
      }
      if (entry.process) {
        caption += `   Process: ${entry.process}\n`;
      }
      if (entry.remarks) {
        caption += `   Remarks: ${entry.remarks}\n`;
      }
      caption += `   Shift: ${shift}\n\n`;
    });

    caption += `━━━━━━━━━━━━━━━━━━━━\n`;
    caption += `Generated at ${new Date().toLocaleTimeString()}`;

    return caption;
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

    let message = `Pls find the daily report for date : ${formattedDate}\n\n`;
    message += `📊 *Daily Dyeing Report*\n`;
    message += `📅 ${reportDate}\n`;
    message += `━━━━━━━━━━━━━━━━━━━━\n\n`;

    if (entries.length === 0) {
      message += `⚠️ No entries found for this date.\n`;
      return message;
    }

    // Calculate summary
    const totalWeight = entries.reduce((sum, entry) => {
      return sum + parseFloat(entry.weight || 0);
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

    message += `📈 *Summary*\n`;
    message += `• Total Entries: ${entries.length}\n`;
    message += `• Day Shift: ${dayShiftEntries.length}\n`;
    message += `• Night Shift: ${nightShiftEntries.length}\n`;
    message += `• Total Weight: ${totalWeight.toFixed(2)} kg\n\n`;

    message += `━━━━━━━━━━━━━━━━━━━━\n`;
    message += `📋 *Entries Table*\n\n`;

    // Format entries as a compact 7-column table (limit to first 20 to avoid message length issues)
    const entriesToShow = entries.slice(0, 20);
    
    // Helper function to format cell content with proper width
    const formatCell = (text, width, align = 'left') => {
      if (!text) text = '-';
      const str = String(text);
      if (str.length > width) {
        return str.substring(0, width - 3) + '...';
      }
      return align === 'right' ? str.padStart(width) : str.padEnd(width);
    };

    // Helper function to format time
    const formatTime = (time) => {
      if (!time) return '-';
      return time.substring(0, 5); // HH:MM
    };

    // Define compact column widths for 7 columns (fits on one line)
    const cols = {
      num: 3,
      machine: 10,
      color: 10,
      customer: 12,
      dcNo: 8,
      weight: 9,
      time: 11
    };

    // Excel-like table with bold headers and clean borders
    // Top border
    message += '┌───┬──────────┬──────────┬────────────┬────────┬─────────┬───────────┐\n';
    // Header row with bold text (Excel-like)
    message += `│ ${formatCell('*#*', cols.num)} │ ${formatCell('*Machine*', cols.machine)} │ ${formatCell('*Color*', cols.color)} │ ${formatCell('*Customer*', cols.customer)} │ ${formatCell('*D.C.No*', cols.dcNo)} │ ${formatCell('*Weight*', cols.weight)} │ ${formatCell('*Time*', cols.time)} │\n`;
    // Horizontal separator line after header (full width)
    message += '├───┼──────────┼──────────┼────────────┼────────┼─────────┼───────────┤\n';

    // Data rows - each row on single line
    entriesToShow.forEach((entry, index) => {
      const rowNum = formatCell(String(index + 1), cols.num, 'right');
      const machine = formatCell(entry.machine || '-', cols.machine);
      const color = formatCell(entry.color || '-', cols.color);
      const customer = formatCell(entry.customer || '-', cols.customer);
      const dcNo = formatCell(entry.dcNo || '-', cols.dcNo);
      const weight = formatCell(entry.weight ? `${entry.weight}` : '-', cols.weight);
      const time = formatCell(entry.loadingTime ? `${formatTime(entry.loadingTime)}-${formatTime(entry.unloadingTime)}` : '-', cols.time);
      
      // Data row
      message += `│ ${rowNum} │ ${machine} │ ${color} │ ${customer} │ ${dcNo} │ ${weight} │ ${time} │\n`;
      
      // Horizontal separator line between each data row (like Excel grid)
      if (index < entriesToShow.length - 1) {
        message += '├───┼──────────┼──────────┼────────────┼────────┼─────────┼───────────┤\n';
      }
    });

    // Bottom border
    message += '└───┴──────────┴──────────┴────────────┴────────┴─────────┴───────────┘\n\n';

    // Additional details section (Process, Hours, Shift)
    message += `*Additional Details:*\n`;
    entriesToShow.forEach((entry, index) => {
      const shift = dayShiftEntries.includes(entry) ? '☀️ Day' : '🌙 Night';
      message += `${index + 1}. *${entry.machine}* | Process: ${entry.process || '-'} | Hours: ${entry.totalHours || '-'}h | ${shift}\n`;
    });
    message += `\n`;

    // Show remarks if any (below table)
    const entriesWithRemarks = entriesToShow.filter(entry => entry.remarks);
    if (entriesWithRemarks.length > 0) {
      message += `*Remarks:*\n`;
      entriesWithRemarks.forEach((entry, index) => {
        const entryIndex = entriesToShow.indexOf(entry) + 1;
        message += `${entryIndex}. ${entry.remarks}\n`;
      });
      message += `\n`;
    }

    if (entries.length > 15) {
      message += `*Note: Showing first 15 entries. Total entries: ${entries.length}*\n\n`;
    }

    message += `━━━━━━━━━━━━━━━━━━━━\n`;
    message += `Generated at ${new Date().toLocaleTimeString()}`;

    return message;
  }

  /**
   * Generate image from entries table
   * @param {Array} entries - Array of dyeing entries
   * @param {string} date - Report date
   * @returns {string} - Path to generated image file
   */
  async generateTableImage(entries, date) {
    try {
      // Format date
      const reportDate = new Date(date).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      const dateObj = new Date(date);
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const day = String(dateObj.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;

      // Calculate dimensions - Excel-like table
      const cellHeight = 35;
      const headerHeight = 40;
      const padding = 15;
      const rowCount = Math.max(entries.length, 1) + 1; // +1 for header, at least 1 row for "No entries"
      
      // Column widths (optimized for all columns)
      const colWidths = [110, 100, 100, 120, 100, 90, 100, 100, 95, 120, 140];
      const totalWidth = colWidths.reduce((sum, w) => sum + w, 0) + padding * 2;
      const totalHeight = headerHeight + (rowCount * cellHeight) + padding * 2 + 50; // +50 for title

      // Create canvas
      const canvas = createCanvas(totalWidth, totalHeight);
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      // Title
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 18px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(`Daily Dyeing Report - ${formattedDate}`, padding, 25);

      // Table header with grey background (Excel-like)
      const headerY = padding + 40;
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(padding, headerY, totalWidth - padding * 2, headerHeight);
      
      // Header text (bold)
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 11px Arial';
      ctx.textAlign = 'left';
      
      const headers = ['Date', 'Machine', 'Color', 'Customer', 'D.C. NO', 'Weight', 'Loading', 'Unloading', 'Total Hrs', 'Process', 'Remarks'];
      let x = padding + 8;
      headers.forEach((header, index) => {
        ctx.fillText(header, x, headerY + 25);
        x += colWidths[index];
      });

      // Draw header border (thicker)
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padding, headerY, totalWidth - padding * 2, headerHeight);

      // Table rows
      let currentY = headerY + headerHeight;
      
      if (entries.length === 0) {
        // Show "No entries" message
        const rowY = currentY;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(padding, rowY, totalWidth - padding * 2, cellHeight);
        
        ctx.fillStyle = '#6b7280';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No entries found for this date', totalWidth / 2, rowY + 22);
        
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.strokeRect(padding, rowY, totalWidth - padding * 2, cellHeight);
        currentY += cellHeight;
      } else {
        entries.forEach((entry, rowIndex) => {
        const rowY = currentY;
        
        // Alternate row colors (Excel-like)
        if (rowIndex % 2 === 0) {
          ctx.fillStyle = '#ffffff';
        } else {
          ctx.fillStyle = '#f9fafb';
        }
        ctx.fillRect(padding, rowY, totalWidth - padding * 2, cellHeight);

        // Row data
        ctx.fillStyle = '#1f2937';
        ctx.font = '10px Arial';
        ctx.textAlign = 'left';
        
        let cellX = padding + 8;
        const rowData = [
          new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          entry.machine || '-',
          entry.color || '-',
          entry.customer || '-',
          entry.dcNo || '-',
          entry.weight || '-',
          entry.loadingTime ? entry.loadingTime.substring(0, 5) : '-',
          entry.unloadingTime ? entry.unloadingTime.substring(0, 5) : '-',
          entry.totalHours ? `${entry.totalHours}h` : '-',
          entry.process || '-',
          entry.remarks || '-'
        ];

        rowData.forEach((cellValue, colIndex) => {
          // Truncate long text
          const maxWidth = colWidths[colIndex] - 15;
          let displayText = String(cellValue);
          const metrics = ctx.measureText(displayText);
          if (metrics.width > maxWidth) {
            while (ctx.measureText(displayText + '...').width > maxWidth && displayText.length > 0) {
              displayText = displayText.slice(0, -1);
            }
            displayText += '...';
          }
          ctx.fillText(displayText, cellX, rowY + 22);
          cellX += colWidths[colIndex];
        });

        // Row border (thin lines between rows)
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.strokeRect(padding, rowY, totalWidth - padding * 2, cellHeight);

        // Vertical lines between columns
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 0.5;
        let colX = padding;
        colWidths.forEach((width, colIndex) => {
          if (colIndex < colWidths.length - 1) {
            colX += width;
            ctx.beginPath();
            ctx.moveTo(colX, rowY);
            ctx.lineTo(colX, rowY + cellHeight);
            ctx.stroke();
          }
        });

        currentY += cellHeight;
        });
      }

      // Draw vertical lines in header
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 0.5;
      let headerColX = padding;
      colWidths.forEach((width, colIndex) => {
        if (colIndex < colWidths.length - 1) {
          headerColX += width;
          ctx.beginPath();
          ctx.moveTo(headerColX, headerY);
          ctx.lineTo(headerColX, headerY + headerHeight);
          ctx.stroke();
        }
      });

      // Bottom border
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padding, headerY, totalWidth - padding * 2, currentY - headerY);

      // Save image
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      const imagePath = path.join(tempDir, `report-${formattedDate}-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(imagePath, buffer);

      return imagePath;
    } catch (error) {
      console.error('[WhatsApp] Error generating table image:', error);
      throw error;
    }
  }

  /**
   * Send WhatsApp image using Business API
   * @param {string} to - Recipient phone number
   * @param {string} imagePath - Path to image file
   * @param {string} caption - Optional caption text (will be sent as separate message if too long)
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
      
      // Always send caption as a separate text message first to ensure delivery
      // WhatsApp captions have a 1024 character limit and may not always display
      let captionMessageId = null;
      
      // Debug: Log caption details
      console.log(`[WhatsApp] Caption check - exists: ${!!caption}, type: ${typeof caption}, length: ${caption ? caption.length : 0}`);
      if (caption) {
        console.log(`[WhatsApp] Caption preview (first 200 chars): ${String(caption).substring(0, 200)}`);
      }
      
      // Send caption if it exists and has content (after trimming)
      const trimmedCaption = caption ? String(caption).trim() : '';
      if (trimmedCaption) {
        console.log(`[WhatsApp] Sending caption as text message first (${trimmedCaption.length} chars)`);
        const textResult = await this.sendMessage(formattedNumber, trimmedCaption);
        if (textResult.success) {
          captionMessageId = textResult.messageId;
          console.log(`[WhatsApp] Caption sent as text message. Message ID: ${captionMessageId}`);
        } else {
          console.warn(`[WhatsApp] Failed to send caption as text: ${textResult.error}`);
        }
        // Small delay to ensure message order
        await new Promise(resolve => setTimeout(resolve, 500));
      } else {
        console.log(`[WhatsApp] No caption to send (empty or whitespace only)`);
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
      console.log(`[WhatsApp] Sending image (caption was already sent as separate message)`);

      // Send image without caption (caption was sent as text message above)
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

