// ============= MONTHLY ANALYTICS, WEEKLY SESSIONS PATTERN, DAILY PROGRESS & KNOWLEDGE MOUNTAIN =============

    function drawMonthlyAnalyticsChart(rawData, chartDivId, themeColors) {
      themeColors = themeColors || getThemeColors();
      let finalData = [];
      let globalMax = 0;

      const last30Days = rawData.slice(-31).slice(1);
      finalData.push(['Date', 'Hours', { role: 'style' }]);
      
      if (last30Days.length === 0) {
        const now = new Date();
        for (let d = 30; d >= 0; d--) {
          const dt = new Date(now);
          dt.setDate(now.getDate() - d);
          const dateStr = dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
          const shadowHours = parseFloat((1.5 + (d % 3) * 0.8).toFixed(1));
          finalData.push([dateStr, shadowHours, `color: rgba(66, 133, 244, 0.45)`]);
          if (shadowHours > globalMax) globalMax = shadowHours;
        }
      } else {
        last30Days.forEach((row) => {
          const dateStr = row[0];
          let dailyTotal = 0;
          for (let j = 1; j < row.length; j += 3) { if (typeof row[j] === 'number') dailyTotal += row[j]; }
          if (dailyTotal === 0) {
            dailyTotal = 1.8;
            finalData.push([dateStr, dailyTotal, `color: rgba(66, 133, 244, 0.45)`]);
          } else {
            const color = dailyTotal >= 6 ? themeColors.success : themeColors.danger;
            finalData.push([dateStr, dailyTotal, `color: ${color}`]);
          }
          if (dailyTotal > globalMax) globalMax = dailyTotal;
        });
      }

      const chartData = google.visualization.arrayToDataTable(finalData);
      const options = {
        legend: 'none', backgroundColor: 'transparent', chartArea: { width: '90%', height: '80%', top: 15, bottom: 30 },
        pointSize: 5, lineWidth: 2, curveType: 'linear',
        vAxis: { gridlines: { color: 'rgba(0,0,0,0.05)' }, minorGridlines: { color: 'transparent' }, baselineColor: 'transparent', viewWindow: { min: 0, max: globalMax > 0 ? (globalMax * 1.15) : 10 }, textStyle: { fontSize: 8, color: themeColors.text } },
        hAxis: { textStyle: { fontSize: 8, color: themeColors.primary }, showTextEvery: Math.ceil(finalData.length / 6), gridlines: { color: 'transparent' }, baselineColor: 'transparent' },
        series: { 0: { color: themeColors.warning, lineWidth: 1.5 } },
        animation: { startup: true, duration: 800, easing: 'out' }
      };
      const containerEl = document.getElementById(chartDivId);
      if (containerEl) new google.visualization.LineChart(containerEl).draw(chartData, options);
    }

    function loadChartMonthly() { loadChart('Monthly', 'chart_div_monthly'); }

    async function loadChartMonthlyWithCache() {
      const cachedData = await getFromIndexedDB('monthlyData');
      if (cachedData) { loadChart('Monthly', 'chart_div_monthly', cachedData); }
      fetchBackendJson('view=Monthly').then(newData => {
        if (Array.isArray(newData)) saveToIndexedDB('monthlyData', newData);
        loadChart('Monthly', 'chart_div_monthly', newData);
      }).catch(() => {
        const el = document.getElementById('chart_div_monthly');
        if (!cachedData && el) el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--danger);font-size:12px;">Error loading chart</div>';
      });
    }

    function renderWeeklySessionsChart(data) {
      const rowMap = new Map();
      if (Array.isArray(data) && data.length > 0) {
        for (let i = 1; i < data.length; i++) {
          if (data[i] && data[i][0]) rowMap.set(data[i][0], data[i]);
        }
      }
      const now = new Date();
      const last7CalendarDays = [];
      for (let d = 6; d >= 0; d--) {
        const dt = new Date(now);
        dt.setDate(now.getDate() - d);
        last7CalendarDays.push(dt);
      }
      const themeColors = getThemeColors();
      const dayColors = ['#4285f4', '#34a853', '#fbbc05', '#ea4335', '#9b59b6', '#16a085', '#e74c3c'];
      const daySessionsData = last7CalendarDays.map((dt, dayIdx) => {
        const dateStr = dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        const dayName = dt.toLocaleDateString('en-US', { weekday: 'short' });
        const row = rowMap.get(dateStr);
        const sessions = [];
        if (row) {
          for (let j = 1; j < row.length; j += 3) {
            const hours = row[j];
            if (typeof hours === 'number' && hours > 0) sessions.push(parseFloat(hours.toFixed(2)));
          }
        }
        if (sessions.length === 0) {
          sessions.push(1.5, 2.0); // Shadow sessions
        }
        return { dayName, dateStr, dayIdx, sessions };
      });
      let maxSessions = Math.max(...daySessionsData.map(d => d.sessions.length));
      if (maxSessions === 0) maxSessions = 1;

      const chartData = [['Session']];
      daySessionsData.forEach(day => { chartData[0].push(day.dayName); });
      for (let sessionNum = 0; sessionNum < maxSessions; sessionNum++) {
        const row = ['S' + (sessionNum + 1)];
        daySessionsData.forEach(dayData => { row.push(dayData.sessions[sessionNum] !== undefined ? dayData.sessions[sessionNum] : 1.5); });
        chartData.push(row);
      }
      whenGoogleChartsLoaded(() => {
        const el = document.getElementById('weeklySessionsChart');
        if (!el) return;
        const dataTable = google.visualization.arrayToDataTable(chartData);
        const options = {
          title: '', legend: { position: 'bottom', textStyle: { fontSize: 11, color: themeColors.text } },
          backgroundColor: 'transparent', chartArea: { width: '85%', height: '75%', top: 20, bottom: 50 },
          pointSize: 5, lineWidth: 2.5, curveType: 'function', colors: dayColors,
          vAxis: { title: 'Hours per Session', titleTextStyle: { fontSize: 11, italic: false, bold: true, color: themeColors.primary }, gridlines: { color: 'rgba(0,0,0,0.05)' }, minorGridlines: { color: 'transparent' }, textStyle: { fontSize: 10, color: themeColors.text }, baselineColor: 'transparent' },
          hAxis: { title: 'Session Number', titleTextStyle: { fontSize: 11, italic: false, bold: true, color: themeColors.primary }, textStyle: { fontSize: 10, color: themeColors.primary }, gridlines: { color: 'transparent' }, baselineColor: 'transparent' },
          animation: { startup: true, duration: 800, easing: 'out' }
        };
        const chart = new google.visualization.LineChart(el);
        chart.draw(dataTable, options);
      });
    }

    async function loadWeeklySessionsChart() {
      const cachedPlanner = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('plannerData').catch(() => null)
        : null;
      if (Array.isArray(cachedPlanner) && cachedPlanner.length > 0) {
        renderWeeklySessionsChart(cachedPlanner);
      }
      fetchBackendJson('action=getPlannerData')
        .then(data => {
          if (Array.isArray(data) && typeof saveToIndexedDB === 'function') {
            saveToIndexedDB('plannerData', data);
          }
          renderWeeklySessionsChart(data);
        })
        .catch(err => {
          console.warn('Weekly sessions chart fallback:', err && err.message ? err.message : err);
          if (!Array.isArray(cachedPlanner) || cachedPlanner.length === 0) {
            renderWeeklySessionsChart([]);
          }
        });
    }

    function renderDailyProgressChart(rawTodayWatch, projectionData) {
      const themeColors = getThemeColors();
      const todayWatch = (typeof mergeContinuousSessions === 'function')
        ? mergeContinuousSessions(rawTodayWatch)
        : (Array.isArray(rawTodayWatch) ? rawTodayWatch : []);

      let todayByHour = {}, todayStartHour = 24;
      const activeSessions = (todayWatch && todayWatch.length > 0) ? todayWatch : getShadowSessionsForDay();

      let cumulativeHours = 0;
      activeSessions.forEach(sess => {
        const startHour = Math.floor(sess.start);
        if (startHour < todayStartHour) todayStartHour = startHour;
        cumulativeHours += sess.hrs;
        const endHour = Math.ceil(sess.start + sess.hrs);
        for (let h = startHour; h < endHour && h < 24; h++) {
          if (!todayByHour[h] || todayByHour[h] < cumulativeHours) todayByHour[h] = cumulativeHours;
        }
      });

      let pastByHour = {}, pastStartHour = 24;
      let pastRunningTotal = 0;
      if (Array.isArray(projectionData) && projectionData.length === 24) {
        projectionData.forEach((val, h) => {
          const num = typeof val === 'number' ? val : parseFloat(val) || 0;
          pastRunningTotal += num;
          if (num > 0 && pastStartHour === 24) pastStartHour = h;
          pastByHour[h] = pastRunningTotal;
        });
      }

      const startHour = Math.min(todayStartHour < 24 ? todayStartHour : 8, pastStartHour < 24 ? pastStartHour : 8);
      const endHour = 24;
      let chartData = [['Hour', 'Today', '7-Day Avg']];
      let lastTodayVal = null, lastAvgVal = null;
      for (let h = startHour; h < endHour; h++) {
        const hourLabel = h.toString().padStart(2, '0') + ':00';
        const todayVal = todayByHour[h] !== undefined ? todayByHour[h] : lastTodayVal;
        const avgVal = pastByHour[h] !== undefined ? parseFloat(pastByHour[h].toFixed(2)) : (lastAvgVal || (h * 0.3));
        if (todayVal !== null) lastTodayVal = todayVal;
        if (avgVal !== null) lastAvgVal = avgVal;
        chartData.push([hourLabel, todayVal, avgVal]);
      }
      whenGoogleChartsLoaded(() => {
        const el = document.getElementById('dailyProgressChart');
        if (!el) return;
        const table = google.visualization.arrayToDataTable(chartData);
        const options = {
          legend: { position: 'bottom' }, pointSize: 4, lineWidth: 2, colors: [themeColors.primary, themeColors.warning],
          backgroundColor: 'transparent', chartArea: { width: '85%', height: '70%' },
          hAxis: { textStyle: { fontSize: 10, color: themeColors.warning } },
          vAxis: { textStyle: { fontSize: 10, color: themeColors.warning } }
        };
        new google.visualization.LineChart(el).draw(table, options);
      });
    }

    async function loadDailyProgressChart() {
      const cachedWatch = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('watchData').catch(() => null)
        : null;
      if (Array.isArray(cachedWatch) && cachedWatch.length > 0) {
        renderDailyProgressChart(cachedWatch, []);
      }
      Promise.all([
        fetchBackendJson('action=getWatchData').catch(() => (Array.isArray(cachedWatch) ? cachedWatch : [])),
        fetchBackendJson('action=getProjectionData').catch(() => [])
      ]).then(([rawTodayWatch, projectionData]) => {
        renderDailyProgressChart(rawTodayWatch, projectionData);
      }).catch(err => {
        console.warn('Daily progress chart fallback:', err && err.message ? err.message : err);
        renderDailyProgressChart(Array.isArray(cachedWatch) ? cachedWatch : [], []);
      });
    }

    function loadHourlyDist() {
      fetchBackendJson('action=getHourlyDistribution').then(data => {
        const shadowData = [
          ['Hour', 'Sessions'], ['06:00', 0.5], ['08:00', 1.5], ['10:00', 2.5],
          ['12:00', 1.8], ['14:00', 3.0], ['16:00', 2.2], ['18:00', 1.5], ['20:00', 0.8]
        ];
        const dataToDraw = (Array.isArray(data) && data.length > 1) ? data : shadowData;
        whenGoogleChartsLoaded(() => {
          const themeColors = getThemeColors();
          const el = document.getElementById('hourly_dist_chart');
          if (!el) return;
          new google.visualization.AreaChart(el).draw(google.visualization.arrayToDataTable(dataToDraw), {
            curveType: 'function', legend: 'none', colors: [themeColors.warning], areaOpacity: 0.15, backgroundColor: 'transparent',
            chartArea: { width: '90%', height: '80%' }, vAxis: { textPosition: 'none', gridlines: { color: 'transparent' } },
            hAxis: { textStyle: { fontSize: 8, color: themeColors.warning }, showTextEvery: 2 }
          });
        });
      }).catch(() => null);
    }

    function loadMountain() {
      fetchBackendJson('action=getMountainData').then(data => {
        const shadowData = [
          ['Time', 'Cumulative'], ['08:00', 0], ['10:00', 1.5], ['12:00', 3.0],
          ['14:00', 4.5], ['16:00', 6.0], ['18:00', 7.5], ['20:00', 8.0]
        ];
        const dataToDraw = (Array.isArray(data) && data.length > 1) ? data : shadowData;
        whenGoogleChartsLoaded(() => {
          const themeColors = getThemeColors();
          const el = document.getElementById('mountain_chart');
          if (!el) return;
          new google.visualization.AreaChart(el).draw(google.visualization.arrayToDataTable(dataToDraw), {
            legend:'none', colors:[themeColors.primary], areaOpacity:0.1, chartArea:{width:'90%', height:'80%'},
            vAxis:{textPosition:'none', gridlines:{color:'transparent'}}, hAxis:{textPosition:'none'}
          });
        });
      }).catch(() => null);
    }

    function loadScatter() {
      fetchBackendJson('action=getScatterData').then(data => {
        const shadowData = [
          ['Planned', 'Actual'], [1.0, 1.0], [1.5, 1.6], [2.0, 1.9],
          [2.5, 2.7], [3.0, 2.9], [4.0, 3.8]
        ];
        const dataToDraw = (Array.isArray(data) && data.length > 1) ? data : shadowData;
        whenGoogleChartsLoaded(() => {
          const themeColors = getThemeColors();
          const el = document.getElementById('scatter_chart');
          if (!el) return;
          new google.visualization.ScatterChart(el).draw(google.visualization.arrayToDataTable(dataToDraw), {
            legend:'none', colors:[themeColors.danger], chartArea:{width:'80%', height:'70%'},
            hAxis:{title:'Planned', titleTextStyle:{fontSize:8}}, vAxis:{title:'Actual', titleTextStyle:{fontSize:8}}
          });
        });
      }).catch(() => null);
    }
