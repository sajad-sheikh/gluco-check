/**
 * Blood Sugar Monitoring App - SVG Charts Engine
 * Custom responsive charting using native SVGs. No heavy external library dependencies.
 */

const BloodSugarCharts = {
  // Helper to map values linearly
  mapRange(value, inMin, inMax, outMin, outMax) {
    if (inMax === inMin) return outMin;
    return outMin + ((value - inMin) * (outMax - outMin)) / (inMax - inMin);
  },

  // Color helper based on reading value and type (Fasting vs Post-Meal)
  getReadingColorClass(value, type) {
    if (value < 70) return { name: "Low", class: "bg-low", stroke: "#3B82F6", fill: "rgba(59, 130, 246, 0.1)" };
    
    const isFasting = type === "Fasting" || type === "Before Meal";
    const limitElevated = isFasting ? 100 : 140;
    const limitHigh = isFasting ? 125 : 199;

    if (value <= limitElevated) {
      return { name: "Normal", class: "bg-normal", stroke: "#10B981", fill: "rgba(16, 185, 129, 0.1)" };
    } else if (value <= limitHigh) {
      return { name: "Elevated", class: "bg-elevated", stroke: "#F59E0B", fill: "rgba(245, 158, 11, 0.1)" };
    } else {
      return { name: "High", class: "bg-high", stroke: "#EF4444", fill: "rgba(239, 68, 68, 0.1)" };
    }
  },

  // Format date helper for chart X-axis labels
  formatXLabel(dateString) {
    const d = new Date(dateString);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  },

  // Render main Trend Line Chart
  renderTrend(containerId, readings, unit = "mg/dL") {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    if (!readings || readings.length === 0) {
      this.renderEmptyState(container, "No glucose readings available. Add a reading to see your trend graph.");
      return;
    }

    // Sort readings chronological
    const sorted = [...readings].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Chart Dimensions
    const svgWidth = 600;
    const svgHeight = 280;
    const padding = { top: 25, right: 30, bottom: 45, left: 45 };
    const chartWidth = svgWidth - padding.left - padding.right;
    const chartHeight = svgHeight - padding.top - padding.bottom;

    // Convert values if needed (always store values in mg/dL internally, convert for UI display)
    const factor = unit === "mmol/L" ? 1 / 18.0182 : 1;

    // Find limits
    const valuesInMg = sorted.map(r => r.value);
    const maxVal = Math.max(180, ...valuesInMg);
    const minVal = Math.min(65, ...valuesInMg);
    
    // Y-Axis limits (padded)
    const yMin = Math.max(30, Math.floor((minVal - 10) / 10) * 10);
    const yMax = Math.ceil((maxVal + 20) / 20) * 20;

    // SVG Element
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.style.overflow = "visible";

    // Target Ranges in y-coords
    const normalMinY = this.mapRange(70, yMin, yMax, padding.top + chartHeight, padding.top);
    const normalMaxY = this.mapRange(140, yMin, yMax, padding.top + chartHeight, padding.top);

    // Grid Zone: Normal Target Range (70 to 140 mg/dL shaded)
    const targetZone = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    targetZone.setAttribute("x", padding.left);
    targetZone.setAttribute("y", normalMaxY);
    targetZone.setAttribute("width", chartWidth);
    targetZone.setAttribute("height", normalMinY - normalMaxY);
    targetZone.setAttribute("fill", "var(--chart-target-bg, rgba(16, 185, 129, 0.06))");
    svg.appendChild(targetZone);

    // Target Range Lines (dashed)
    const dashedLines = [70, 140];
    dashedLines.forEach(val => {
      const lineY = this.mapRange(val, yMin, yMax, padding.top + chartHeight, padding.top);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", padding.left);
      line.setAttribute("y1", lineY);
      line.setAttribute("x2", padding.left + chartWidth);
      line.setAttribute("y2", lineY);
      line.setAttribute("stroke", "rgba(16, 185, 129, 0.25)");
      line.setAttribute("stroke-dasharray", "4,4");
      svg.appendChild(line);
    });

    // Y-Axis Horizontal Gridlines
    const yGridCount = 4;
    for (let i = 0; i <= yGridCount; i++) {
      const gridVal = yMin + ((yMax - yMin) / yGridCount) * i;
      const gridY = this.mapRange(gridVal, yMin, yMax, padding.top + chartHeight, padding.top);

      // Gridline
      if (!dashedLines.includes(Math.round(gridVal))) {
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", padding.left);
        line.setAttribute("y1", gridY);
        line.setAttribute("x2", padding.left + chartWidth);
        line.setAttribute("y2", gridY);
        line.setAttribute("stroke", "var(--grid-color, rgba(148, 163, 184, 0.15))");
        svg.appendChild(line);
      }

      // Label
      const labelText = document.createElementNS("http://www.w3.org/2000/svg", "text");
      labelText.setAttribute("x", padding.left - 8);
      labelText.setAttribute("y", gridY + 4);
      labelText.setAttribute("text-anchor", "end");
      labelText.setAttribute("class", "chart-label");
      labelText.textContent = Math.round(gridVal * factor);
      svg.appendChild(labelText);
    }

    // X-Axis mapping & lines
    const points = sorted.map((reading, i) => {
      const x = padding.left + this.mapRange(i, 0, sorted.length - 1, 0, chartWidth);
      const y = this.mapRange(reading.value, yMin, yMax, padding.top + chartHeight, padding.top);
      return { x, y, val: reading.value * factor, original: reading };
    });

    // Draw Trend Area Gradient
    if (points.length > 1) {
      const areaPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
      let d = `M ${points[0].x} ${padding.top + chartHeight}`;
      points.forEach(p => {
        d += ` L ${p.x} ${p.y}`;
      });
      d += ` L ${points[points.length - 1].x} ${padding.top + chartHeight} Z`;
      
      areaPath.setAttribute("d", d);
      areaPath.setAttribute("fill", "url(#chartAreaGradient)");
      svg.appendChild(areaPath);

      // Define Gradient defs
      const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      const grad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
      grad.setAttribute("id", "chartAreaGradient");
      grad.setAttribute("x1", "0");
      grad.setAttribute("y1", "0");
      grad.setAttribute("x2", "0");
      grad.setAttribute("y2", "1");
      
      const stop1 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
      stop1.setAttribute("offset", "0%");
      stop1.setAttribute("stop-color", "var(--chart-line-color, #10B981)");
      stop1.setAttribute("stop-opacity", "0.22");

      const stop2 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
      stop2.setAttribute("offset", "100%");
      stop2.setAttribute("stop-color", "var(--chart-line-color, #10B981)");
      stop2.setAttribute("stop-opacity", "0.00");

      grad.appendChild(stop1);
      grad.appendChild(stop2);
      defs.appendChild(grad);
      svg.appendChild(defs);
    }

    // Draw Trend Connection Line
    if (points.length > 1) {
      const trendLine = document.createElementNS("http://www.w3.org/2000/svg", "path");
      let d = `M ${points[0].x} ${points[0].y}`;
      
      // Let's implement smooth curve (Catmull-Rom or Bezier Approximation)
      // For simplicity and alignment, a simple polyline or standard curve works.
      // We will make a clean path using bezier curves
      for (let i = 0; i < points.length - 1; i++) {
        const cpX1 = points[i].x + (points[i+1].x - points[i].x) / 2;
        const cpY1 = points[i].y;
        const cpX2 = points[i].x + (points[i+1].x - points[i].x) / 2;
        const cpY2 = points[i+1].y;
        d += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${points[i+1].x} ${points[i+1].y}`;
      }

      trendLine.setAttribute("d", d);
      trendLine.setAttribute("fill", "none");
      trendLine.setAttribute("stroke", "var(--chart-line-color, #059669)");
      trendLine.setAttribute("stroke-width", "3.5");
      trendLine.setAttribute("stroke-linecap", "round");
      trendLine.setAttribute("stroke-linejoin", "round");
      svg.appendChild(trendLine);
    }

    // Draw Dots & Label Dates
    const maxLabels = 5;
    const step = Math.max(1, Math.ceil(points.length / maxLabels));

    points.forEach((p, idx) => {
      // X labels on steps
      if (idx % step === 0 || idx === points.length - 1) {
        const xLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
        xLine.setAttribute("x1", p.x);
        xLine.setAttribute("y1", padding.top + chartHeight);
        xLine.setAttribute("x2", p.x);
        xLine.setAttribute("y2", padding.top + chartHeight + 6);
        xLine.setAttribute("stroke", "var(--grid-color, rgba(148, 163, 184, 0.15))");
        svg.appendChild(xLine);

        const xLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
        xLabel.setAttribute("x", p.x);
        xLabel.setAttribute("y", padding.top + chartHeight + 20);
        xLabel.setAttribute("text-anchor", "middle");
        xLabel.setAttribute("class", "chart-label");
        xLabel.textContent = this.formatXLabel(p.original.timestamp);
        svg.appendChild(xLabel);
      }

      // Read details for color matching
      const readingMeta = this.getReadingColorClass(p.original.value, p.original.type);

      // Dot outline
      const circleOuter = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circleOuter.setAttribute("cx", p.x);
      circleOuter.setAttribute("cy", p.y);
      circleOuter.setAttribute("r", "7.5");
      circleOuter.setAttribute("fill", "var(--card-bg, #ffffff)");
      circleOuter.setAttribute("stroke", readingMeta.stroke);
      circleOuter.setAttribute("stroke-width", "2");
      circleOuter.setAttribute("class", "chart-point");
      circleOuter.style.cursor = "pointer";
      circleOuter.style.transition = "r 0.2s ease, stroke-width 0.2s ease";

      // Inner Dot
      const circleInner = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circleInner.setAttribute("cx", p.x);
      circleInner.setAttribute("cy", p.y);
      circleInner.setAttribute("r", "4");
      circleInner.setAttribute("fill", readingMeta.stroke);
      circleInner.style.pointerEvents = "none";

      // Interactivity (Tooltip triggers)
      circleOuter.addEventListener("mouseenter", (e) => {
        circleOuter.setAttribute("r", "10");
        circleOuter.setAttribute("stroke-width", "3.5");
        showChartTooltip(e, p, unit);
      });

      circleOuter.addEventListener("mouseleave", () => {
        circleOuter.setAttribute("r", "7.5");
        circleOuter.setAttribute("stroke-width", "2");
        hideChartTooltip();
      });

      circleOuter.addEventListener("click", () => {
        if (typeof window.editReading === 'function') {
          window.editReading(p.original.id);
        }
      });

      svg.appendChild(circleOuter);
      svg.appendChild(circleInner);
    });

    container.appendChild(svg);
  },

  // Render Donut Chart for blood sugar distribution
  renderDonut(containerId, readings) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    if (!readings || readings.length === 0) {
      this.renderEmptyState(container, "No readings to show distribution.");
      return;
    }

    // Process counts
    let low = 0, normal = 0, elevated = 0, high = 0;
    readings.forEach(r => {
      const isFasting = r.type === "Fasting" || r.type === "Before Meal";
      const val = r.value;
      
      if (val < 70) {
        low++;
      } else {
        const limitElevated = isFasting ? 100 : 140;
        const limitHigh = isFasting ? 125 : 199;
        if (val <= limitElevated) normal++;
        else if (val <= limitHigh) elevated++;
        else high++;
      }
    });

    const total = readings.length;
    const slices = [
      { count: normal, color: "#10B981", label: "Normal" },
      { count: elevated, color: "#F59E0B", label: "Elevated" },
      { count: high, color: "#EF4444", label: "High" },
      { count: low, color: "#3B82F6", label: "Low" }
    ].filter(s => s.count > 0);

    const svgWidth = 240;
    const svgHeight = 240;
    const cx = svgWidth / 2;
    const cy = svgHeight / 2;
    const radius = 90;
    const innerRadius = 65;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");

    let accumulatedAngle = -Math.PI / 2; // Start top

    slices.forEach(slice => {
      const percentage = slice.count / total;
      const angle = percentage * Math.PI * 2;
      const startAngle = accumulatedAngle;
      const endAngle = accumulatedAngle + angle;

      // Slice Path Calculation
      const x1 = cx + radius * Math.cos(startAngle);
      const y1 = cy + radius * Math.sin(startAngle);
      const x2 = cx + radius * Math.cos(endAngle);
      const y2 = cy + radius * Math.sin(endAngle);

      const xin1 = cx + innerRadius * Math.cos(startAngle);
      const yin1 = cy + innerRadius * Math.sin(startAngle);
      const xin2 = cx + innerRadius * Math.cos(endAngle);
      const yin2 = cy + innerRadius * Math.sin(endAngle);

      const largeArc = percentage > 0.5 ? 1 : 0;

      const d = `
        M ${x1} ${y1}
        A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}
        L ${xin2} ${yin2}
        A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${xin1} ${yin1}
        Z
      `;

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", slice.color);
      path.setAttribute("stroke", "var(--card-bg, #ffffff)");
      path.setAttribute("stroke-width", "2.5");
      path.style.transition = "transform 0.2s ease";
      path.style.transformOrigin = `${cx}px ${cy}px`;

      path.addEventListener("mouseenter", () => {
        path.style.transform = "scale(1.04)";
      });
      path.addEventListener("mouseleave", () => {
        path.style.transform = "scale(1)";
      });

      svg.appendChild(path);
      accumulatedAngle = endAngle;
    });

    // Center Text
    const textGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
    
    const countText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    countText.setAttribute("x", cx);
    countText.setAttribute("y", cy - 5);
    countText.setAttribute("text-anchor", "middle");
    countText.setAttribute("style", "font-size: 24px; font-weight: 700; fill: var(--text-color, #1E293B); font-family: system-ui, sans-serif;");
    countText.textContent = `${Math.round((normal / total) * 100)}%`;
    textGroup.appendChild(countText);

    const subText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    subText.setAttribute("x", cx);
    subText.setAttribute("y", cy + 15);
    subText.setAttribute("text-anchor", "middle");
    subText.setAttribute("style", "font-size: 12px; font-weight: 500; fill: var(--text-secondary, #64748B); font-family: system-ui, sans-serif; text-transform: uppercase; letter-spacing: 0.5px;");
    subText.textContent = "In Range";
    textGroup.appendChild(subText);

    svg.appendChild(textGroup);
    container.appendChild(svg);
  },

  // Render Time of Day Analysis Scatter Plot
  renderScatter(containerId, readings, unit = "mg/dL") {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    if (!readings || readings.length === 0) {
      this.renderEmptyState(container, "No records to display peak hourly analysis.");
      return;
    }

    const svgWidth = 600;
    const svgHeight = 220;
    const padding = { top: 20, right: 30, bottom: 40, left: 45 };
    const chartWidth = svgWidth - padding.left - padding.right;
    const chartHeight = svgHeight - padding.top - padding.bottom;

    const factor = unit === "mmol/L" ? 1 / 18.0182 : 1;

    // Fixed Y limits for scatter (clinical safety ranges 40 to 260)
    const yMin = 40;
    const yMax = 260;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");

    // Draw normal range boundaries
    const targetMinY = this.mapRange(70, yMin, yMax, padding.top + chartHeight, padding.top);
    const targetMaxY = this.mapRange(140, yMin, yMax, padding.top + chartHeight, padding.top);

    const normalZone = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    normalZone.setAttribute("x", padding.left);
    normalZone.setAttribute("y", targetMaxY);
    normalZone.setAttribute("width", chartWidth);
    normalZone.setAttribute("height", targetMinY - targetMaxY);
    normalZone.setAttribute("fill", "rgba(16, 185, 129, 0.05)");
    svg.appendChild(normalZone);

    // Y Gridlines
    const yPoints = [70, 140, 200];
    yPoints.forEach(val => {
      const lineY = this.mapRange(val, yMin, yMax, padding.top + chartHeight, padding.top);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", padding.left);
      line.setAttribute("y1", lineY);
      line.setAttribute("x2", padding.left + chartWidth);
      line.setAttribute("y2", lineY);
      line.setAttribute("stroke", val === 200 ? "rgba(239, 68, 68, 0.15)" : "rgba(148, 163, 184, 0.15)");
      if (val !== 200) line.setAttribute("stroke-dasharray", "3,3");
      svg.appendChild(line);

      // Label
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", padding.left - 8);
      label.setAttribute("y", lineY + 4);
      label.setAttribute("text-anchor", "end");
      label.setAttribute("class", "chart-label");
      label.textContent = Math.round(val * factor);
      svg.appendChild(label);
    });

    // X Hour Gridlines (every 4 hours: 0, 4, 8, 12, 16, 20, 24)
    const hours = [0, 4, 8, 12, 16, 20, 24];
    hours.forEach(hour => {
      const lineX = padding.left + this.mapRange(hour, 0, 24, 0, chartWidth);
      
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", lineX);
      line.setAttribute("y1", padding.top);
      line.setAttribute("x2", lineX);
      line.setAttribute("y2", padding.top + chartHeight);
      line.setAttribute("stroke", "var(--grid-color, rgba(148, 163, 184, 0.12))");
      svg.appendChild(line);

      // Label format
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", lineX);
      label.setAttribute("y", padding.top + chartHeight + 18);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("class", "chart-label");
      
      let hourStr = hour === 0 ? "12AM" : hour === 12 ? "12PM" : hour === 24 ? "12AM" : hour > 12 ? `${hour-12}PM` : `${hour}AM`;
      label.textContent = hourStr;
      svg.appendChild(label);
    });

    // Plot Points
    readings.forEach(reading => {
      const date = new Date(reading.timestamp);
      const timeInHours = date.getHours() + date.getMinutes() / 60;
      
      const x = padding.left + this.mapRange(timeInHours, 0, 24, 0, chartWidth);
      const y = this.mapRange(reading.value, yMin, yMax, padding.top + chartHeight, padding.top);

      const meta = this.getReadingColorClass(reading.value, reading.type);

      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", "5.5");
      circle.setAttribute("fill", meta.stroke);
      circle.setAttribute("stroke", "var(--card-bg, #ffffff)");
      circle.setAttribute("stroke-width", "1.5");
      circle.style.opacity = "0.85";
      circle.style.cursor = "pointer";

      // Interactivity
      circle.addEventListener("mouseenter", (e) => {
        circle.setAttribute("r", "8");
        const chartPoint = {
          x,
          y,
          val: reading.value * factor,
          original: reading
        };
        showChartTooltip(e, chartPoint, unit);
      });

      circle.addEventListener("mouseleave", () => {
        circle.setAttribute("r", "5.5");
        hideChartTooltip();
      });

      circle.addEventListener("click", () => {
        if (typeof window.editReading === 'function') {
          window.editReading(reading.id);
        }
      });

      svg.appendChild(circle);
    });

    container.appendChild(svg);
  },

  // Helper to render beautiful loading/empty states
  renderEmptyState(container, message) {
    const el = document.createElement("div");
    el.className = "flex flex-col items-center justify-center p-8 text-center text-secondary h-full";
    el.style.minHeight = "180px";
    el.innerHTML = `
      <svg style="width: 48px; height: 48px; fill: none; stroke: currentColor; stroke-width: 1.5; margin-bottom: 12px; color: var(--text-secondary);" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      <p style="font-size: 14px; font-weight: 500; max-width: 300px; line-height: 1.4;">${message}</p>
    `;
    container.appendChild(el);
  }
};

// Global Tooltip Elements
let chartTooltip = null;

function showChartTooltip(e, point, unit) {
  if (!chartTooltip) {
    chartTooltip = document.createElement("div");
    chartTooltip.className = "chart-tooltip";
    document.body.appendChild(chartTooltip);
  }

  const d = new Date(point.original.timestamp);
  const timeStr = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const dateStr = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const valFormatted = Number(point.val).toFixed(unit === "mmol/L" ? 1 : 0);
  
  chartTooltip.innerHTML = `
    <div style="font-weight: 600; font-size: 13px; color: var(--text-color); margin-bottom: 2px;">
      ${valFormatted} <span style="font-size: 10px; font-weight: 500; color: var(--text-secondary);">${unit}</span>
    </div>
    <div style="font-size: 11px; font-weight: 500; color: var(--text-secondary);">
      ${point.original.type}
    </div>
    <div style="font-size: 9px; color: var(--text-secondary); margin-top: 4px;">
      ${dateStr} @ ${timeStr}
    </div>
    ${point.original.notes ? `<div style="font-size: 9px; font-style: italic; border-top: 1px solid var(--grid-color); margin-top: 4px; padding-top: 4px; color: var(--text-secondary); max-width: 140px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">"${point.original.notes}"</div>` : ''}
  `;

  chartTooltip.style.display = "block";
  
  // Position tooltip
  const rect = e.target.getBoundingClientRect();
  const tooltipRect = chartTooltip.getBoundingClientRect();
  
  chartTooltip.style.left = `${window.scrollX + rect.left + rect.width / 2 - tooltipRect.width / 2}px`;
  chartTooltip.style.top = `${window.scrollY + rect.top - tooltipRect.height - 8}px`;
}

function hideChartTooltip() {
  if (chartTooltip) {
    chartTooltip.style.display = "none";
  }
}
