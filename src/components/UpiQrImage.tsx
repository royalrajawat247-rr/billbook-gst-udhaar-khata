import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { buildUPIPayUrl } from '../utils/billing';

interface UpiQrImageProps {
  upiId: string;
  shopName: string;
  amount: number;
  invoiceNo: string;
  size?: number;
  className?: string;
}

export const UpiQrImage: React.FC<UpiQrImageProps> = ({
  upiId,
  shopName,
  amount,
  invoiceNo,
  size = 76,
  className = '',
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const cleanUpi = (upiId || '').trim();
  const upiUrl = cleanUpi ? buildUPIPayUrl(cleanUpi, shopName || 'Merchant', amount, invoiceNo) : '';

  useEffect(() => {
    let active = true;
    if (!upiUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(upiUrl, {
      width: size * 2,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [upiUrl, size]);

  if (!cleanUpi || !qrDataUrl) return null;

  return (
    <img
      src={qrDataUrl}
      alt={`UPI QR ${cleanUpi}`}
      width={size}
      height={size}
      loading="eager"
      decoding="sync"
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`rounded border border-zinc-300 bg-white p-0.5 object-contain ${className}`}
    />
  );
};
