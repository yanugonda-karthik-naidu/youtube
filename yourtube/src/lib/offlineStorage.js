// Offline storage utility using IndexedDB for storing downloaded videos

const DB_NAME = 'YouTubeOfflineDB';
const DB_VERSION = 1;
const VIDEO_STORE = 'videos';

export const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(VIDEO_STORE)) {
        const store = db.createObjectStore(VIDEO_STORE, { keyPath: 'videoId' });
        store.createIndex('userId', 'userId', { unique: false });
      }
    };
  });
};

export const storeVideoOffline = async (videoId, videoBlob, videoData) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([VIDEO_STORE], 'readwrite');
    const store = transaction.objectStore(VIDEO_STORE);

    const videoRecord = {
      videoId,
      blob: videoBlob,
      data: videoData,
      downloadedAt: new Date().toISOString()
    };

    const request = store.put(videoRecord);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export const getOfflineVideo = async (videoId) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([VIDEO_STORE], 'readonly');
    const store = transaction.objectStore(VIDEO_STORE);
    const request = store.get(videoId);

    request.onsuccess = () => {
      if (request.result) {
        resolve(request.result);
      } else {
        resolve(null);
      }
    };
    request.onerror = () => reject(request.error);
  });
};

export const getAllOfflineVideos = async () => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([VIDEO_STORE], 'readonly');
    const store = transaction.objectStore(VIDEO_STORE);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const deleteOfflineVideo = async (videoId) => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([VIDEO_STORE], 'readwrite');
    const store = transaction.objectStore(VIDEO_STORE);
    const request = store.delete(videoId);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};
