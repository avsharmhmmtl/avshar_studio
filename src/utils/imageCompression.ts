/**
 * Compresses a browser-selected image File into a crisp JPEG Data URL
 * guaranteed to fit strictly inside the specified Firestore field boundary.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxWidth = 1280,
  maxBytes = 260000
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Lütfen geçerli bir görsel dosyası (JPG, PNG, WebP) seçin.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Görsel dosyası okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel işlenemedi.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Tarayıcı görsel işleme bağlamı oluşturulamadı.'));
          return;
        }

        let currentMaxWidth = maxWidth;
        let dataUrl = '';

        for (let pass = 0; pass < 5; pass++) {
          const ratio = img.width > currentMaxWidth ? currentMaxWidth / img.width : 1;
          const targetWidth = Math.max(1, Math.round(img.width * ratio));
          const targetHeight = Math.max(1, Math.round(img.height * ratio));

          canvas.width = targetWidth;
          canvas.height = targetHeight;

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

          let quality = 0.86;
          dataUrl = canvas.toDataURL('image/jpeg', quality);

          while (dataUrl.length > maxBytes && quality > 0.4) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }

          if (dataUrl.length <= maxBytes) {
            resolve(dataUrl);
            return;
          }

          currentMaxWidth = Math.round(currentMaxWidth * 0.78);
        }

        reject(
          new Error(
            'Görsel boyutu sıkıştırmaya rağmen sınırı aşıyor. Lütfen daha küçük boyutlu bir görsel veya URL kullanın.'
          )
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
