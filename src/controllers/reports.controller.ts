import {inject} from '@loopback/core';
import {
  get,
  post,
  requestBody,
  param,
} from '@loopback/rest';
import {SfDataSource} from '../datasources';
import {whatsappService} from '../services/whatsapp.service';
import {chartService} from '../services/chart.service';
import axios from 'axios';
import {authenticate} from '@loopback/authentication';

function getTroubleshootingTips(errorCode: number): string {
  const tips: Record<number, string> = {
    131047: 'This is the first message to this number. You must use a pre-approved message template. Free-form text messages only work within 24 hours after the user messages you.',
    131026: 'Phone number not in test list. For development, add this number to your test numbers list in Meta Business Manager → WhatsApp → API Setup → To section.',
    131031: 'Invalid phone number format. Ensure the number includes country code (e.g., 911234567890 for India, no + or spaces).',
    190: 'Invalid or expired access token. Check your WHATSAPP_ACCESS_TOKEN in .env file.',
    100: 'Invalid parameter. Check phone number format and ensure all required fields are provided.'
  };
  return tips[errorCode] || 'Check server logs for more details. Common issues: phone number not in test list, first message requires template, or invalid credentials.';
}

@authenticate('jwt')
export class ReportsController {
  constructor(
    @inject('datasources.sf')
    public dataSource: SfDataSource,
  ) {}

  @get('/api/reports/daily')
  async getDailyReport(
    @param.query.string('date') date?: string,
  ): Promise<any> {
    try {
      const reportDate = date || new Date().toISOString().split('T')[0];

      const entries = await this.dataSource.execute(
        `SELECT id, entry_date::text as date, machine, color, customer, dc_no as "dcNo", weight, loading_time as "loadingTime", unloading_time as "unloadingTime", total_hours as "totalHours", process, remarks
         FROM dyeing_entries
         WHERE entry_date = $1::date
         ORDER BY loading_time ASC`,
        [reportDate]
      );

      return {
        success: true,
        date: reportDate,
        count: entries.length,
        data: entries
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch daily report',
        error: error.message
      };
    }
  }

  @post('/api/reports/daily/whatsapp')
  async sendDailyWhatsapp(
    @requestBody() data: any,
  ): Promise<any> {
    try {
      const { date, phoneNumber } = data;

      if (!phoneNumber) {
        return {
          success: false,
          message: 'Phone number is required',
          statusCode: 400
        };
      }

      const reportDate = date || new Date().toISOString().split('T')[0];

      const entries = await this.dataSource.execute(
        `SELECT id, entry_date::text as date, machine, color, customer, dc_no as "dcNo", weight, loading_time as "loadingTime", unloading_time as "unloadingTime", total_hours as "totalHours", process, remarks
         FROM dyeing_entries
         WHERE entry_date = $1::date
         ORDER BY loading_time ASC`,
        [reportDate]
      );

      const message = whatsappService.formatDailyReport(entries, reportDate);
      const sendResult = await whatsappService.sendMessage(phoneNumber, message);

      if (sendResult.success) {
        const response: any = {
          success: true,
          message: 'Daily report sent via WhatsApp',
          date: reportDate,
          entriesCount: entries.length,
          messageId: sendResult.messageId
        };
        if (sendResult.warning) response.warning = sendResult.warning;
        return response;
      } else {
        return {
          success: false,
          message: 'Failed to send WhatsApp message',
          error: sendResult.error,
          errorDetails: sendResult.errorDetails,
          errorCode: sendResult.errorCode,
          troubleshooting: getTroubleshootingTips(sendResult.errorCode),
          statusCode: 500
        };
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to send daily report',
        error: error.message
      };
    }
  }

