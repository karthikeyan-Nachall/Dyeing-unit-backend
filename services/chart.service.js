import { createCanvas, loadImage } from 'canvas';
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
      const height = 700; // Match bar chart height for better alignment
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

        // Draw weight label on slice
        const labelAngle = currentAngle + sliceAngle / 2;
        const labelX = centerX + Math.cos(labelAngle) * (radius * 0.7);
        const labelY = centerY + Math.sin(labelAngle) * (radius * 0.7);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // Format weight: if >= 1000, show in K format, otherwise show with 1 decimal
        const weightText = item.value >= 1000 
          ? `${(item.value / 1000).toFixed(1)}K kg`
          : `${item.value.toFixed(1)} kg`;
        ctx.fillText(weightText, labelX, labelY);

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

        // Label with weight
        ctx.fillStyle = '#1f2937';
        const weightText = item.value >= 1000 
          ? `${(item.value / 1000).toFixed(1)}K kg`
          : `${item.value.toFixed(1)} kg`;
        ctx.fillText(`${item.name} (${weightText})`, legendX + legendBoxSize + 10, y + 14);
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
   * Generate table image from entry data
   * @param {Array} entries - Array of entry objects with date, machine, color, customer, dcNo, weight
   * @param {string} title - Title for the table
   * @returns {string} - Path to generated image file
   */
  async generateEntryTableImage(entries, title = 'Dyeing Entry Data') {
    try {
      if (!entries || entries.length === 0) {
        throw new Error('No entries provided');
      }

      const padding = 40;
      const rowHeight = 40;
      const headerHeight = 50;
      const cellPadding = 10;
      
      // Column widths
      const colWidths = {
        date: 100,
        machine: 100,
        color: 100,
        customer: 120,
        dcNo: 100,
        weight: 80
      };
      
      const totalWidth = Object.values(colWidths).reduce((sum, w) => sum + w, 0) + (padding * 2);
      const totalHeight = headerHeight + (entries.length * rowHeight) + (padding * 2);
      
      const canvas = createCanvas(totalWidth, totalHeight);
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      // Title
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 20px "DejaVu Sans"';
      ctx.textAlign = 'center';
      ctx.fillText(title, totalWidth / 2, 30);

      // Table header background
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(padding, padding + 25, totalWidth - (padding * 2), headerHeight);

      // Draw header
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 12px "DejaVu Sans"';
      ctx.textAlign = 'left';
      
      let currentX = padding + cellPadding;
      const headerY = padding + 25 + (headerHeight / 2) + 5;
      
      ctx.fillText('Date', currentX, headerY);
      currentX += colWidths.date;
      
      ctx.fillText('Machine', currentX, headerY);
      currentX += colWidths.machine;
      
      ctx.fillText('Color', currentX, headerY);
      currentX += colWidths.color;
      
      ctx.fillText('Customer', currentX, headerY);
      currentX += colWidths.customer;
      
      ctx.fillText('DC No', currentX, headerY);
      currentX += colWidths.dcNo;
      
      ctx.fillText('Weight', currentX, headerY);

      // Draw rows
      ctx.font = '11px "DejaVu Sans"';
      ctx.fillStyle = '#374151';
      
      entries.forEach((entry, index) => {
        const rowY = padding + 25 + headerHeight + (index * rowHeight) + (rowHeight / 2) + 5;
        currentX = padding + cellPadding;
        
        // Alternate row background
        if (index % 2 === 0) {
          ctx.fillStyle = '#f9fafb';
          ctx.fillRect(padding, padding + 25 + headerHeight + (index * rowHeight), totalWidth - (padding * 2), rowHeight);
        }
        
        ctx.fillStyle = '#374151';
        
        // Date
        const dateStr = entry.date || '';
        ctx.fillText(dateStr.substring(0, 10), currentX, rowY);
        currentX += colWidths.date;
        
        // Machine
        const machineStr = (entry.machine || '').substring(0, 12);
        ctx.fillText(machineStr, currentX, rowY);
        currentX += colWidths.machine;
        
        // Color
        const colorStr = (entry.color || '').substring(0, 12);
        ctx.fillText(colorStr, currentX, rowY);
        currentX += colWidths.color;
        
        // Customer
        const customerStr = (entry.customer || '').substring(0, 15);
        ctx.fillText(customerStr, currentX, rowY);
        currentX += colWidths.customer;
        
        // DC No
        const dcNoStr = (entry.dcNo || entry.dc_no || '').substring(0, 12);
        ctx.fillText(dcNoStr, currentX, rowY);
        currentX += colWidths.dcNo;
        
        // Weight
        const weightStr = (entry.weight || '') + (entry.weight ? ' kg' : '');
        ctx.fillText(weightStr, currentX, rowY);
      });

      // Draw borders
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      
      // Outer border
      ctx.strokeRect(padding, padding + 25, totalWidth - (padding * 2), totalHeight - padding - 25 - padding);
      
      // Header separator
      ctx.beginPath();
      ctx.moveTo(padding, padding + 25 + headerHeight);
      ctx.lineTo(totalWidth - padding, padding + 25 + headerHeight);
      ctx.stroke();
      
      // Column separators
      currentX = padding;
      Object.values(colWidths).forEach((width) => {
        currentX += width;
        ctx.beginPath();
        ctx.moveTo(currentX, padding + 25);
        ctx.lineTo(currentX, totalHeight - padding);
        ctx.stroke();
      });

      // Save image
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const imagePath = path.join(tempDir, `entry-table-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(imagePath, buffer);

      return imagePath;
    } catch (error) {
      console.error('[Chart] Error generating entry table image:', error);
      throw error;
    }
  }

  /**
   * Generate image for a single data entry
   * @param {Object} entry - Entry object with date, machine, color, customer, dcNo, weight
   * @returns {string} - Path to generated image file
   */
  async generateEntryImage(entry) {
    try {
      const width = 800;
      const height = 500;
      const padding = 40;
      const lineHeight = 50;
      const fontSize = 24;
      const labelFontSize = 20;
      const titleFontSize = 32;

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Title
      ctx.fillStyle = '#1f2937';
      ctx.font = `bold ${titleFontSize}px "DejaVu Sans"`;
      ctx.textAlign = 'center';
      ctx.fillText('Data Entry Details', width / 2, 50);

      // Format date
      const entryDate = entry.date ? new Date(entry.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : 'N/A';

      let startY = 120;
      const labelX = padding + 20;
      const valueX = width / 2 + 50;

      // Helper function to draw a label-value pair
      const drawField = (label, value, y) => {
        // Label
        ctx.fillStyle = '#6b7280';
        ctx.font = `${labelFontSize}px "DejaVu Sans"`;
        ctx.textAlign = 'left';
        ctx.fillText(`${label}:`, labelX, y);

        // Value
        ctx.fillStyle = '#1f2937';
        ctx.font = `bold ${fontSize}px "DejaVu Sans"`;
        ctx.fillText(value || 'N/A', valueX, y);
      };

      // Draw fields
      drawField('Date', entryDate, startY);
      startY += lineHeight;
      drawField('Machine', entry.machine || 'N/A', startY);
      startY += lineHeight;
      drawField('Color', entry.color || 'N/A', startY);
      startY += lineHeight;
      drawField('Customer', entry.customer || 'N/A', startY);
      startY += lineHeight;
      drawField('DC No', entry.dcNo || entry.dc_no || 'N/A', startY);
      startY += lineHeight;
      drawField('Weight', entry.weight ? `${entry.weight} kg` : 'N/A', startY);

      // Draw border
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.strokeRect(padding, padding, width - (padding * 2), height - (padding * 2));

      // Save image
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const imagePath = path.join(tempDir, `entry-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(imagePath, buffer);

      return imagePath;
    } catch (error) {
      console.error('[Chart] Error generating entry image:', error);
      throw error;
    }
  }

  /**
   * Generate horizontal bar chart image
   * @param {Array} data - Array of {name, value, percentage}
   * @param {string} title - Chart title
   * @param {Function} getColorHex - Function to get color hex from color name
   * @returns {string} - Path to generated image file
   */
  async generateBarChart(data, title, getColorHex = null) {
    try {
      // Make bar chart bigger to match pie chart size better
      const width = 1000;
      const height = 700;
      const padding = 80;
      const chartWidth = width - (padding * 2);
      const chartHeight = height - (padding * 2) - 60; // Space for title
      const barHeight = 35;
      const barSpacing = 12;
      const maxBars = Math.floor((chartHeight - 100) / (barHeight + barSpacing)); // Leave space for labels

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      // Title
      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 24px "DejaVu Sans"';
      ctx.textAlign = 'center';
      ctx.fillText(title, width / 2, 40);

      if (!data || data.length === 0) {
        ctx.fillStyle = '#6b7280';
        ctx.font = '16px "DejaVu Sans"';
        ctx.fillText('No data available', width / 2, height / 2);
        const tempDir = path.join(__dirname, '../temp');
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }
        const imagePath = path.join(tempDir, `bar-chart-${Date.now()}.png`);
        const buffer = canvas.toBuffer('image/png');
        fs.writeFileSync(imagePath, buffer);
        return imagePath;
      }

      // Sort data by value (descending) and limit to max bars
      const sortedData = [...data].sort((a, b) => b.value - a.value).slice(0, maxBars);
      const maxValue = Math.max(...sortedData.map(item => item.value));

      // Draw bars
      const startY = padding + 60;
      sortedData.forEach((item, index) => {
        const y = startY + index * (barHeight + barSpacing);
        const barWidth = (item.value / maxValue) * chartWidth;
        
        // Get color
        let color = '#3b82f6'; // Default blue
        if (getColorHex) {
          color = getColorHex(item.name);
        }

        // Draw bar
        ctx.fillStyle = color;
        ctx.fillRect(padding, y, barWidth, barHeight);

        // Draw bar border
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.strokeRect(padding, y, barWidth, barHeight);

        // Draw label (color name) on the left
        ctx.fillStyle = '#1f2937';
        ctx.font = '13px "DejaVu Sans"';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const labelText = item.name.length > 18 ? item.name.substring(0, 15) + '...' : item.name;
        ctx.fillText(labelText, padding - 15, y + barHeight / 2);

        // Draw weight value on the bar
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px "DejaVu Sans"';
        ctx.textAlign = 'left';
        // Format weight: if >= 1000, show in K format, otherwise show with 1 decimal
        const weightText = item.value >= 1000 
          ? `${(item.value / 1000).toFixed(1)}K kg`
          : `${item.value.toFixed(1)} kg`;
        if (barWidth > 80) {
          ctx.fillText(weightText, padding + 8, y + barHeight / 2);
        } else {
          // If bar is too small, draw value outside
          ctx.fillStyle = '#1f2937';
          ctx.fillText(weightText, padding + barWidth + 8, y + barHeight / 2);
        }
      });

      // Save image
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const imagePath = path.join(tempDir, `bar-chart-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(imagePath, buffer);

      return imagePath;
    } catch (error) {
      console.error('[Chart] Error generating bar chart:', error);
      throw error;
    }
  }

  /**
   * Merge multiple chart images horizontally into a single image
   * @param {Array<string>} imagePaths - Array of paths to image files
   * @param {string} title - Optional title for the merged image
   * @returns {string} - Path to generated merged image file
   */
  async mergeImagesHorizontally(imagePaths, title = null) {
    try {
      if (!imagePaths || imagePaths.length === 0) {
        throw new Error('No image paths provided');
      }

      // Load all images and get their dimensions
      const images = [];
      let totalWidth = 0;
      let maxHeight = 0;
      const spacing = 30; // Space between images for better separation
      const titleHeight = title ? 60 : 0;
      const padding = 40;

      for (const imagePath of imagePaths) {
        if (!fs.existsSync(imagePath)) {
          console.warn(`[Chart] Image not found: ${imagePath}`);
          continue;
        }

        const imageBuffer = fs.readFileSync(imagePath);
        const image = await loadImage(imageBuffer);
        images.push({ image, path: imagePath });
        totalWidth += image.width + spacing;
        maxHeight = Math.max(maxHeight, image.height);
      }

      if (images.length === 0) {
        throw new Error('No valid images to merge');
      }

      // Remove last spacing
      totalWidth -= spacing;

      // Create canvas for merged image
      const canvasWidth = totalWidth + (padding * 2);
      const canvasHeight = maxHeight + titleHeight + (padding * 2);
      const canvas = createCanvas(canvasWidth, canvasHeight);
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Draw title if provided
      if (title) {
        ctx.fillStyle = '#1f2937';
        ctx.font = 'bold 28px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.fillText(title, canvasWidth / 2, 40);
      }

      // Draw images horizontally - align all charts to same height
      let currentX = padding;
      images.forEach(({ image }) => {
        // Align all images to top (same baseline) for better visual alignment
        const y = padding + titleHeight;
        ctx.drawImage(image, currentX, y);
        currentX += image.width + spacing;
      });

      // Save merged image
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const mergedImagePath = path.join(tempDir, `merged-charts-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(mergedImagePath, buffer);

      return mergedImagePath;
    } catch (error) {
      console.error('[Chart] Error merging images:', error);
      throw error;
    }
  }

  /**
   * Merge multiple chart images vertically into a single image
   * @param {Array<string>} imagePaths - Array of paths to image files
   * @param {string} title - Optional title for the merged image
   * @returns {string} - Path to generated merged image file
   */
  async mergeImagesVertically(imagePaths, title = null) {
    try {
      if (!imagePaths || imagePaths.length === 0) {
        throw new Error('No image paths provided');
      }

      // Load all images and get their dimensions
      const images = [];
      let maxWidth = 0;
      let totalHeight = 0;
      const spacing = 20; // Space between images
      const titleHeight = title ? 60 : 0;
      const padding = 40;

      for (const imagePath of imagePaths) {
        if (!fs.existsSync(imagePath)) {
          console.warn(`[Chart] Image not found: ${imagePath}`);
          continue;
        }

        const imageBuffer = fs.readFileSync(imagePath);
        const image = await loadImage(imageBuffer);
        images.push({ image, path: imagePath });
        maxWidth = Math.max(maxWidth, image.width);
        totalHeight += image.height + spacing;
      }

      if (images.length === 0) {
        throw new Error('No valid images to merge');
      }

      // Remove last spacing
      totalHeight -= spacing;

      // Create canvas for merged image
      const canvasWidth = maxWidth + (padding * 2);
      const canvasHeight = totalHeight + titleHeight + (padding * 2);
      const canvas = createCanvas(canvasWidth, canvasHeight);
      const ctx = canvas.getContext('2d');

      // Background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Draw title if provided
      if (title) {
        ctx.fillStyle = '#1f2937';
        ctx.font = 'bold 28px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.fillText(title, canvasWidth / 2, 40);
      }

      // Draw images vertically
      let currentY = padding + titleHeight;
      images.forEach(({ image }) => {
        // Center image horizontally
        const x = (canvasWidth - image.width) / 2;
        ctx.drawImage(image, x, currentY);
        currentY += image.height + spacing;
      });

      // Save merged image
      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const mergedImagePath = path.join(tempDir, `merged-charts-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(mergedImagePath, buffer);

      return mergedImagePath;
    } catch (error) {
      console.error('[Chart] Error merging images:', error);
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

