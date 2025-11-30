import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface RevenueChartProps {
  invoices: Array<{
    validated_at?: string | null;
    created_at?: string | null;
    montant_brut: number | string;
  }>;
}

export default function RevenueChart({ invoices }: RevenueChartProps) {
  // Group invoices by month
  const monthlyData: Record<string, number> = {};

  invoices.forEach((inv) => {
    const dateStr = inv.validated_at || inv.created_at;
    if (!dateStr) return;

    const date = new Date(dateStr);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const monthLabel = date.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });

    if (!monthlyData[monthLabel]) {
      monthlyData[monthLabel] = 0;
    }
    monthlyData[monthLabel] += Number(inv.montant_brut || 0);
  });

  const chartData = Object.entries(monthlyData)
    .map(([month, revenue]) => ({ month, revenue }))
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
          formatter={(value: number) => [`${value.toLocaleString("fr-FR")} DH`, "Revenus"]}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="revenue"
          stroke="#8884d8"
          name="Revenus"
          strokeWidth={2}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

