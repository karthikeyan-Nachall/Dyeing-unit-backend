import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

/**
 * Helper function to parse weight string (e.g., "500 kg" -> 500)
 */
const parseWeight = (weightStr) => {
  if (!weightStr) return 0;
  const match = weightStr.match(/(\d+\.?\d*)/);
  return match ? parseFloat(match[1]) : 0;
};

/**
 * Helper function to check if time is in day shift (6 AM - 6 PM)
 */
const isDayShift = (time) => {
  if (!time) return false;
  const hour = parseInt(time.split(':')[0]);
  return hour >= 6 && hour < 18;
};

/**
 * GET /api/analytics/daily-weight
 * Get weight statistics for a specific date
 * Query params: date (YYYY-MM-DD)
 */
router.get('/daily-weight', async (req, res) => {
  try {
    const { date } = req.query;
    
    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date parameter is required (format: YYYY-MM-DD)'
      });
    }

    const result = await pool.query(
      `SELECT 
        weight,
        loading_time
      FROM dyeing_entries
      WHERE entry_date = $1`,
      [date]
    );

    let dayShiftWeight = 0;
    let nightShiftWeight = 0;
    let totalWeight = 0;

    result.rows.forEach(row => {
      const weight = parseWeight(row.weight);
      totalWeight += weight;
      
      if (isDayShift(row.loading_time)) {
        dayShiftWeight += weight;
      } else {
        nightShiftWeight += weight;
      }
    });

    res.json({
      success: true,
      date,
      data: {
        dayShiftWeight,
        nightShiftWeight,
        totalWeight,
        entryCount: result.rows.length
      }
    });
  } catch (error) {
    console.error('Error fetching daily weight:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch daily weight statistics',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/weekly-weight
 * Get total weight for a week (7 days from start date)
 * Query params: startDate (YYYY-MM-DD)
 */
router.get('/weekly-weight', async (req, res) => {
  try {
    const { startDate } = req.query;
    
    if (!startDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date parameter is required (format: YYYY-MM-DD)'
      });
    }

    const result = await pool.query(
      `SELECT 
        entry_date,
        weight,
        loading_time
      FROM dyeing_entries
      WHERE entry_date >= $1 
        AND entry_date < $1::date + INTERVAL '7 days'
      ORDER BY entry_date`,
      [startDate]
    );

    let totalWeight = 0;
    const dailyBreakdown = {};

    result.rows.forEach(row => {
      const weight = parseWeight(row.weight);
      totalWeight += weight;
      
      const dateKey = row.entry_date.toISOString().split('T')[0];
      if (!dailyBreakdown[dateKey]) {
        dailyBreakdown[dateKey] = {
          total: 0,
          dayShift: 0,
          nightShift: 0,
          count: 0
        };
      }
      
      dailyBreakdown[dateKey].total += weight;
      dailyBreakdown[dateKey].count += 1;
      
      if (isDayShift(row.loading_time)) {
        dailyBreakdown[dateKey].dayShift += weight;
      } else {
        dailyBreakdown[dateKey].nightShift += weight;
      }
    });

    res.json({
      success: true,
      startDate,
      endDate: new Date(new Date(startDate).getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      data: {
        totalWeight,
        entryCount: result.rows.length,
        dailyBreakdown
      }
    });
  } catch (error) {
    console.error('Error fetching weekly weight:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch weekly weight statistics',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/date-range-weight
 * Get weight statistics for a date range
 * Query params: startDate, endDate (YYYY-MM-DD)
 */
router.get('/date-range-weight', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Both startDate and endDate parameters are required'
      });
    }

    const result = await pool.query(
      `SELECT 
        weight,
        loading_time
      FROM dyeing_entries
      WHERE entry_date >= $1 AND entry_date <= $2`,
      [startDate, endDate]
    );

    let totalWeight = 0;
    let dayShiftWeight = 0;
    let nightShiftWeight = 0;

    result.rows.forEach(row => {
      const weight = parseWeight(row.weight);
      totalWeight += weight;
      
      if (isDayShift(row.loading_time)) {
        dayShiftWeight += weight;
      } else {
        nightShiftWeight += weight;
      }
    });

    res.json({
      success: true,
      startDate,
      endDate,
      data: {
        totalWeight,
        dayShiftWeight,
        nightShiftWeight,
        entryCount: result.rows.length
      }
    });
  } catch (error) {
    console.error('Error fetching date range weight:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch date range weight statistics',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/overview
 * Get overall statistics
 */
router.get('/overview', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total_entries,
        MIN(entry_date) as first_entry_date,
        MAX(entry_date) as last_entry_date
      FROM dyeing_entries`
    );

    const weightResult = await pool.query(
      `SELECT weight, loading_time FROM dyeing_entries`
    );

    let totalWeight = 0;
    let dayShiftWeight = 0;
    let nightShiftWeight = 0;

    weightResult.rows.forEach(row => {
      const weight = parseWeight(row.weight);
      totalWeight += weight;
      
      if (isDayShift(row.loading_time)) {
        dayShiftWeight += weight;
      } else {
        nightShiftWeight += weight;
      }
    });

    res.json({
      success: true,
      data: {
        totalEntries: parseInt(result.rows[0].total_entries),
        totalWeight,
        dayShiftWeight,
        nightShiftWeight,
        firstEntryDate: result.rows[0].first_entry_date,
        lastEntryDate: result.rows[0].last_entry_date
      }
    });
  } catch (error) {
    console.error('Error fetching overview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch overview statistics',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/process-distribution
 * Get process distribution statistics
 * Query params: months (comma-separated YYYY-MM format, e.g., "2024-01,2024-02")
 */
router.get('/process-distribution', async (req, res) => {
  try {
    const { months } = req.query;
    
    let query = `
      SELECT 
        process,
        COUNT(*) as count,
        SUM(CASE 
          WHEN weight ~ '^[0-9]+(\\.[0-9]+)?' 
          THEN CAST(REGEXP_REPLACE(weight, '[^0-9.]', '', 'g') AS NUMERIC)
          ELSE 0 
        END) as total_weight
      FROM dyeing_entries
      WHERE process IS NOT NULL AND process != ''
    `;
    
    const queryParams = [];
    
    // Add month filter if provided
    if (months) {
      const monthArray = Array.isArray(months) ? months : months.split(',');
      const monthConditions = monthArray.map((month, index) => {
        queryParams.push(month.trim());
        return `TO_CHAR(entry_date, 'YYYY-MM') = $${queryParams.length}`;
      });
      query += ` AND (${monthConditions.join(' OR ')})`;
    }
    
    query += ` GROUP BY process ORDER BY count DESC`;

    const result = await pool.query(query, queryParams);

    const totalCount = result.rows.reduce((sum, row) => sum + parseInt(row.count), 0);

    const distribution = result.rows.map(row => ({
      process: row.process,
      count: parseInt(row.count),
      totalWeight: parseFloat(row.total_weight || 0),
      percentage: totalCount > 0 ? Math.round((parseInt(row.count) / totalCount) * 100) : 0
    }));

    res.json({
      success: true,
      data: distribution,
      totalEntries: totalCount
    });
  } catch (error) {
    console.error('Error fetching process distribution:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch process distribution',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/customer-distribution
 * Get customer distribution statistics by month
 * Query params: months (comma-separated YYYY-MM format, e.g., "2024-01,2024-02")
 */
router.get('/customer-distribution', async (req, res) => {
  try {
    const { months } = req.query;
    
    let query = `
      SELECT 
        customer,
        COUNT(*) as count,
        COUNT(DISTINCT TO_CHAR(entry_date, 'YYYY-MM')) as month_count
      FROM dyeing_entries
      WHERE customer IS NOT NULL AND customer != ''
    `;
    
    const queryParams = [];
    
    // Add month filter if provided
    if (months) {
      const monthArray = Array.isArray(months) ? months : months.split(',');
      const monthConditions = monthArray.map((month, index) => {
        queryParams.push(month.trim());
        return `TO_CHAR(entry_date, 'YYYY-MM') = $${queryParams.length}`;
      });
      query += ` AND (${monthConditions.join(' OR ')})`;
    }
    
    query += ` GROUP BY customer ORDER BY count DESC`;

    const result = await pool.query(query, queryParams);

    const totalCount = result.rows.reduce((sum, row) => sum + parseInt(row.count), 0);

    const distribution = result.rows.map(row => ({
      customer: row.customer,
      count: parseInt(row.count),
      monthCount: parseInt(row.month_count),
      percentage: totalCount > 0 ? Math.round((parseInt(row.count) / totalCount) * 100) : 0
    }));

    res.json({
      success: true,
      data: distribution,
      totalEntries: totalCount
    });
  } catch (error) {
    console.error('Error fetching customer distribution:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customer distribution',
      error: error.message
    });
  }
});

/**
 * Helper function to count weekdays (Mon-Fri) in a month
 */
const countWeekdaysInMonth = (year, month) => {
  let count = 0;
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  
  const current = new Date(firstDay);
  while (current <= lastDay) {
    const dayOfWeek = current.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    // Count only Monday (1) through Friday (5)
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
};

/**
 * GET /api/analytics/machine-utilization
 * Get machine utilization statistics with total weight, busy time, idle time, and utilization percentage
 * Query params: months (comma-separated YYYY-MM format, e.g., "2024-01")
 */
router.get('/machine-utilization', async (req, res) => {
  try {
    const { months } = req.query;
    
    let query = `
      SELECT 
        machine,
        entry_date,
        total_hours,
        weight
      FROM dyeing_entries
      WHERE machine IS NOT NULL AND machine != ''
        AND total_hours IS NOT NULL
    `;
    
    const queryParams = [];
    
    // Add month filter if provided
    if (months) {
      const monthArray = Array.isArray(months) ? months : months.split(',');
      const monthConditions = monthArray.map((month) => {
        queryParams.push(month.trim());
        return `TO_CHAR(entry_date, 'YYYY-MM') = $${queryParams.length}`;
      });
      query += ` AND (${monthConditions.join(' OR ')})`;
    }
    
    query += ` ORDER BY machine, entry_date`;
    
    const result = await pool.query(query, queryParams);

    // Determine the month for calculation
    let targetYear, targetMonth;
    if (months && months.length > 0) {
      const firstMonth = Array.isArray(months) ? months[0] : months.split(',')[0];
      [targetYear, targetMonth] = firstMonth.trim().split('-').map(Number);
    } else {
      // If no month filter, use current month
      const now = new Date();
      targetYear = now.getFullYear();
      targetMonth = now.getMonth() + 1;
    }
    
    // Calculate available time: all weekdays in the month × 24 hours
    const numberOfWeekdays = countWeekdaysInMonth(targetYear, targetMonth);
    const availableTime = numberOfWeekdays * 24;

    // Group entries by machine
    const machineData = {};
    
    result.rows.forEach(row => {
      const machine = row.machine;
      if (!machineData[machine]) {
        machineData[machine] = {
          totalWeight: 0,
          busyTime: 0
        };
      }
      
      const weight = parseWeight(row.weight);
      const totalHours = parseFloat(row.total_hours) || 0;
      
      machineData[machine].totalWeight += weight;
      machineData[machine].busyTime += totalHours;
    });

    // Calculate metrics for each machine
    const machineStats = Object.keys(machineData).map(machine => {
      const data = machineData[machine];
      
      // Busy Time = Sum of all total_hours for that month
      const busyTime = data.busyTime;
      
      // Idle Time = Available Time - Busy Time
      const idleTime = availableTime - busyTime;
      
      // Utilization % = (Busy Time / Available Time) × 100
      const utilizationPercentage = availableTime > 0 
        ? (busyTime / availableTime) * 100 
        : 0;

      return {
        machine,
        totalWeight: Math.round((data.totalWeight || 0) * 100) / 100,
        totalRunningTime: Math.round((busyTime || 0) * 100) / 100,
        totalIdleTime: Math.round((idleTime || 0) * 100) / 100,
        utilizationPercentage: Math.round((utilizationPercentage || 0) * 100) / 100
      };
    });

    // Sort by total weight descending
    machineStats.sort((a, b) => b.totalWeight - a.totalWeight);

    res.json({
      success: true,
      data: machineStats
    });
  } catch (error) {
    console.error('Error fetching machine utilization:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch machine utilization',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/color-distribution
 * Get color distribution statistics by month
 * Query params: months (comma-separated YYYY-MM format, e.g., "2024-01,2024-02")
 */
router.get('/color-distribution', async (req, res) => {
  try {
    const { months } = req.query;
    
    let query = `
      SELECT 
        color,
        COUNT(*) as count,
        COALESCE(SUM(weight), 0) as total_weight
      FROM dyeing_entries
      WHERE color IS NOT NULL AND TRIM(color) != ''
    `;
    
    const queryParams = [];
    
    // Add month filter if provided
    if (months) {
      const monthArray = Array.isArray(months) ? months : months.split(',');
      const monthConditions = monthArray.map((month, index) => {
        queryParams.push(month.trim());
        return `TO_CHAR(entry_date, 'YYYY-MM') = $${queryParams.length}`;
      });
      query += ` AND (${monthConditions.join(' OR ')})`;
    }
    
    query += ` GROUP BY color ORDER BY total_weight DESC`;

    const result = await pool.query(query, queryParams);

    console.log(`[Color Distribution] Query params:`, queryParams);
    console.log(`[Color Distribution] Result rows:`, result.rows.length);

    const totalCount = result.rows.reduce((sum, row) => sum + parseInt(row.count), 0);

    const distribution = result.rows.map(row => ({
      color: row.color,
      count: parseInt(row.count),
      totalWeight: parseFloat(row.total_weight || 0),
      percentage: totalCount > 0 ? Math.round((parseInt(row.count) / totalCount) * 100) : 0
    }));

    res.json({
      success: true,
      data: distribution,
      totalEntries: totalCount
    });
  } catch (error) {
    console.error('Error fetching color distribution:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch color distribution',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/shift-distribution?date=YYYY-MM-DD
 * Get shift distribution (day vs night) for a specific date
 */
router.get('/shift-distribution', async (req, res) => {
  try {
    const { date } = req.query;
    
    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date parameter is required (format: YYYY-MM-DD)'
      });
    }

    // Query to get entries for the specified date
    const result = await pool.query(
      `SELECT 
        loading_time
       FROM dyeing_entries
       WHERE entry_date = $1`,
      [date]
    );

    // Categorize entries into day shift (6 AM - 6 PM) and night shift (6 PM - 6 AM)
    let dayShiftCount = 0;
    let nightShiftCount = 0;

    result.rows.forEach(row => {
      if (row.loading_time) {
        const hour = parseInt(row.loading_time.split(':')[0]);
        // Day shift: 06:00 - 17:59
        // Night shift: 18:00 - 05:59
        if (hour >= 6 && hour < 18) {
          dayShiftCount++;
        } else {
          nightShiftCount++;
        }
      }
    });

    const totalEntries = dayShiftCount + nightShiftCount;

    res.json({
      success: true,
      data: {
        date,
        totalEntries,
        dayShift: {
          count: dayShiftCount,
          percentage: totalEntries > 0 ? Math.round((dayShiftCount / totalEntries) * 100) : 0
        },
        nightShift: {
          count: nightShiftCount,
          percentage: totalEntries > 0 ? Math.round((nightShiftCount / totalEntries) * 100) : 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching shift distribution:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch shift distribution',
      error: error.message
    });
  }
});

export default router;

