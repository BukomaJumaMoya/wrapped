import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export function QR({ value, className, label = 'QR code to vote on your phone' }: { value: string; className?: string; label?: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(value, { margin: 1, width: 600, errorCorrectionLevel: 'M', color: { dark: '#0b0b10', light: '#ffffff' } }).then(setSrc).catch(() => setSrc(''));
  }, [value]);
  return src ? <img className={className} src={src} alt={label} /> : <div className={className} />;
}
