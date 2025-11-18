import express from 'express';
import pool from '../config/database.js';
import whatsappService from '../services/whatsapp.service.js';
import axios from 'axios';

const router = express.Router();

/**
 * Get troubleshooting tips based on error code
 */
function getTroubleshootingTips(errorCode) {
  const tips = {
    131047: 'This is the first message to this number. You must use a pre-approved message template. Free-form text messages only work within 24 hours after the user messages you.',
    131026: 'Phone number not in test list. For development, add this number to your test numbers list in Meta Business Manager → WhatsApp → API Setup → To section.',
    131031: 'Invalid phone number format. Ensure the number includes country code (e.g., 911234567890 for India, no + or spaces).',
    190: 'Invalid or expired access token. Check your WHATSAPP_ACCESS_TOKEN in .env file.',
    100: 'Invalid parameter. Check phone number format and ensure all required fields are provided.'
  };
  
  return tips[errorCode] || 'Check server logs for more details. Common issues: phone number not in test list, first message requires template, or invalid credentials.';
}

/**
 * GET /api/reports/daily
 * Get daily report for a specific date
 */
router.get('/daily', async (req, res) => {
  try {
    const { date } = req.query;
    const reportDate = date || new Date().toISOString().split('T')[0];

    const result = await pool.query(
      `SELECT 
        id,
        entry_date::text as date,
        machine,
        color,
        customer,
        dc_no as "dcNo",
        weight,
        loading_time as "loadingTime",
        unloading_time as "unloadingTime",
        total_hours as "totalHours",
        process,
        remarks
      FROM dyeing_entries
      WHERE entry_date = $1::date
      ORDER BY loading_time ASC`,
      [reportDate]
    );

    const entries = result.rows;

    res.json({
      success: true,
      date: reportDate,
      count: entries.length,
      data: entries
    });
  } catch (error) {
    console.error('Error fetching daily report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch daily report',
      error: error.message
    });
  }
});

/**
 * POST /api/reports/daily/whatsapp
 * Send daily report via WhatsApp Business API
 */
router.post('/daily/whatsapp', async (req, res) => {
  try {
    const { date, phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required (format: 1234567890 with country code, no +)'
      });
    }

    const reportDate = date || new Date().toISOString().split('T')[0];

    // Fetch entries for the specified date
    const result = await pool.query(
      `SELECT 
        id,
        entry_date::text as date,
        machine,
        color,
        customer,
        dc_no as "dcNo",
        weight,
        loading_time as "loadingTime",
        unloading_time as "unloadingTime",
        total_hours as "totalHours",
        process,
        remarks
      FROM dyeing_entries
      WHERE entry_date = $1::date
      ORDER BY loading_time ASC`,
      [reportDate]
    );

    const entries = result.rows;

    console.log(`[WhatsApp Report] Preparing report for date: ${reportDate}`);
    console.log(`[WhatsApp Report] Found ${entries.length} entries`);
    console.log(`[WhatsApp Report] Sending to phone number: ${phoneNumber}`);

    // Format report message
    const message = whatsappService.formatDailyReport(entries, reportDate);
    console.log(`[WhatsApp Report] Message length: ${message.length} characters`);

    // Send WhatsApp message
    const sendResult = await whatsappService.sendMessage(phoneNumber, message);

    console.log(`[WhatsApp Report] Send result:`, {
      success: sendResult.success,
      messageId: sendResult.messageId,
      error: sendResult.error
    });

    if (sendResult.success) {
      const response = {
        success: true,
        message: 'Daily report sent via WhatsApp',
        date: reportDate,
        entriesCount: entries.length,
        messageId: sendResult.messageId
      };
      
      // Add warning if present
      if (sendResult.warning) {
        response.warning = sendResult.warning;
        console.log(`[WhatsApp Report] ⚠️  WARNING: ${sendResult.warning}`);
      }
      
      res.json(response);
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to send WhatsApp message',
        error: sendResult.error,
        errorDetails: sendResult.errorDetails,
        errorCode: sendResult.errorCode,
        troubleshooting: getTroubleshootingTips(sendResult.errorCode)
      });
    }
  } catch (error) {
    console.error('Error sending daily report via WhatsApp:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send daily report',
      error: error.message
    });
  }
});

/**
 * GET /api/whatsapp/status
 * Check WhatsApp API connection status
 */
