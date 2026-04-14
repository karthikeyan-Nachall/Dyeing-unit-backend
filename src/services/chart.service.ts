import { createCanvas, loadImage } from 'canvas';
import fs from 'fs';
import path from 'path';

export class ChartService {
  async generatePieChart(data: any[], title: string, colors: string[] = []): Promise<string> {
    try {
      const width = 800;
      const height = 700; 
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = 180;

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 24px "DejaVu Sans"';
      ctx.textAlign = 'center';
      ctx.fillText(title, centerX, 40);

      const total = data.reduce((sum, item) => sum + item.value, 0);

      let currentAngle = -Math.PI / 2; 
      const defaultColors = [
        '#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899',
        '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6'
      ];

      data.forEach((item, index) => {
        const sliceAngle = (item.value / total) * 2 * Math.PI;
        const color = colors[index] || defaultColors[index % defaultColors.length];

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        const labelAngle = currentAngle + sliceAngle / 2;
        const labelX = centerX + Math.cos(labelAngle) * (radius * 0.7);
        const labelY = centerY + Math.sin(labelAngle) * (radius * 0.7);
        
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const weightText = item.value >= 1000 
          ? `${(item.value / 1000).toFixed(1)}K kg`
          : `${item.value.toFixed(1)} kg`;
        ctx.fillText(weightText, labelX, labelY);

        currentAngle += sliceAngle;
      });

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

        ctx.fillStyle = color;
        ctx.fillRect(legendX, y, legendBoxSize, legendBoxSize);
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.strokeRect(legendX, y, legendBoxSize, legendBoxSize);

        ctx.fillStyle = '#1f2937';
        const weightText = item.value >= 1000 
          ? `${(item.value / 1000).toFixed(1)}K kg`
          : `${item.value.toFixed(1)} kg`;
        ctx.fillText(`${item.name} (${weightText})`, legendX + legendBoxSize + 10, y + 14);
      });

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

