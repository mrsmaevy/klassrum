// Krymper en bild så att den får plats i en mall.
export const shrinkImage = (file, max = 1280, type = 'image/jpeg', quality = 0.55) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new window.Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, img.width * scale);
    canvas.height = Math.max(1, img.height * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    resolve(canvas.toDataURL(type, quality));
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bild')); };
  img.src = url;
});
