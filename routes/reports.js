import express from 'express';
import pool from '../config/database.js';
import whatsappService from '../services/whatsapp.service.js';
import chartService from '../services/chart.service.js';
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

    // Format report message
    const message = whatsappService.formatDailyReport(entries, reportDate);
    console.log(`[WhatsApp Bulk] Message length: ${message.length} characters`);

    // Send to all phone numbers
    const results = [];
    for (const phoneNumber of phoneNumbers) {
      try {
        console.log(`[WhatsApp Bulk] Sending message to: ${phoneNumber}`);
        const sendResult = await whatsappService.sendMessage(phoneNumber, message);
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

/**
 * POST /api/reports/charts/whatsapp
 * Send pie chart image(s) via WhatsApp for a specific month/year
 * Body: { year, month, charts: ['process', 'customer', 'color', 'all'] }
 */
router.post('/charts/whatsapp', async (req, res) => {
  try {
    const { year, month, charts } = req.body;

    if (!year || !month) {
      return res.status(400).json({
        success: false,
        message: 'Year and month are required'
      });
    }

    if (!charts || !Array.isArray(charts) || charts.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one chart type must be selected'
      });
    }

    // Validate month (1-12)
    const monthNum = parseInt(month);
    if (isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
      return res.status(400).json({
        success: false,
        message: 'Month must be between 1 and 12'
      });
    }

    // Format month as YYYY-MM
    const monthStr = `${year}-${String(monthNum).padStart(2, '0')}`;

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

    console.log(`[Chart Report] Preparing charts for ${monthStr}`);
    console.log(`[Chart Report] Charts: ${charts.join(', ')}`);
    console.log(`[Chart Report] Sending to ${phoneNumbers.length} phone number(s)`);

    const monthName = new Date(parseInt(year), monthNum - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    // Check if "all" is selected - send consolidated chart
    const sendConsolidated = charts.includes('all');

    // Color mapping function (same as frontend)
    const getColorHex = (colorName) => {
      if (!colorName) return '#8884d8';
      
      const colorMap = {
        'red': '#ef4444', 'green': '#10b981', 'blue': '#3b82f6', 'yellow': '#fbbf24',
        'orange': '#f97316', 'purple': '#a855f7', 'pink': '#ec4899', 'brown': '#92400e',
        'black': '#1f2937', 'white': '#f3f4f6', 'gray': '#6b7280', 'grey': '#6b7280',
        'navy': '#1e3a8a', 'maroon': '#991b1b', 'olive': '#65a30d', 'lime': '#84cc16',
        'aqua': '#06b6d4', 'cyan': '#06b6d4', 'teal': '#14b8a6', 'indigo': '#6366f1',
        'violet': '#8b5cf6', 'magenta': '#d946ef', 'coral': '#fb7185', 'salmon': '#fda4af',
        'gold': '#fbbf24', 'silver': '#9ca3af', 'beige': '#f5f5dc', 'tan': '#d2b48c',
        'khaki': '#c3b091', 'turquoise': '#14b8a6', 'lavender': '#c4b5fd', 'plum': '#a855f7',
        'peach': '#fecaca', 'mint': '#6ee7b7', 'cream': '#fef3c7', 'ivory': '#fffbeb',
        'charcoal': '#374151', 'burgundy': '#7f1d1d', 'emerald': '#10b981', 'sapphire': '#2563eb',
        'ruby': '#dc2626', 'amber': '#f59e0b',
      };
      
      const normalized = colorName.toLowerCase().trim();
      
      if (colorMap[normalized]) {
        return colorMap[normalized];
      }
      
      for (const [key, value] of Object.entries(colorMap)) {
        if (normalized.includes(key)) {
          return value;
        }
      }
      
      if (normalized.startsWith('#') && normalized.length === 7) {
        return normalized;
      }
      
      let hash = 0;
      for (let i = 0; i < normalized.length; i++) {
        hash = normalized.charCodeAt(i) + ((hash << 5) - hash);
      }
      const hue = Math.abs(hash % 360);
      return `hsl(${hue}, 70%, 50%)`;
    };

    const results = [];
    const imagePaths = [];

    try {
      if (sendConsolidated) {
        // Send consolidated chart with all three charts
        // Fetch Process Distribution data
        const processResult = await pool.query(
          `SELECT 
            process,
            COUNT(*) as count
          FROM dyeing_entries
          WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1
            AND process IS NOT NULL AND process != ''
          GROUP BY process
          ORDER BY count DESC`,
          [monthStr]
        );

        const processTotalCount = processResult.rows.reduce((sum, row) => sum + parseInt(row.count), 0);
        const processData = processResult.rows.map(row => ({
          name: row.process,
          value: parseInt(row.count),
          percentage: processTotalCount > 0 ? Math.round((parseInt(row.count) / processTotalCount) * 100) : 0
        }));

        // Fetch Customer Distribution data
        const customerResult = await pool.query(
          `SELECT 
            customer,
            COUNT(*) as count
          FROM dyeing_entries
          WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1
            AND customer IS NOT NULL AND customer != ''
          GROUP BY customer
          ORDER BY count DESC`,
          [monthStr]
        );

        const customerTotalCount = customerResult.rows.reduce((sum, row) => sum + parseInt(row.count), 0);
        const customerData = customerResult.rows.map(row => ({
          name: row.customer,
          value: parseInt(row.count),
          percentage: customerTotalCount > 0 ? Math.round((parseInt(row.count) / customerTotalCount) * 100) : 0
        }));

        // Fetch Color Distribution data
        const colorResult = await pool.query(
          `SELECT 
            color,
            COUNT(*) as count
          FROM dyeing_entries
          WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1
            AND color IS NOT NULL AND TRIM(color) != ''
          GROUP BY color
          ORDER BY count DESC`,
          [monthStr]
        );

        const colorTotalCount = colorResult.rows.reduce((sum, row) => sum + parseInt(row.count), 0);
        const colorData = colorResult.rows.map(row => ({
          name: row.color,
          value: parseInt(row.count),
          percentage: colorTotalCount > 0 ? Math.round((parseInt(row.count) / colorTotalCount) * 100) : 0
        }));

        // Generate combined chart image
        const imagePath = await chartService.generateCombinedCharts(processData, customerData, colorData, monthName, getColorHex);
        imagePaths.push(imagePath);

        const caption = `Distribution Charts for ${monthName}`;

        // Send to all phone numbers
        for (const phoneNumber of phoneNumbers) {
          try {
            console.log(`[Chart Report] Sending combined charts to: ${phoneNumber}`);
            const sendResult = await whatsappService.sendImage(phoneNumber, imagePath, caption, false);
            results.push({
              phoneNumber,
              chartType: 'all',
              success: sendResult.success,
              messageId: sendResult.messageId,
              error: sendResult.error
            });
          } catch (error) {
            console.error(`[Chart Report] Error sending combined charts to ${phoneNumber}:`, error);
            results.push({
              phoneNumber,
              chartType: 'all',
              success: false,
              error: error.message
            });
          }
        }
      } else {
        // Send individual charts based on selection
        // Process Chart
        if (charts.includes('process')) {
          const processResult = await pool.query(
            `SELECT 
              process,
              COUNT(*) as count
            FROM dyeing_entries
            WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1
              AND process IS NOT NULL AND process != ''
            GROUP BY process
            ORDER BY count DESC`,
            [monthStr]
          );

          const processTotalCount = processResult.rows.reduce((sum, row) => sum + parseInt(row.count), 0);
          const processData = processResult.rows.map(row => ({
            name: row.process,
            value: parseInt(row.count),
            percentage: processTotalCount > 0 ? Math.round((parseInt(row.count) / processTotalCount) * 100) : 0
          }));

          if (processData.length > 0) {
            const imagePath = await chartService.generatePieChart(
              processData,
              `Process Distribution - ${monthName}`,
              ['#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6']
            );
            imagePaths.push(imagePath);

            const caption = `Process Distribution data for ${monthName}`;

            for (const phoneNumber of phoneNumbers) {
              try {
                console.log(`[Chart Report] Sending process chart to: ${phoneNumber}`);
                const sendResult = await whatsappService.sendImage(phoneNumber, imagePath, caption, false);
                results.push({
                  phoneNumber,
                  chartType: 'process',
                  success: sendResult.success,
                  messageId: sendResult.messageId,
                  error: sendResult.error
                });
              } catch (error) {
                console.error(`[Chart Report] Error sending process chart to ${phoneNumber}:`, error);
                results.push({
                  phoneNumber,
                  chartType: 'process',
                  success: false,
                  error: error.message
                });
              }
            }
          }
        }

        // Customer Chart
        if (charts.includes('customer')) {
          const customerResult = await pool.query(
            `SELECT 
              customer,
              COUNT(*) as count
            FROM dyeing_entries
            WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1
              AND customer IS NOT NULL AND customer != ''
            GROUP BY customer
            ORDER BY count DESC`,
            [monthStr]
          );

          const customerTotalCount = customerResult.rows.reduce((sum, row) => sum + parseInt(row.count), 0);
          const customerData = customerResult.rows.map(row => ({
            name: row.customer,
            value: parseInt(row.count),
            percentage: customerTotalCount > 0 ? Math.round((parseInt(row.count) / customerTotalCount) * 100) : 0
          }));

          if (customerData.length > 0) {
            const imagePath = await chartService.generatePieChart(
              customerData,
              `Customer Distribution - ${monthName}`,
              ['#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6']
            );
            imagePaths.push(imagePath);

            const caption = `Customer Data for ${monthName}`;

            for (const phoneNumber of phoneNumbers) {
              try {
                console.log(`[Chart Report] Sending customer chart to: ${phoneNumber}`);
                const sendResult = await whatsappService.sendImage(phoneNumber, imagePath, caption, false);
                results.push({
                  phoneNumber,
                  chartType: 'customer',
                  success: sendResult.success,
                  messageId: sendResult.messageId,
                  error: sendResult.error
                });
              } catch (error) {
                console.error(`[Chart Report] Error sending customer chart to ${phoneNumber}:`, error);
                results.push({
                  phoneNumber,
                  chartType: 'customer',
                  success: false,
                  error: error.message
                });
              }
            }
          }
        }

        // Color Chart
        if (charts.includes('color')) {
          const colorResult = await pool.query(
            `SELECT 
              color,
              COUNT(*) as count
            FROM dyeing_entries
            WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1
              AND color IS NOT NULL AND TRIM(color) != ''
            GROUP BY color
            ORDER BY count DESC`,
            [monthStr]
          );

          const colorTotalCount = colorResult.rows.reduce((sum, row) => sum + parseInt(row.count), 0);
          const colorData = colorResult.rows.map(row => ({
            name: row.color,
            value: parseInt(row.count),
            percentage: colorTotalCount > 0 ? Math.round((parseInt(row.count) / colorTotalCount) * 100) : 0
          }));

          if (colorData.length > 0) {
            // Use actual colors for color chart
            const colorColors = colorData.map(item => getColorHex(item.name));
            const imagePath = await chartService.generatePieChart(
              colorData,
              `Color Distribution - ${monthName}`,
              colorColors
            );
            imagePaths.push(imagePath);

            const caption = `Color Distribution data for ${monthName}`;

            for (const phoneNumber of phoneNumbers) {
              try {
                console.log(`[Chart Report] Sending color chart to: ${phoneNumber}`);
                const sendResult = await whatsappService.sendImage(phoneNumber, imagePath, caption, false);
                results.push({
                  phoneNumber,
                  chartType: 'color',
                  success: sendResult.success,
                  messageId: sendResult.messageId,
                  error: sendResult.error
                });
              } catch (error) {
                console.error(`[Chart Report] Error sending color chart to ${phoneNumber}:`, error);
                results.push({
                  phoneNumber,
                  chartType: 'color',
                  success: false,
                  error: error.message
                });
              }
            }
          }
        }
      }

      // Clean up image files
      imagePaths.forEach(path => {
        chartService.cleanupImage(path);
      });

      const successCount = results.filter(r => r.success).length;
      const failureCount = results.filter(r => !r.success).length;

      res.json({
        success: successCount > 0,
        message: `Sent ${successCount} of ${results.length} chart(s)`,
        month: monthStr,
        monthName,
        totalNumbers: phoneNumbers.length,
        successCount,
        failureCount,
        results
      });
    } catch (error) {
      // Clean up image files on error
      imagePaths.forEach(path => {
        chartService.cleanupImage(path);
      });
      throw error;
    }
  } catch (error) {
    console.error('Error sending chart report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send chart report',
      error: error.message
    });
  }
});

export default router;

