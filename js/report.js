/**
 * Blood Sugar Monitoring App - Clinical Report Compiler
 * Generates statistics and formats printable PDF medical logs.
 */

const ClinicalReports = {
  // Compute comprehensive clinical statistics
  calculateStats(readings, unit = "mg/dL") {
    if (!readings || readings.length === 0) return null;

    const values = readings.map(r => r.value);
    const count = readings.length;
    
    // Average
    const sum = values.reduce((acc, v) => acc + v, 0);
    const average = sum / count;

    // Standard Deviation (Glycemic Variability indicator)
    const variance = values.reduce((acc, v) => acc + Math.pow(v - average, 2), 0) / count;
    const stdDev = Math.sqrt(variance);

    // Highs / Lows
    const maxVal = Math.max(...values);
    const minVal = Math.min(...values);
    
    const maxReading = readings.find(r => r.value === maxVal);
    const minReading = readings.find(r => r.value === minVal);

    // Hyper / Hypo event counts
    let hypoEvents = 0; // < 70
    let hyperEvents = 0; // > 180 (clinical benchmark for hyperglycemia spike)
    let inRangeCount = 0;

    readings.forEach(r => {
      const isFasting = r.type === "Fasting" || r.type === "Before Meal";
      const val = r.value;
      if (val < 70) {
        hypoEvents++;
      } else {
        const limitElevated = isFasting ? 100 : 140;
        if (val <= limitElevated) {
          inRangeCount++;
        }
      }
      if (val > 180) {
        hyperEvents++;
      }
    });

    // HbA1c Estimation (minimum 7 readings recommended)
    // Formula: HbA1c = (Avg + 46.7) / 28.7
    let estimatedHbA1c = null;
    let hbA1cText = "Dataset too small";
    let hbA1cClass = "text-secondary";

    if (count >= 7) {
      estimatedHbA1c = (average + 46.7) / 28.7;
      if (estimatedHbA1c < 5.7) {
        hbA1cText = "Normal (< 5.7%)";
        hbA1cClass = "text-normal";
      } else if (estimatedHbA1c < 6.5) {
        hbA1cText = "Prediabetes (5.7% - 6.4%)";
        hbA1cClass = "text-elevated";
      } else {
        hbA1cText = "Diabetes (6.5% or higher)";
        hbA1cClass = "text-high";
      }
    }

    return {
      count,
      average,
      stdDev,
      maxVal,
      maxDate: maxReading ? maxReading.timestamp : null,
      minVal,
      minDate: minReading ? minReading.timestamp : null,
      hypoEvents,
      hyperEvents,
      inRangePercent: Math.round((inRangeCount / count) * 100),
      estimatedHbA1c,
      hbA1cText,
      hbA1cClass
    };
  },

  // Compile print layout and append to hidden print container
  generatePrintReport(readings, profile, startDate, endDate, unit = "mg/dL") {
    const printArea = document.getElementById("print-area");
    if (!printArea) return;

    // Filter readings for report
    const filteredReadings = readings.filter(r => {
      const rd = new Date(r.timestamp);
      const sd = startDate ? new Date(startDate) : new Date(0);
      const ed = endDate ? new Date(endDate) : new Date();
      // Set hours to include full boundary days
      sd.setHours(0, 0, 0, 0);
      ed.setHours(23, 59, 59, 999);
      return rd >= sd && rd <= ed;
    }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)); // Reverse chronological

    const stats = this.calculateStats(filteredReadings, unit);
    const displayFactor = unit === "mmol/L" ? 1 / 18.0182 : 1;
    const formatVal = (val) => (val * displayFactor).toFixed(unit === "mmol/L" ? 1 : 0);

    const dateRangeStr = filteredReadings.length > 0
      ? `${new Date(filteredReadings[filteredReadings.length - 1].timestamp).toLocaleDateString()} - ${new Date(filteredReadings[0].timestamp).toLocaleDateString()}`
      : "No data in range";

    if (!stats) {
      printArea.innerHTML = `
        <div style="padding: 40px; text-align: center; font-family: system-ui, sans-serif;">
          <h1>Blood Glucose Report</h1>
          <p>No glucose records found for profile <strong>${profile.name}</strong> during the specified range.</p>
        </div>
      `;
      return;
    }

    // Build PDF Layout
    printArea.innerHTML = `
      <div class="print-container">
        <!-- Report Header -->
        <div class="print-header">
          <div>
            <h1 class="print-title">Clinical Blood Glucose Report</h1>
            <p class="print-subtitle">Comprehensive Patient Glycemic Profile</p>
          </div>
          <div class="print-meta-right">
            <div><strong>Generated:</strong> ${new Date().toLocaleDateString()}</div>
            <div><strong>System:</strong> Antigravity Health Lab</div>
          </div>
        </div>

        <!-- Profile Details -->
        <div class="print-section-title">Patient Profile Information</div>
        <table class="print-table">
          <thead>
            <tr>
              <th>Patient Name</th>
              <th>Relationship</th>
              <th>Report Range</th>
              <th>Preferred Unit</th>
              <th>Total Logged Readings</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>${profile.name}</strong></td>
              <td>${profile.relationship}</td>
              <td>${dateRangeStr}</td>
              <td>${unit}</td>
              <td>${stats.count}</td>
            </tr>
          </tbody>
        </table>

        <!-- Executive Metrics -->
        <div class="print-section-title">Executive Summary Statistics</div>
        <div class="print-grid">
          <div class="print-metric-card">
            <div class="print-metric-label">Average Blood Glucose</div>
            <div class="print-metric-value">${formatVal(stats.average)} <span class="print-metric-unit">${unit}</span></div>
            <div class="print-metric-desc">Standard clinical mean</div>
          </div>
          <div class="print-metric-card">
            <div class="print-metric-label">Estimated HbA1c</div>
            <div class="print-metric-value">${stats.estimatedHbA1c ? stats.estimatedHbA1c.toFixed(1) + '%' : 'N/A'}</div>
            <div class="print-metric-desc ${stats.hbA1cClass}">${stats.hbA1cText}</div>
          </div>
          <div class="print-metric-card">
            <div class="print-metric-label">Glycemic Variability (SD)</div>
            <div class="print-metric-value">± ${formatVal(stats.stdDev)} <span class="print-metric-unit">${unit}</span></div>
            <div class="print-metric-desc">${stats.stdDev < (unit === "mg/dL" ? 30 : 1.7) ? 'Stable control' : 'High fluctuations'}</div>
          </div>
          <div class="print-metric-card">
            <div class="print-metric-label">Time In Range (TIR)</div>
            <div class="print-metric-value">${stats.inRangePercent}%</div>
            <div class="print-metric-desc">${stats.inRangePercent > 70 ? 'Target achieved (>70%)' : 'Needs improvement'}</div>
          </div>
        </div>

        <!-- High Risk & Out-of-Range Alerts -->
        <div class="print-section-title">Safety Event Registry</div>
        <table class="print-table">
          <thead>
            <tr>
              <th>Event Category</th>
              <th>Clinical Threshold</th>
              <th>Occurrences Count</th>
              <th>Highest Recorded Reading</th>
              <th>Lowest Recorded Reading</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span style="color:#EF4444; font-weight:600;">Hyperglycemic Events</span></td>
              <td>&gt; 180 mg/dL (&gt; 10.0 mmol/L)</td>
              <td><strong>${stats.hyperEvents}</strong></td>
              <td>${formatVal(stats.maxVal)} ${unit} (${new Date(stats.maxDate).toLocaleString()})</td>
              <td rowspan="2" style="vertical-align:middle; text-align:center; font-weight:600;">${formatVal(stats.minVal)} ${unit}</td>
            </tr>
            <tr>
              <td><span style="color:#3B82F6; font-weight:600;">Hypoglycemic Events</span></td>
              <td>&lt; 70 mg/dL (&lt; 3.9 mmol/L)</td>
              <td><strong>${stats.hypoEvents}</strong></td>
              <td style="text-align:center; font-weight:600;">${formatVal(stats.maxVal)} ${unit}</td>
            </tr>
          </tbody>
        </table>

        <!-- Log List of Readings -->
        <div class="print-section-title">Detailed Reading Logs</div>
        <table class="print-table">
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Type</th>
              <th>Reading Value</th>
              <th>Status Band</th>
              <th>Patient Notes</th>
            </tr>
          </thead>
          <tbody>
            ${filteredReadings.map(r => {
              const meta = BloodSugarCharts.getReadingColorClass(r.value, r.type);
              return `
                <tr>
                  <td>${new Date(r.timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td>${r.type}</td>
                  <td><strong>${formatVal(r.value)} ${unit}</strong></td>
                  <td><span style="color:${meta.stroke}; font-weight:600;">${meta.name}</span></td>
                  <td class="print-notes-cell">${r.notes || '<span style="color:#A1A1AA;">-</span>'}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>

        <!-- Signatures & Disclaimer -->
        <div class="print-footer-signature">
          <div class="print-sig-block">
            <div class="print-sig-line"></div>
            <div>Patient/Guardian Signature</div>
          </div>
          <div class="print-sig-block">
            <div class="print-sig-line"></div>
            <div>Primary Care Physician / Endocrinologist Signature</div>
          </div>
        </div>

        <div class="print-disclaimer">
          <strong>Medical Disclaimer:</strong> This document displays raw self-tracked glucose values. Estimated HbA1c and clinical ranges are mathematically calculated indicators and do not substitute a professional laboratory HbA1c diagnostic or consulting endocrinologist review. Adjustments to insulin, metformin, or lifestyle therapy should only be managed in direct consultation with a clinical professional.
        </div>
      </div>
    `;
  },

  // Open system print dialog
  print() {
    window.print();
  }
};
