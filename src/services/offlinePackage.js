const IMAGE_CACHE_NAME = 'controle-total-offline-images-v1';
const STATUS_KEY_PREFIX = 'controle-total:offline-package:';

function getImageUrls(boards = []) {
  const urls = new Set();
  let embeddedImages = 0;
  const invalidImages = [];

  boards.forEach(board => {
    (board.tiles || []).forEach(tile => {
      const image = tile.image;
      if (!image || typeof image !== 'string') return;

      if (image.startsWith('data:')) {
        embeddedImages += 1;
        return;
      }

      if (image.startsWith('blob:')) {
        invalidImages.push(tile.label || tile.id || 'imagem temporária');
        return;
      }

      try {
        const url = new URL(image, window.location.href);
        if (url.protocol === 'http:' || url.protocol === 'https:') {
          urls.add(url.href);
        } else {
          invalidImages.push(tile.label || tile.id || image);
        }
      } catch (error) {
        invalidImages.push(tile.label || tile.id || image);
      }
    });
  });

  return { urls: Array.from(urls), embeddedImages, invalidImages };
}

export function getOfflineSnapshotKey(boards = []) {
  const snapshot = boards
    .map(board => ({
      id: board.id,
      lastEdited: board.lastEdited || '',
      tiles: (board.tiles || []).map(tile => ({
        id: tile.id,
        image:
          typeof tile.image === 'string' && tile.image.startsWith('data:')
            ? `data:${tile.image.length}`
            : tile.image || '',
        loadBoard: tile.loadBoard || ''
      }))
    }))
    .sort((first, second) => String(first.id).localeCompare(String(second.id)));
  const value = JSON.stringify(snapshot);
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619) >>> 0;
  }

  return `${boards.length}-${hash.toString(36)}`;
}

export function getOfflinePackageStatus(userId, snapshotKey) {
  if (!userId || !snapshotKey || typeof localStorage === 'undefined')
    return null;

  try {
    const status = JSON.parse(
      localStorage.getItem(`${STATUS_KEY_PREFIX}${userId}`) || 'null'
    );
    return status?.snapshotKey === snapshotKey ? status : null;
  } catch (error) {
    return null;
  }
}

export async function getCachedOfflineImage(image) {
  if (
    !image ||
    typeof image !== 'string' ||
    image.startsWith('data:') ||
    image.startsWith('blob:') ||
    typeof caches === 'undefined'
  ) {
    return null;
  }

  try {
    const url = new URL(image, window.location.href).href;
    const cache = await caches.open(IMAGE_CACHE_NAME);
    const response = await cache.match(url);
    if (!response) return null;

    return URL.createObjectURL(await response.blob());
  } catch (error) {
    return null;
  }
}

export async function prepareOfflinePackage({
  userId,
  boards,
  snapshotKey,
  onProgress = () => {}
}) {
  if (!userId)
    throw new Error('Entre na sua conta antes de preparar os boards.');
  if (typeof navigator === 'undefined' || !navigator.onLine) {
    throw new Error('Conecte o dispositivo à internet para baixar os boards.');
  }
  if (!('serviceWorker' in navigator) || typeof caches === 'undefined') {
    throw new Error(
      'O armazenamento offline não está disponível neste navegador.'
    );
  }

  const registrations = await navigator.serviceWorker.getRegistrations();
  const hasAppServiceWorker = registrations.some(registration =>
    [registration.active, registration.waiting, registration.installing].some(
      worker =>
        worker &&
        new URL(worker.scriptURL).pathname.endsWith('/service-worker.js')
    )
  );
  if (!hasAppServiceWorker) {
    throw new Error(
      'O modo offline só pode ser preparado na versão publicada. Abra o app pela Vercel e tente novamente após o carregamento completo.'
    );
  }
  const registration = await navigator.serviceWorker.ready;
  if (!registration.active) {
    throw new Error(
      'O app ainda está preparando o modo offline. Aguarde alguns instantes e tente novamente.'
    );
  }

  const { urls, embeddedImages, invalidImages } = getImageUrls(boards);
  const cache = await caches.open(IMAGE_CACHE_NAME);
  const failures = invalidImages.map(image => ({ image }));
  let completed = 0;
  onProgress({ completed, total: urls.length });

  for (const url of urls) {
    try {
      let response = await cache.match(url);
      if (!response) response = await caches.match(url);

      if (!response) {
        const requestUrl = new URL(url);
        response = await fetch(url, {
          credentials:
            requestUrl.origin === window.location.origin
              ? 'same-origin'
              : 'omit'
        });
      }

      if (!response || !response.ok || response.type === 'opaque') {
        throw new Error('A imagem não pôde ser verificada ou armazenada.');
      }

      await cache.put(url, response.clone());
    } catch (error) {
      failures.push({ image: url, message: error.message });
    }

    completed += 1;
    onProgress({ completed, total: urls.length });
  }

  if (failures.length) {
    localStorage.removeItem(`${STATUS_KEY_PREFIX}${userId}`);
    const error = new Error(
      `${
        failures.length
      } imagem(ns) não puderam ser preparadas para uso offline.`
    );
    error.failures = failures;
    throw error;
  }

  const status = {
    snapshotKey,
    boardCount: boards.length,
    imageCount: urls.length + embeddedImages,
    completedAt: new Date().toISOString()
  };
  localStorage.setItem(`${STATUS_KEY_PREFIX}${userId}`, JSON.stringify(status));

  return status;
}
