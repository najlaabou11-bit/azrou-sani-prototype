import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface CashflowChartProps {
  payments: Array<{
    paid_at: string;
    amount: number | string;
    source_type: string;
  }>;
}

export default function CashflowChart({ payments }: CashflowChartProps) {
  // Group payments by month
  const monthlyData: Record<string, { cashIn: number; cashOut: number; net: number }> = {};

  payments.forEach((payment) => {
    if (!payment.paid_at) return;

    const date = new Date(payment.paid_at);
    const monthLabel = date.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });

    if (!monthlyData[monthLabel]) {
      monthlyData[monthLabel] = { cashIn: 0, cashOut: 0, net: 0 };
    }

    const amount = Number(payment.amount || 0);
    if (payment.source_type === "client") {
      monthlyData[monthLabel].cashIn += amount;
    } else if (payment.source_type === "supplier") {
      monthlyData[monthLabel].cashOut += amount;
    }
    monthlyData[monthLabel].net = monthlyData[monthLabel].cashIn - monthlyData[monthLabel].cashOut;
  });

  const chartData = Object.entries(monthlyData)
    .map(([month, data]) => ({ month, ...data }))
    .sort((a, b) => {
      // Sort by date
      const dateA = new Date(a.month);
      const dateB = new Date(b.month);
      return dateA.getTime() - dateB.getTime();
    });

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-muted-foreground">
        Aucune donnée disponible
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip
          formatter={(value: number) => [`${value.toLocaleString("fr-FR")} DH`, ""]}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="cashIn"
          stroke="#22c55e"
          name="Entrées"
          strokeWidth={2}
        />
        <Line
          type="monotone"
          dataKey="cashOut"
          stroke="#ef4444"
          name="Sorties"
          strokeWidth={2}
        />
        <Line
          type="monotone"
          dataKey="net"
          stroke="#3b82f6"
          name="Net"
          strokeWidth={2}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

