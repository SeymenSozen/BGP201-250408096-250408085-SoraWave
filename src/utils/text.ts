/** Aramada Türkçe karakter ve büyük/küçük harf farkını yok sayar. */
export function foldTurkish(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/\u0307/g, '')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u');
}

/** Yalnızca rakam yazılan ücrete para birimi ekler: "5000" → "5.000 TL". */
export function formatPrice(price: string): string {
  const text = price.trim();
  if (!text) {
    return 'Ücret belirtilmedi';
  }
  if (/^0+$/.test(text)) {
    return 'Ücretsiz';
  }
  if (/^\d+$/.test(text)) {
    return `${text.replace(/\B(?=(\d{3})+$)/g, '.')} TL`;
  }
  return /^\d+([.,]\d+)+$/.test(text) ? `${text} TL` : text;
}
