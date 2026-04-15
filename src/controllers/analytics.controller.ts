import {inject} from '@loopback/core';
import {
  get,
  param,
} from '@loopback/rest';
import {SfDataSource} from '../datasources';
import {authenticate} from '@loopback/authentication';

const parseWeight = (weightStr: string | null | undefined): number => {
  if (!weightStr) return 0;
  const match = String(weightStr).match(/(\d+\.?\d*)/);
  return match ? parseFloat(match[1]) : 0;
};

const isDayShift = (time: string | null | undefined): boolean => {
  if (!time) return false;
  const hour = parseInt(time.split(':')[0]);
  return hour >= 6 && hour < 18;
};

const countWeekdaysInMonth = (year: number, month: number): number => {
  let count = 0;
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  
  const current = new Date(firstDay);
  while (current <= lastDay) {
    const dayOfWeek = current.getDay(); 
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  return count;
};

@authenticate('jwt')
export class AnalyticsController {
  constructor(
    @inject('datasources.sf')
    public dataSource: SfDataSource,
  ) {}

  @get('/api/analytics/daily-weight')
  async getDailyWeight(
    @param.query.string('date') date: string,
  ): Promise<any> {
    try {
      if (!date) {
        return {
          success: false,
          message: 'Date parameter is required (format: YYYY-MM-DD)',
          statusCode: 400
        };
      }

      const result = await this.dataSource.execute(
        `SELECT weight, loading_time FROM dyeing_entries WHERE entry_date = $1`,
        [date]
      );

      let dayShiftWeight = 0;
      let nightShiftWeight = 0;
      let totalWeight = 0;

      result.forEach((row: any) => {
        const weight = parseWeight(row.weight);
        totalWeight += weight;
        
        if (isDayShift(row.loading_time)) {
          dayShiftWeight += weight;
        } else {
          nightShiftWeight += weight;
        }
      });

      return {
        success: true,
        date,
        data: {
          dayShiftWeight,
          nightShiftWeight,
          totalWeight,
          entryCount: result.length
        }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch daily weight statistics',
        error: error.message
      };
    }
  }

  @get('/api/analytics/weekly-weight')
  async getWeeklyWeight(
    @param.query.string('startDate') startDate: string,
  ): Promise<any> {
    try {
      if (!startDate) {
        return {
          success: false,
          message: 'Start date parameter is required (format: YYYY-MM-DD)',
          statusCode: 400
        };
      }

      const result = await this.dataSource.execute(
        `SELECT entry_date, weight, loading_time 
         FROM dyeing_entries 
         WHERE entry_date >= $1 AND entry_date < $1::date + INTERVAL '7 days' 
         ORDER BY entry_date`,
        [startDate]
      );

      let totalWeight = 0;
      const dailyBreakdown: Record<string, any> = {};

      result.forEach((row: any) => {
        const weight = parseWeight(row.weight);
        totalWeight += weight;
        
        const dateKey = new Date(row.entry_date).toISOString().split('T')[0];
        if (!dailyBreakdown[dateKey]) {
          dailyBreakdown[dateKey] = { total: 0, dayShift: 0, nightShift: 0, count: 0 };
        }
        
        dailyBreakdown[dateKey].total += weight;
        dailyBreakdown[dateKey].count += 1;
        
        if (isDayShift(row.loading_time)) {
          dailyBreakdown[dateKey].dayShift += weight;
        } else {
          dailyBreakdown[dateKey].nightShift += weight;
        }
      });

      const endDate = new Date(new Date(startDate).getTime() + 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      return {
        success: true,
        startDate,
        endDate,
        data: {
          totalWeight,
          entryCount: result.length,
          dailyBreakdown
        }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch weekly weight statistics',
        error: error.message
      };
    }
  }

  @get('/api/analytics/date-range-weight')
  async getDateRangeWeight(
    @param.query.string('startDate') startDate: string,
    @param.query.string('endDate') endDate: string,
  ): Promise<any> {
    try {
      if (!startDate || !endDate) {
        return {
          success: false,
          message: 'Both startDate and endDate parameters are required',
          statusCode: 400
        };
      }

      const result = await this.dataSource.execute(
        `SELECT weight, loading_time FROM dyeing_entries WHERE entry_date >= $1 AND entry_date <= $2`,
        [startDate, endDate]
      );

      let totalWeight = 0;
      let dayShiftWeight = 0;
      let nightShiftWeight = 0;

      result.forEach((row: any) => {
        const weight = parseWeight(row.weight);
        totalWeight += weight;
        
        if (isDayShift(row.loading_time)) {
          dayShiftWeight += weight;
        } else {
          nightShiftWeight += weight;
        }
      });

      return {
        success: true,
        startDate,
        endDate,
        data: {
          totalWeight,
          dayShiftWeight,
          nightShiftWeight,
          entryCount: result.length
        }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch date range weight statistics',
        error: error.message
      };
    }
  }

  @get('/api/analytics/overview')
  async getOverview(): Promise<any> {
    try {
      const result = await this.dataSource.execute(
        `SELECT COUNT(*) as total_entries, MIN(entry_date) as first_entry_date, MAX(entry_date) as last_entry_date FROM dyeing_entries`
      );

      const weightResult = await this.dataSource.execute(
        `SELECT weight, loading_time FROM dyeing_entries`
      );

      let totalWeight = 0;
      let dayShiftWeight = 0;
      let nightShiftWeight = 0;

      weightResult.forEach((row: any) => {
        const weight = parseWeight(row.weight);
        totalWeight += weight;
        
        if (isDayShift(row.loading_time)) {
          dayShiftWeight += weight;
        } else {
          nightShiftWeight += weight;
        }
      });

      return {
        success: true,
        data: {
          totalEntries: parseInt(result[0].total_entries),
          totalWeight,
          dayShiftWeight,
          nightShiftWeight,
          firstEntryDate: result[0].first_entry_date,
          lastEntryDate: result[0].last_entry_date
        }
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch overview statistics',
        error: error.message
      };
    }
  }

  @get('/api/analytics/process-distribution')
  async getProcessDistribution(
    @param.query.string('months') months?: string,
  ): Promise<any> {
    try {
      let query = `
        SELECT process, COUNT(*) as count,
          SUM(CASE WHEN weight ~ '^[0-9]+(\\.[0-9]+)?' THEN CAST(REGEXP_REPLACE(weight, '[^0-9.]', '', 'g') AS NUMERIC) ELSE 0 END) as total_weight
        FROM dyeing_entries
        WHERE process IS NOT NULL AND process != ''
      `;
      const queryParams: any[] = [];
      
      if (months) {
        const monthArray = months.split(',');
        const monthConditions = monthArray.map((month) => {
          queryParams.push(month.trim());
          return `TO_CHAR(entry_date, 'YYYY-MM') = $${queryParams.length}`;
        });
        query += ` AND (${monthConditions.join(' OR ')})`;
      }
      query += ` GROUP BY process ORDER BY count DESC`;

      const result = await this.dataSource.execute(query, queryParams);
      const totalCount = result.reduce((sum: number, row: any) => sum + parseInt(row.count), 0);

      const distribution = result.map((row: any) => ({
        process: row.process,
        count: parseInt(row.count),
        totalWeight: parseFloat(row.total_weight || 0),
        percentage: totalCount > 0 ? Math.round((parseInt(row.count) / totalCount) * 100) : 0
      }));

      return {
        success: true,
        data: distribution,
        totalEntries: totalCount
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch process distribution',
        error: error.message
      };
    }
  }

  @get('/api/analytics/customer-distribution')
  async getCustomerDistribution(
    @param.query.string('months') months?: string,
  ): Promise<any> {
    try {
      let query = `
        SELECT customer, COUNT(*) as count, COUNT(DISTINCT TO_CHAR(entry_date, 'YYYY-MM')) as month_count
        FROM dyeing_entries
        WHERE customer IS NOT NULL AND customer != ''
      `;
      const queryParams: any[] = [];
      
      if (months) {
        const monthArray = months.split(',');
        const monthConditions = monthArray.map((month) => {
          queryParams.push(month.trim());
          return `TO_CHAR(entry_date, 'YYYY-MM') = $${queryParams.length}`;
        });
        query += ` AND (${monthConditions.join(' OR ')})`;
      }
      query += ` GROUP BY customer ORDER BY count DESC`;

      const result = await this.dataSource.execute(query, queryParams);
      const totalCount = result.reduce((sum: number, row: any) => sum + parseInt(row.count), 0);

      const distribution = result.map((row: any) => ({
        customer: row.customer,
        count: parseInt(row.count),
        monthCount: parseInt(row.month_count),
        percentage: totalCount > 0 ? Math.round((parseInt(row.count) / totalCount) * 100) : 0
      }));

      return {
        success: true,
        data: distribution,
        totalEntries: totalCount
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch customer distribution',
        error: error.message
      };
    }
  }

  @get('/api/analytics/machine-utilization')
  async getMachineUtilization(
    @param.query.string('months') months?: string,
  ): Promise<any> {
    try {
      let query = `
        SELECT machine, entry_date, total_hours, weight
        FROM dyeing_entries
        WHERE machine IS NOT NULL AND machine != '' AND total_hours IS NOT NULL
      `;
      const queryParams: any[] = [];
      
      if (months) {
        const monthArray = months.split(',');
        const monthConditions = monthArray.map((month) => {
          queryParams.push(month.trim());
          return `TO_CHAR(entry_date, 'YYYY-MM') = $${queryParams.length}`;
        });
        query += ` AND (${monthConditions.join(' OR ')})`;
      }
      query += ` ORDER BY machine, entry_date`;
      
      const result = await this.dataSource.execute(query, queryParams);

      let targetYear, targetMonth;
      if (months && months.length > 0) {
        const firstMonth = months.split(',')[0];
        [targetYear, targetMonth] = firstMonth.trim().split('-').map(Number);
      } else {
        const now = new Date();
        targetYear = now.getFullYear();
        targetMonth = now.getMonth() + 1;
      }
      
      const numberOfWeekdays = countWeekdaysInMonth(targetYear, targetMonth);
      const availableTime = numberOfWeekdays * 24;

      const machineData: Record<string, any> = {};
      
      result.forEach((row: any) => {
        const machine = row.machine;
        if (!machineData[machine]) {
          machineData[machine] = { totalWeight: 0, busyTime: 0 };
        }
        
        const weight = parseWeight(row.weight);
        const totalHours = parseFloat(row.total_hours) || 0;
        
        machineData[machine].totalWeight += weight;
        machineData[machine].busyTime += totalHours;
      });

      const machineStats = Object.keys(machineData).map(machine => {
        const data = machineData[machine];
        const busyTime = data.busyTime;
        const idleTime = availableTime - busyTime;
        const utilizationPercentage = availableTime > 0 ? (busyTime / availableTime) * 100 : 0;

        return {
          machine,
          totalWeight: Math.round((data.totalWeight || 0) * 100) / 100,
          totalRunningTime: Math.round((busyTime || 0) * 100) / 100,
          totalIdleTime: Math.round((idleTime || 0) * 100) / 100,
          utilizationPercentage: Math.round((utilizationPercentage || 0) * 100) / 100
        };
      });

      machineStats.sort((a, b) => b.totalWeight - a.totalWeight);

      return {
        success: true,
        data: machineStats
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch machine utilization',
        error: error.message
      };
    }
  }

  @get('/api/analytics/color-distribution')
  async getColorDistribution(
    @param.query.string('months') months?: string,
  ): Promise<any> {
    try {
      let query = `
        SELECT color, COUNT(*) as count, COALESCE(SUM(CAST(REGEXP_REPLACE(weight, '[^0-9.]', '', 'g') AS NUMERIC)), 0) as total_weight
        FROM dyeing_entries
        WHERE color IS NOT NULL AND TRIM(color) != ''
      `;
      const queryParams: any[] = [];
      
      if (months) {
        const monthArray = months.split(',');
        const monthConditions = monthArray.map((month) => {
          queryParams.push(month.trim());
          return `TO_CHAR(entry_date, 'YYYY-MM') = $${queryParams.length}`;
        });
        query += ` AND (${monthConditions.join(' OR ')})`;
      }
      query += ` GROUP BY color ORDER BY total_weight DESC`;

      const result = await this.dataSource.execute(query, queryParams);
      const totalCount = result.reduce((sum: number, row: any) => sum + parseInt(row.count), 0);

      const distribution = result.map((row: any) => ({
        color: row.color,
        count: parseInt(row.count),
        totalWeight: parseFloat(row.total_weight || 0),
        percentage: totalCount > 0 ? Math.round((parseInt(row.count) / totalCount) * 100) : 0
      }));

      return {
        success: true,
        data: distribution,
        totalEntries: totalCount
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch color distribution',
        error: error.message
      };
    }
  }

  @get('/api/analytics/shift-distribution')
  async getShiftDistribution(
    @param.query.string('date') date: string,
  ): Promise<any> {
    try {
      if (!date) {
        return {
          success: false,
          message: 'Date parameter is required (format: YYYY-MM-DD)',
          statusCode: 400
        };
      }

      const result = await this.dataSource.execute(
        `SELECT loading_time FROM dyeing_entries WHERE entry_date = $1`,
        [date]
      );

      let dayShiftCount = 0;
      let nightShiftCount = 0;

      result.forEach((row: any) => {
        if (row.loading_time) {
          const hour = parseInt(row.loading_time.split(':')[0]);
          if (hour >= 6 && hour < 18) {
            dayShiftCount++;
          } else {
            nightShiftCount++;
          }
        }
      });

      const totalEntries = dayShiftCount + nightShiftCount;

      return {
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
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch shift distribution',
        error: error.message
      };
    }
  }
}
