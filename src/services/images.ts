import { launchImageLibrary } from 'react-native-image-picker';

// Görsel Firestore belgesinin içinde saklanır; belge sınırı 1 MiB.
const MAX_IMAGE_CHARS = 700_000;

// Profil fotoğrafı grup belgesindedir ve listelerle birlikte iner; küçük tutulur.
const MAX_AVATAR_CHARS = 80_000;

/** Galeriden küçültülmüş görsel seçer. Vazgeçilirse null döner. */
export const pickImage = () => pick(900, MAX_IMAGE_CHARS);

export const pickAvatar = () => pick(320, MAX_AVATAR_CHARS);

async function pick(side: number, maxChars: number): Promise<string | null> {
  const result = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: 1,
    includeBase64: true,
    maxWidth: side,
    maxHeight: side,
    quality: 0.6,
  });
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    throw new Error(result.errorMessage || 'Galeri açılamadı.');
  }
  const asset = result.assets?.[0];
  if (!asset?.base64) {
    throw new Error('Görsel okunamadı.');
  }
  const uri = `data:${asset.type || 'image/jpeg'};base64,${asset.base64}`;
  if (uri.length > maxChars) {
    throw new Error('Görsel çok büyük. Daha küçük bir görsel seç.');
  }
  return uri;
}