  async generateCombinedCharts(processData: any[], customerData: any[], colorData: any[], monthName: string, getColorHex: any = null): Promise<string> {
    try {
      const chartWidth = 600;
      const chartHeight = 500;
      const spacing = 50;
      const totalWidth = chartWidth * 3 + spacing * 4;
      const totalHeight = chartHeight + 400;

      const canvas = createCanvas(totalWidth, totalHeight);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 32px "DejaVu Sans"';
      ctx.textAlign = 'center';
      ctx.fillText(`Distribution Charts - ${monthName}`, totalWidth / 2, 50);

      const defaultColors = [
        '#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899',
        '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6'
      ];

      const drawPieChart = (data: any[], title: string, startX: number, startY: number, width: number, height: number, colors: string[] = []) => {
        const centerX = startX + width / 2;
        const centerY = startY + height / 2;
        const radius = Math.min(width, height) * 0.25;
        
        const titleY = startY + 50;
        const titleBoxHeight = 50;
        const titleBottom = titleY + titleBoxHeight / 2;
        
        ctx.fillStyle = '#f3f4f6';
        ctx.fillRect(startX + 20, titleY - 25, width - 40, titleBoxHeight);
        ctx.strokeStyle = '#d1d5db';
        ctx.lineWidth = 2;
        ctx.strokeRect(startX + 20, titleY - 25, width - 40, titleBoxHeight);
        
        ctx.fillStyle = '#1f2937';
        ctx.font = 'bold 26px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, centerX, titleY);
        
        const spacingAfterTitle = 40; 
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

        let currentAngle = -Math.PI / 2;

        data.forEach((item, index) => {
          const sliceAngle = (item.value / total) * 2 * Math.PI;
          const color = colors[index] || defaultColors[index % defaultColors.length];

          ctx.beginPath();
          ctx.moveTo(centerX, chartCenterY);
          ctx.arc(centerX, chartCenterY, radius, currentAngle, currentAngle + sliceAngle);
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();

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

        const legendStartY = chartCenterY + radius + 30;
        const legendItemHeight = 20;
        const legendBoxSize = 15;
        const maxLegendItems = Math.min(data.length, 8);

        ctx.font = '11px "DejaVu Sans"';
        ctx.textAlign = 'left';

        data.slice(0, maxLegendItems).forEach((item, index) => {
          const y = legendStartY + index * legendItemHeight;
          const color = colors[index] || defaultColors[index % defaultColors.length];

          ctx.fillStyle = color;
          ctx.fillRect(startX + 20, y, legendBoxSize, legendBoxSize);
          ctx.strokeStyle = '#e5e7eb';
          ctx.lineWidth = 1;
          ctx.strokeRect(startX + 20, y, legendBoxSize, legendBoxSize);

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

      const processColors = ['#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6'];
      drawPieChart(processData, 'Process Distribution', spacing, 180, chartWidth, chartHeight, processColors);

      const customerColors = ['#3b82f6', '#10b981', '#a855f7', '#f97316', '#ec4899', '#6366f1', '#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6'];
      drawPieChart(customerData, 'Customer Distribution', spacing * 2 + chartWidth, 180, chartWidth, chartHeight, customerColors);

      const colorColors = colorData && colorData.length > 0
        ? colorData.map(item => {
            if (getColorHex) {
              return getColorHex(item.name);
            }
            const colorMap: any = {
              'red': '#ef4444', 'green': '#10b981', 'blue': '#3b82f6', 'yellow': '#fbbf24',
              'orange': '#f97316', 'purple': '#a855f7', 'pink': '#ec4899', 'brown': '#92400e',
              'black': '#1f2937', 'white': '#f3f4f6', 'gray': '#6b7280', 'grey': '#6b7280'
            };
            const normalized = item.name.toLowerCase().trim();
            return colorMap[normalized] || defaultColors[0];
          })
        : defaultColors;
      drawPieChart(colorData, 'Color Distribution', spacing * 3 + chartWidth * 2, 180, chartWidth, chartHeight, colorColors);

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

  async generateEntryTableImage(entries: any[], title = 'Dyeing Entry Data'): Promise<string> {
    try {
      if (!entries || entries.length === 0) {
        throw new Error('No entries provided');
      }

      const padding = 40;
      const rowHeight = 40;
      const headerHeight = 50;
      const cellPadding = 10;
      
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

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, totalWidth, totalHeight);

      ctx.fillStyle = '#1f2937';
      ctx.font = 'bold 20px "DejaVu Sans"';
      ctx.textAlign = 'center';
      ctx.fillText(title, totalWidth / 2, 30);

      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(padding, padding + 25, totalWidth - (padding * 2), headerHeight);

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

      ctx.font = '11px "DejaVu Sans"';
      ctx.fillStyle = '#374151';
      
      entries.forEach((entry, index) => {
        const rowY = padding + 25 + headerHeight + (index * rowHeight) + (rowHeight / 2) + 5;
        currentX = padding + cellPadding;
        
        if (index % 2 === 0) {
          ctx.fillStyle = '#f9fafb';
          ctx.fillRect(padding, padding + 25 + headerHeight + (index * rowHeight), totalWidth - (padding * 2), rowHeight);
        }
        
        ctx.fillStyle = '#374151';
        
        const dateStr = entry.date || '';
        ctx.fillText(dateStr.substring(0, 10), currentX, rowY);
        currentX += colWidths.date;
        
        const machineStr = (entry.machine || '').substring(0, 12);
        ctx.fillText(machineStr, currentX, rowY);
        currentX += colWidths.machine;
        
        const colorStr = (entry.color || '').substring(0, 12);
        ctx.fillText(colorStr, currentX, rowY);
        currentX += colWidths.color;
        
        const customerStr = (entry.customer || '').substring(0, 15);
        ctx.fillText(customerStr, currentX, rowY);
        currentX += colWidths.customer;
        
        const dcNoStr = (entry.dcNo || entry.dc_no || '').substring(0, 12);
        ctx.fillText(dcNoStr, currentX, rowY);
        currentX += colWidths.dcNo;
        
        const weightStr = (entry.weight || '') + (entry.weight && !String(entry.weight).includes('kg') ? ' kg' : '');
        ctx.fillText(weightStr, currentX, rowY);
      });

      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      
      ctx.strokeRect(padding, padding + 25, totalWidth - (padding * 2), totalHeight - padding - 25 - padding);
      
      ctx.beginPath();
      ctx.moveTo(padding, padding + 25 + headerHeight);
      ctx.lineTo(totalWidth - padding, padding + 25 + headerHeight);
      ctx.stroke();
      
      currentX = padding;
      Object.values(colWidths).forEach((width) => {
        currentX += width;
        ctx.beginPath();
        ctx.moveTo(currentX, padding + 25);
        ctx.lineTo(currentX, totalHeight - padding);
        ctx.stroke();
      });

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

  async generateEntryImage(entry: any): Promise<string> {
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

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#1f2937';
      ctx.font = `bold ${titleFontSize}px "DejaVu Sans"`;
      ctx.textAlign = 'center';
      ctx.fillText('Data Entry Details', width / 2, 50);

      const entryDate = entry.date ? new Date(entry.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : 'N/A';

      let startY = 120;
      const labelX = padding + 20;
      const valueX = width / 2 + 50;

      const drawField = (label: string, value: string, y: number) => {
        ctx.fillStyle = '#6b7280';
        ctx.font = `${labelFontSize}px "DejaVu Sans"`;
        ctx.textAlign = 'left';
        ctx.fillText(`${label}:`, labelX, y);

        ctx.fillStyle = '#1f2937';
        ctx.font = `bold ${fontSize}px "DejaVu Sans"`;
        ctx.fillText(value || 'N/A', valueX, y);
      };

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

      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.strokeRect(padding, padding, width - (padding * 2), height - (padding * 2));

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

  async generateBarChart(data: any[], title: string, getColorHex: any = null): Promise<string> {
    try {
      const width = 1000;
      const height = 700;
      const padding = 80;
      const chartWidth = width - (padding * 2);
      const chartHeight = height - (padding * 2) - 60; 
      const barHeight = 35;
      const barSpacing = 12;
      const maxBars = Math.floor((chartHeight - 100) / (barHeight + barSpacing)); 

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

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

      const sortedData = [...data].sort((a, b) => b.value - a.value).slice(0, maxBars);
      const maxValue = Math.max(...sortedData.map(item => item.value));

      const startY = padding + 60;
      sortedData.forEach((item, index) => {
        const y = startY + index * (barHeight + barSpacing);
        const barWidth = (item.value / maxValue) * chartWidth;
        
        let color = '#3b82f6';
        if (getColorHex) {
          color = getColorHex(item.name);
        }

        ctx.fillStyle = color;
        ctx.fillRect(padding, y, barWidth, barHeight);

        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        ctx.strokeRect(padding, y, barWidth, barHeight);

        ctx.fillStyle = '#1f2937';
        ctx.font = '13px "DejaVu Sans"';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const labelText = item.name.length > 18 ? item.name.substring(0, 15) + '...' : item.name;
        ctx.fillText(labelText, padding - 15, y + barHeight / 2);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px "DejaVu Sans"';
        ctx.textAlign = 'left';
        const weightText = item.value >= 1000 
          ? `${(item.value / 1000).toFixed(1)}K kg`
          : `${item.value.toFixed(1)} kg`;
        if (barWidth > 80) {
          ctx.fillText(weightText, padding + 8, y + barHeight / 2);
        } else {
          ctx.fillStyle = '#1f2937';
          ctx.fillText(weightText, padding + barWidth + 8, y + barHeight / 2);
        }
      });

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

  async mergeImagesHorizontally(imagePaths: string[], title: string | null = null): Promise<string> {
    try {
      if (!imagePaths || imagePaths.length === 0) {
        throw new Error('No image paths provided');
      }

      const images = [];
      let totalWidth = 0;
      let maxHeight = 0;
      const spacing = 30; 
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

      totalWidth -= spacing;

      const canvasWidth = totalWidth + (padding * 2);
      const canvasHeight = maxHeight + titleHeight + (padding * 2);
      const canvas = createCanvas(canvasWidth, canvasHeight);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      if (title) {
        ctx.fillStyle = '#1f2937';
        ctx.font = 'bold 28px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.fillText(title, canvasWidth / 2, 40);
      }

      let currentX = padding;
      images.forEach(({ image }) => {
        const y = padding + titleHeight;
        ctx.drawImage(image, currentX, y);
        currentX += image.width + spacing;
      });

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

  async mergeImagesVertically(imagePaths: string[], title: string | null = null): Promise<string> {
    try {
      if (!imagePaths || imagePaths.length === 0) {
        throw new Error('No image paths provided');
      }

      const images = [];
      let maxWidth = 0;
      let totalHeight = 0;
      const spacing = 20; 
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

      totalHeight -= spacing;

      const canvasWidth = maxWidth + (padding * 2);
      const canvasHeight = totalHeight + titleHeight + (padding * 2);
      const canvas = createCanvas(canvasWidth, canvasHeight);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      
      if (title) {
        ctx.fillStyle = '#1f2937';
        ctx.font = 'bold 28px "DejaVu Sans"';
        ctx.textAlign = 'center';
        ctx.fillText(title, canvasWidth / 2, 40);
      }

      let currentY = padding + titleHeight;
      images.forEach(({ image }) => {
        // Center image horizontally
        const x = padding + (maxWidth - image.width) / 2;
        ctx.drawImage(image, x, currentY);
        currentY += image.height + spacing;
      });

      const tempDir = path.join(__dirname, '../temp');
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }

      const mergedImagePath = path.join(tempDir, `merged-charts-vertical-${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      fs.writeFileSync(mergedImagePath, buffer);

      return mergedImagePath;
    } catch (error) {
      console.error('[Chart] Error merging images vertically:', error);
      throw error;
    }
  }

  public cleanupImage(imagePath: string): void {
      if (imagePath && fs.existsSync(imagePath)) {
          try {
              fs.unlinkSync(imagePath);
          } catch (e) {
              console.error(`[Chart] Error deleting image ${imagePath}:`, e);
          }
      }
  }
}

export const chartService = new ChartService();
