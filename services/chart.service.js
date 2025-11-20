import { createCanvas } from 'canvas';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class ChartService {
  /**
   * Generate pie chart image
   * @param {Array} data - Array of {name, value, percentage}
   * @param {string} title - Chart title
   * @param {Array} colors - Array of color hex codes
   * @returns {string} - Path to generated image file
   */
  async generatePieChart(data, title, colors = []) {
    try {
      const width = 800;
      const height = 600;
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = 180;

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Title
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 24px "DejaVu Sans"';
      ctx.textAlign = 'center';
      ctx.fillText(title, centerX, 40);

      // Calculate total for percentage calculation
      const total = data.reduce((sum, item) => sum + item.value, 0);

      // Draw pie chart
      let currentAngle = -Math.PI / 2; // Start at top
      const defaultColors = [
        '#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899',
        '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6'
      ];

      data.forEach((item, index) => {
        const sliceAngle = (item.value / total) * 2 * Math.PI;
        const color = colors[index] || defaultColors[index % defaultColors.length];

        // Draw slice
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw percentage label on slice
        const labelAngle = currentAngle + sliceAngle / 2;
        const labelX = centerX + Math.cos(labelAngle) * (radius * 0.7);
        const labelY = centerY + Math.sin(labelAngle) * (radius * 0.7);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${item.percentage}%`, labelX, labelY);

        currentAngle += sliceAngle;
      });

      // Draw legend on the right
      const legendX = width - 200;
      const legendY = 100;
      const legendItemHeight = 30;
      const legendBoxSize = 20;
      const legendSpacing = 5;

      ctx.font = '12px "DejaVu Sans"';
      ctx.textAlign = 'left';

      data.forEach((item, index) => {
        const y = legendY + index * (legendItemHeight + legendSpacing);
        const color = colors[index] || defaultColors[index % defaultColors.length];

        // Color box
        ctx.fillStyle = color;
        ctx.fillRect(legendX, y, legendBoxSize, legendBoxSize);
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.strokeRect(legendX, y, legendBoxSize, legendBoxSize);

        // Label
        ctx.fillStyle = '#1f2937';
        ctx.fillText(item.name, legendX + legendBoxSize + 10, y + 14);
      });

      // Save image
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const imagePath = path.join(tempDir, `pie-chart-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(imagePath, buffer);

      return imagePath;
    } catch (error) {
      console.error('[Chart] Error generating pie chart:', error);
      throw error;
    }
  }

  /**
   * Generate combined chart image with three pie charts side by side
   * @param {Array} processData - Process distribution data
   * @param {Array} customerData - Customer distribution data
   * @param {Array} colorData - Color distribution data
   * @param {string} monthName - Month name for title
   * @param {Function} getColorHex - Function to get color hex from color name
   * @returns {string} - Path to generated image file
   */
  async generateCombinedCharts(processData, customerData, colorData, monthName, getColorHex = null) {
    try {
      const chartWidth = 600;
      const chartHeight = 500;
      const spacing = 50;
      const totalWidth = chartWidth * 3 + spacing * 4;
      const totalHeight = chartHeight + 400; // Extra space for main title and chart titles

      const canvas = createCanvas(totalWidth, totalHeight);
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      // Main title
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 32px "DejaVu Sans"';
      ctx.textAlign = 'center';
      ctx.fillText(`Distribution Charts - ${monthName}`, totalWidth / 2, 50);

      const defaultColors = [
        '#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899',
        '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6'
      ];

      // Helper function to draw a pie chart
      const drawPieChart = (data, title, startX, startY, width, height, colors = []) => {
        const centerX = startX + width / 2;
        const centerY = startY + height / 2;
        const radius = Math.min(width, height) * 0.25;
        
        // Chart title with background box for better visibility
        const titleY = startY + 50;
        const titleBoxHeight = 50;
        const titleBottom = titleY + titleBoxHeight / 2;
        
        // Draw title background
        ctx.fillStyle = '#f3f4f6';
        ctx.fillRect(startX + 20, titleY - 25, width - 40, titleBoxHeight);
        ctx.strokeStyle = '#d1d5db';
        ctx.lineWidth = 2;
        ctx.strokeRect(startX + 20, titleY - 25, width - 40, titleBoxHeight);
        
        // Chart title
        ctx.fillStyle = '#1f2937';
        ctx.font = 'bold 26px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, centerX, titleY);
        
        // Position chart well below the title box with clear spacing
        const spacingAfterTitle = 40; // Clear space between title box and chart
        const chartCenterY = titleBottom + spacingAfterTitle + radius;

        if (!data || data.length === 0) {
          ctx.fillStyle = '#6b7280';
          ctx.font = '16px "DejaVu Sans"';
          ctx.fillText('No data available', centerX, chartCenterY);
          return;
        }

        const total = data.reduce((sum, item) => sum + item.value, 0);
        if (total === 0) {
          ctx.fillStyle = '#6b7280';
          ctx.font = '16px "DejaVu Sans"';
          ctx.fillText('No data available', centerX, chartCenterY);
          return;
        }

        // Draw pie chart
        let currentAngle = -Math.PI / 2; // Start at top

        data.forEach((item, index) => {
          const sliceAngle = (item.value / total) * 2 * Math.PI;
          const color = colors[index] || defaultColors[index % defaultColors.length];

          // Draw slice
          ctx.beginPath();
          ctx.moveTo(centerX, chartCenterY);
          ctx.arc(centerX, chartCenterY, radius, currentAngle, currentAngle + sliceAngle);
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Draw percentage label on slice
          const labelAngle = currentAngle + sliceAngle / 2;
          const labelX = centerX + Math.cos(labelAngle) * (radius * 0.7);
          const labelY = chartCenterY + Math.sin(labelAngle) * (radius * 0.7);
          
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 14px "DejaVu Sans"';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${item.percentage}%`, labelX, labelY);

          currentAngle += sliceAngle;
        });

        // Draw legend below chart
        const legendStartY = chartCenterY + radius + 30;
        const legendItemHeight = 20;
        const legendBoxSize = 15;
        const maxLegendItems = Math.min(data.length, 8); // Limit legend items

        ctx.font = '11px "DejaVu Sans"';
        ctx.textAlign = 'left';

        data.slice(0, maxLegendItems).forEach((item, index) => {
          const y = legendStartY + index * legendItemHeight;
          const color = colors[index] || defaultColors[index % defaultColors.length];

          // Color box
          ctx.fillStyle = color;
          ctx.fillRect(startX + 20, y, legendBoxSize, legendBoxSize);
          ctx.strokeStyle = '#e5e7eb';
          ctx.lineWidth = 1;
          ctx.strokeRect(startX + 20, y, legendBoxSize, legendBoxSize);

          // Label (truncate if too long)
          const label = item.name.length > 20 ? item.name.substring(0, 17) + '...' : item.name;
          ctx.fillStyle = '#1f2937';
          ctx.fillText(`${label} (${item.percentage}%)`, startX + 40, y + 12);
        });

        if (data.length > maxLegendItems) {
          ctx.fillStyle = '#6b7280';
          ctx.font = '10px "DejaVu Sans"';
          ctx.fillText(`+${data.length - maxLegendItems} more`, startX + 40, legendStartY + maxLegendItems * legendItemHeight);
        }
      };

      // Draw Process Distribution chart
      const processColors = ['#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6'];
      drawPieChart(processData, 'Process Distribution', spacing, 180, chartWidth, chartHeight, processColors);

      // Draw Customer Distribution chart
      const customerColors = ['#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6'];
      drawPieChart(customerData, 'Customer Distribution', spacing * 2 + chartWidth, 180, chartWidth, chartHeight, customerColors);

      // Draw Color Distribution chart with actual colors
      const colorColors = colorData && colorData.length > 0
        ? colorData.map(item => {
            if (getColorHex) {
              return getColorHex(item.name);
            }
            // Fallback color mapping
            const colorMap = {
              'red': '#ef4444', 'green': '#10b981', 'blue': '#3b82f6', 'yellow': '#fbbf24',
              'orange': '#f97316', 'purple': '#a855f7', 'pink': '#ec4899', 'brown': '#92400e',
              'black': '#1f2937', 'white': '#f3f4f6', 'gray': '#6b7280', 'grey': '#6b7280'
            };
            const normalized = item.name.toLowerCase().trim();
            return colorMap[normalized] || defaultColors[0];
          })
        : defaultColors;
      drawPieChart(colorData, 'Color Distribution', spacing * 3 + chartWidth * 2, 180, chartWidth, chartHeight, colorColors);

      // Save image
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const imagePath = path.join(tempDir, `combined-charts-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(imagePath, buffer);

      return imagePath;
    } catch (error) {
      console.error('[Chart] Error generating combined charts:', error);
      throw error;
    }
  }

  /**
   * Clean up temporary image file
   * @param {string} imagePath - Path to image file
   */
  cleanupImage(imagePath) {
    try {
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    } catch (error) {
      console.warn('[Chart] Could not delete image file:', error);
    }
  }
}

export default new ChartService();