  @get('/api/whatsapp/status')
  async getWhatsappStatus(): Promise<any> {
    try {
      const apiVersion = process.env.WHATSAPP_API_VERSION || 'v21.0';
      const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
      const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

      if (!phoneNumberId || !accessToken) {
        return {
          success: false,
          connected: false,
          error: 'WhatsApp credentials not configured',
          statusCode: 400
        };
      }

      const response = await axios.get(
        `https://graph.facebook.com/${apiVersion}/${phoneNumberId}`,
        { headers: { 'Authorization': `Bearer ${accessToken}` } }
      );

      return {
        success: true,
        connected: true,
        phoneNumber: response.data.display_phone_number,
        phoneNumberId: phoneNumberId
      };
    } catch (error: any) {
      return {
        success: false,
        connected: false,
        error: error.response?.data?.error?.message || error.message,
        statusCode: 500
      };
    }
  }

  @post('/api/reports/daily/whatsapp/bulk')
  async sendDailyWhatsappBulk(
    @requestBody() bodyData: any,
  ): Promise<any> {
    try {
      const { date } = bodyData;
      const reportDate = date || new Date().toISOString().split('T')[0];

      const entries = await this.dataSource.execute(
        `SELECT id, entry_date::text as date, machine, color, customer, dc_no as "dcNo", weight, loading_time as "loadingTime", unloading_time as "unloadingTime", total_hours as "totalHours", process, remarks
         FROM dyeing_entries
         WHERE entry_date = $1::date
         ORDER BY loading_time ASC`,
        [reportDate]
      );

      const phoneResult = await this.dataSource.execute(
        `SELECT option_value as "phoneNumber"
         FROM config_options
         WHERE config_type = 'whatsapp_phone' AND is_active = true
         ORDER BY display_order ASC, option_value ASC`
      );

      const phoneNumbers = phoneResult.map((row: any) => row.phoneNumber);

      if (phoneNumbers.length === 0) {
        return {
          success: false,
          message: 'No WhatsApp phone numbers configured.',
          statusCode: 400
        };
      }

      if (entries.length === 0) {
        return {
          success: false,
          message: `No entries found for date ${reportDate}`,
          statusCode: 400
        };
      }

      const dateObj = new Date(reportDate);
      const formattedDate = dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

      let totalWeight = 0;
      let dayShiftWeight = 0;
      let nightShiftWeight = 0;

      entries.forEach((entry: any) => {
        const weightNum = parseFloat(entry.weight?.toString().replace(/[^0-9.]/g, '')) || 0;
        totalWeight += weightNum;
        
        let isDay = false;
        if (entry.loadingTime) {
          const hour = parseInt(entry.loadingTime.split(':')[0]);
          isDay = hour >= 6 && hour < 18;
        }

        if (isDay) dayShiftWeight += weightNum;
        else nightShiftWeight += weightNum;
      });

      const results = [];
      let summaryImagePath: string | null = null;

      try {
        summaryImagePath = await chartService.generateEntryTableImage(entries, `Dyeing Report - ${formattedDate}`);
        const imageMediaId = await whatsappService.uploadMedia(summaryImagePath);

        if (!imageMediaId || typeof imageMediaId !== 'string' || imageMediaId.trim() === '') {
          throw new Error('Failed to upload image: Media ID is empty');
        }

        const components = {
          header: [{ type: 'image', link: imageMediaId.trim() }],
          body: [
            { type: 'text', parameter_name: 'date', text: formattedDate },
            { type: 'text', parameter_name: 'total', text: `${totalWeight.toFixed(1)} kg` },
            { type: 'text', parameter_name: 'day', text: `${dayShiftWeight.toFixed(1)} kg` },
            { type: 'text', parameter_name: 'night', text: `${nightShiftWeight.toFixed(1)} kg` }
          ]
        };

        for (const phoneNumber of phoneNumbers) {
          try {
            const sendResult = await whatsappService.sendTemplateMessageWithComponents(
              phoneNumber,
              'dyeingunit_loading_unloading_report',
              'en',
              components
            );
            results.push({ phoneNumber, success: sendResult.success, ...sendResult });
          } catch (error: any) {
            results.push({ phoneNumber, success: false, error: error.message });
          }
        }

        if (summaryImagePath) chartService.cleanupImage(summaryImagePath);
      } catch (error) {
        if (summaryImagePath) chartService.cleanupImage(summaryImagePath);
        throw error;
      }

      const successCount = results.filter((r: any) => r.success).length;
      const failureCount = results.filter((r: any) => !r.success).length;

      return {
        success: successCount > 0,
        message: `Sent to ${successCount} of ${phoneNumbers.length} number(s)`,
        date: reportDate,
        entriesCount: entries.length,
        totalNumbers: phoneNumbers.length,
        successCount,
        failureCount,
        results
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to send bulk WhatsApp report',
        error: error.message
      };
    }
  }

