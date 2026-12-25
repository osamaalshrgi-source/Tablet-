import QRCode from 'qrcode';
import { useMemo } from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  label?: string;
}

export function QrCodeSvg({
  value,
  size = 180,
  fgColor = '#0B1D35',
  bgColor = '#FFFFFF',
  label = 'رمز الاستجابة السريعة للكرت',
}: QrCodeSvgProps) {
  const matrix = useMemo(() => {
    const qr = QRCode.create(value || 'MASHANET://V1', {
      errorCorrectionLevel: 'M',
    });
    const count = qr.modules.size;
    const data = qr.modules.data;
    const cells: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (data[y * count + x]) {
          cells.push({ x, y });
        }
      }
    }
    return { count, cells };
  }, [value]);

  const quietZone = 2;
  const viewBoxSize = matrix.count + quietZone * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      role="img"
      aria-label={label}
      className="block rounded-xl select-none"
      shapeRendering="crispEdges"
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill={bgColor} />
      {matrix.cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x + quietZone}
          y={cell.y + quietZone}
          width={1}
          height={1}
          fill={fgColor}
        />
      ))}
    </svg>
  );
}
