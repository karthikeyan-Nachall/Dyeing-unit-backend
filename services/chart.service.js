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

