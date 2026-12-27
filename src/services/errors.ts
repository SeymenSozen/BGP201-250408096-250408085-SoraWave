/** Firestore hatalarını kullanıcıya gösterilebilir Türkçe metne çevirir. */
export function describeError(e: any): string {
  switch (e?.code) {
    case 'firestore/permission-denied':
      return 'Bu işlem için veritabanı izni yok (Firestore kurallarını kontrol et).';
    case 'firestore/failed-precondition':
      return 'Veritabanı dizini eksik (firestore.indexes.json yayınlanmalı).';
    case 'firestore/unavailable':
      return 'İnternet bağlantını kontrol et.';
    default:
      return e?.message || 'Bir hata oluştu. Lütfen tekrar dene.';
  }
}
