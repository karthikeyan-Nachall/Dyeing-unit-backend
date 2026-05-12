import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const API_URL = process.env.API_URL || 'http://localhost:3001';
const PHONE_NUMBER = process.env.REPORT_PHONE_NUMBER; // Format: 1234567890 (no +)

async function sendDailyReport() {
  try {
    if (!PHONE_NUMBER) {
      console.error('❌ REPORT_PHONE_NUMBER environment variable is not set');
      process.exit(1);
    }

    console.log('📤 Sending daily report...');
    console.log(`📱 To: ${PHONE_NUMBER}`);
    console.log(`🌐 API URL: ${API_URL}`);
  
    const response = await axios.post(`${API_URL}/api/reports/daily/whatsapp`, {
      phoneNumber: PHONE_NUMBER
    });

    console.log('✅ Daily report sent successfully!');
    console.log(`📅 Date: ${response.data.date}`);
    console.log(`📊 Entries: ${response.data.entriesCount}`);
    console.log(`💬 Message ID: ${response.data.messageId}`);
  } catch (error) {
    console.error('❌ Error sending daily report:');
    if (error.response) {
      console.error(`   Status: ${error.response.status}`);
      console.error(`   Error: ${JSON.stringify(error.response.data, null, 2)}`);
    } else {
      console.error(`   Error: ${error.message}`);
    }
    process.exit(1);
  }
}

sendDailyReport();

