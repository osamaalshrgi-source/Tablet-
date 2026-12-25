import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import { Voucher } from '../types/voucher';
import { computeVoucherDataUsage } from '../utils/voucherEngine';

interface ActiveVoucherPieChartProps {
  voucher: Voucher;
}

const COLORS = {
  remaining: '#0D9488',
  consumed: '#F59E0B',
};

export function ActiveVoucherPieChart({ voucher }: ActiveVoucherPieChartProps) {
  const usage = computeVoucherDataUsage(voucher);

  const chartData = [
    { name: 'المتبقي', value: usage.remainingGb, color: COLORS.remaining },
    { name: 'المستهلك', value: usage.consumedGb, color: COLORS.consumed },
  ];

  // Recharts renders cleanly when at least one value > 0; if both are 0, provide a muted empty slice
  const renderData =
    usage.remainingGb === 0 && usage.consumedGb === 0
      ? [{ name: 'لا يوجد رصيد', value: 1, color: '#CBD5E1' }]
      : chartData;

  return (
    <div
      data-testid={`active-pie-${voucher.shortCode}`}
      className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4"
    >
      <div className="relative w-[132px] h-[132px] shrink-0 flex items-center justify-center" dir="ltr">
        <PieChart width={132} height={132}>
          <Pie
            data={renderData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={36}
            outerRadius={56}
            paddingAngle={usage.consumedGb > 0 && usage.remainingGb > 0 ? 3 : 0}
            strokeWidth={0}
            isAnimationActive={false}
          >
            {renderData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(val: unknown, name: unknown) => [
              `${Number(val)} جيجا`,
              String(name),
            ]}
            contentStyle={{
              direction: 'rtl',
              borderRadius: '10px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
              padding: '6px 10px',
            }}
          />
        </PieChart>
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
        >
          <span className="font-mono text-sm font-extrabold text-[#0B1D35] tabular-nums">
            {usage.remainingPercent}%
          </span>
          <span className="text-[10px] font-bold text-slate-500">متبقي</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        <p className="text-xs font-bold text-[#0B1D35]">توزيع استهلاك البيانات</p>
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0D9488] shrink-0" aria-hidden="true" />
              <span>البيانات المتبقية</span>
            </span>
            <span className="font-mono font-bold text-[#0B1D35] tabular-nums">
              {usage.remainingGb} جيجا ({usage.remainingPercent}%)
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B] shrink-0" aria-hidden="true" />
              <span>البيانات المستهلكة</span>
            </span>
            <span className="font-mono font-bold text-[#0B1D35] tabular-nums">
              {usage.consumedGb} جيجا ({usage.consumedPercent}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