router.get('/status', async (req, res) => {
  try {
    // Test API connection by getting phone number info
    const apiVersion = process.env.WHATSAPP_API_VERSION || 'v21.0';
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

    if (!phoneNumberId || !accessToken) {
      return res.status(400).json({
        success: false,
        connected: false,
        error: 'WhatsApp credentials not configured'
      });
    }

    const response = await axios.get(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      }
    );

    res.json({
      success: true,
      connected: true,
      phoneNumber: response.data.display_phone_number,
      phoneNumberId: phoneNumberId
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      connected: false,
      error: error.response?.data?.error?.message || error.message
    });
  }
});

/**
 * POST /api/reports/daily/whatsapp/bulk
 * Send daily report via WhatsApp to all configured phone numbers
 */
router.post('/daily/whatsapp/bulk', async (req, res) => {
  try {
    const { date } = req.body;
    const reportDate = date || new Date().toISOString().split('T')[0];

    // Fetch entries for the specified date
    const entriesResult = await pool.query(
      `SELECT 
        id,
        entry_date::text as date,
        machine,
        color,
        customer,
        dc_no as "dcNo",
        weight,
        loading_time as "loadingTime",
        unloading_time as "unloadingTime",
        total_hours as "totalHours",
        process,
        remarks
      FROM dyeing_entries
      WHERE entry_date = $1::date
      ORDER BY loading_time ASC`,
      [reportDate]
    );

    const entries = entriesResult.rows;

    // Fetch all configured WhatsApp phone numbers
    const phoneResult = await pool.query(
      `SELECT option_value as "phoneNumber"
       FROM config_options
       WHERE config_type = 'whatsapp_phone' AND is_active = true
       ORDER BY display_order ASC, option_value ASC`
    );

    const phoneNumbers = phoneResult.rows.map(row => row.phoneNumber);

    if (phoneNumbers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No WhatsApp phone numbers configured. Please add phone numbers in the Config page.'
      });
    }

    console.log(`[WhatsApp Bulk] Preparing report for date: ${reportDate}`);
    console.log(`[WhatsApp Bulk] Found ${entries.length} entries`);
    console.log(`[WhatsApp Bulk] Sending to ${phoneNumbers.length} phone number(s)`);

    // Format detailed caption for image
    const caption = whatsappService.formatImageCaption(entries, reportDate);

    // Generate table image
    console.log(`[WhatsApp Bulk] Generating table image...`);
    let imagePath;
    try {
      imagePath = await whatsappService.generateTableImage(entries, reportDate);
      console.log(`[WhatsApp Bulk] Image generated: ${imagePath}`);
    } catch (error) {
      console.error(`[WhatsApp Bulk] Error generating image:`, error);
      return res.status(500).json({
        success: false,
        message: 'Failed to generate report image',
        error: error.message
      });
    }

    // Send to all phone numbers (don't delete image after each send)
    const results = [];
    for (const phoneNumber of phoneNumbers) {
      try {
        console.log(`[WhatsApp Bulk] Sending image to: ${phoneNumber}`);
        // Don't delete image after each send - we'll delete it after all sends
        const sendResult = await whatsappService.sendImage(phoneNumber, imagePath, caption, false);
        results.push({
          phoneNumber,
          success: sendResult.success,
          messageId: sendResult.messageId,
          error: sendResult.error,
          errorDetails: sendResult.errorDetails
        });
      } catch (error) {
        console.error(`[WhatsApp Bulk] Error sending to ${phoneNumber}:`, error);
        results.push({
          phoneNumber,
          success: false,
          error: error.message
        });
      }
    }

    // Clean up image file after all sends are complete
    try {
      const fs = await import('fs');
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        console.log(`[WhatsApp Bulk] Cleaned up image file: ${imagePath}`);
      }
    } catch (cleanupError) {
      console.warn('[WhatsApp Bulk] Could not delete image file:', cleanupError);
    }

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    res.json({
      success: successCount > 0,
      message: `Sent to ${successCount} of ${phoneNumbers.length} number(s)`,
      date: reportDate,
      entriesCount: entries.length,
      totalNumbers: phoneNumbers.length,
      successCount,
      failureCount,
      results
    });
  } catch (error) {
    console.error('Error sending bulk WhatsApp report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send bulk WhatsApp report',
      error: error.message
    });
  }
});

export default router;