  @post('/api/reports/charts/whatsapp')
  async sendChartsWhatsapp(
    @requestBody() bodyData: any,
  ): Promise<any> {
    try {
      const { year, month, charts } = bodyData;

      if (!year || !month) return { success: false, message: 'Year and month required', statusCode: 400 };
      if (!charts || !Array.isArray(charts) || charts.length === 0) return { success: false, message: 'Select charts', statusCode: 400 };

      const monthNum = parseInt(month);
      if (isNaN(monthNum) || monthNum < 1 || monthNum > 12) return { success: false, message: 'Invalid month', statusCode: 400 };

      const monthStr = `${year}-${String(monthNum).padStart(2, '0')}`;
      const monthName = new Date(parseInt(year), monthNum - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      const phoneResult = await this.dataSource.execute(
        `SELECT option_value as "phoneNumber" FROM config_options WHERE config_type = 'whatsapp_phone' AND is_active = true`
      );
      const phoneNumbers = phoneResult.map((r: any) => r.phoneNumber);

      if (phoneNumbers.length === 0) return { success: false, message: 'No numbers config', statusCode: 400 };

      const getColorHex = (name: string) => {
        const colorMap: any = { 'red': '#ef4444', 'blue': '#3b82f6', 'green': '#10b981' };
        return colorMap[name?.toLowerCase().trim()] || '#8884d8';
      };

      const results: any[] = [];
      const imagePaths: string[] = [];

      try {
        if (charts.includes('all')) {
          const processResult = await this.dataSource.execute(`SELECT process as name, COUNT(*) as value FROM dyeing_entries WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1 AND process IS NOT NULL AND process != '' GROUP BY process`, [monthStr]);
          const customerResult = await this.dataSource.execute(`SELECT customer as name, COUNT(*) as value FROM dyeing_entries WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1 AND customer IS NOT NULL AND customer != '' GROUP BY customer`, [monthStr]);
          const colorResult = await this.dataSource.execute(`SELECT color as name, COUNT(*) as value FROM dyeing_entries WHERE TO_CHAR(entry_date, 'YYYY-MM') = $1 AND color IS NOT NULL AND TRIM(color) != '' GROUP BY color`, [monthStr]);

          const calcPercentage = (data: any[]) => {
            const total = data.reduce((s, r) => s + parseInt(r.value), 0);
            return data.map(r => ({ ...r, value: parseInt(r.value), percentage: total > 0 ? Math.round((parseInt(r.value)/total)*100) : 0 }));
          };

          const pData = calcPercentage(processResult);
          const cData = calcPercentage(customerResult);
          const colData = calcPercentage(colorResult);

          const imagePath = await chartService.generateCombinedCharts(pData, cData, colData, monthName, getColorHex);
          imagePaths.push(imagePath);

          for (const phoneNumber of phoneNumbers) {
            try {
              const sendResult = await whatsappService.sendImage(phoneNumber, imagePath, `Distribution Charts for ${monthName}`, false);
              results.push({ phoneNumber, chartType: 'all', success: sendResult.success, ...sendResult });
            } catch (error: any) {
              results.push({ phoneNumber, chartType: 'all', success: false, error: error.message });
            }
          }
        } 
      } finally {
        imagePaths.forEach(p => chartService.cleanupImage(p));
      }

      const successCount = results.filter(r => r.success).length;

      return {
        success: successCount > 0,
        message: `Sent ${successCount} of ${results.length} chart(s)`,
        month: monthStr,
        monthName,
        totalNumbers: phoneNumbers.length,
        successCount,
        failureCount: results.length - successCount,
        results
      };
    } catch (error) {
      return { success: false, message: 'Failed to send charts', error: error.message, statusCode: 500 };
    }
  }
}
