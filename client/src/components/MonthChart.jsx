import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, ReferenceLine } from 'recharts';

// line chart of the daily average for the month (uses month-to-date readings)
function MonthChart({ readings }) {
  if (!readings || readings.length === 0) {
    return <p className="empty">No readings this month to show in the chart.</p>;
  }

  // group readings by date and take the average of each day
  const byDate = {};
  for (const r of readings) {
    if (!byDate[r.reading_date]) byDate[r.reading_date] = [];
    byDate[r.reading_date].push(r.value);
  }

  const data = Object.keys(byDate)
    .sort()
    .map((date) => {
      const values = byDate[date];
      const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
      return {
        day: Number(date.split('-')[2]),
        average: Math.round(avg * 10) / 10,
        highest: Math.max(...values),
        lowest: Math.min(...values),
      };
    });

  return (
    <div style={{ width: '100%', height: 280 }}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="day" label={{ value: 'Day of month', position: 'insideBottom', offset: -5 }} />
          <YAxis domain={[40, 'auto']} />
          <Tooltip labelFormatter={(day) => `Day ${day}`} />
          <ReferenceLine y={180} stroke="#f59e0b" strokeDasharray="4 4" />
          <Line type="monotone" dataKey="average" stroke="#2563eb" strokeWidth={2} name="Average" />
          <Line type="monotone" dataKey="highest" stroke="#dc2626" strokeWidth={1} dot={false} name="Highest" />
          <Line type="monotone" dataKey="lowest" stroke="#16a34a" strokeWidth={1} dot={false} name="Lowest" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default MonthChart;
