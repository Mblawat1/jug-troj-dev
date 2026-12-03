(() => {
  const apiKey = window.JUGGER_DRIVE_API_KEY;
  const gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;

  const image = gallery.querySelector('.gallery-image');
  const eventLabel = gallery.querySelector('.gallery-event');
  const count = gallery.querySelector('.gallery-count');
  const progress = gallery.querySelector('.gallery-progress');
  const progressFill = progress.querySelector('span');
  const status = gallery.querySelector('.gallery-status');
  const buttons = gallery.querySelectorAll('.gallery-prev, .gallery-next');
  let photos = [];
  let current = 0;
  let pointerStart = null;

  const listFolder = async (folderId, apiKey) => {
    const files = [];
    let pageToken;
    do {
      const params = new URLSearchParams({
        q: `'${folderId}' in parents and trashed = false`,
        fields: 'nextPageToken,files(id,name,mimeType,modifiedTime)',
        pageSize: '1000',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
        key: apiKey
      });
      if (pageToken) params.set('pageToken', pageToken);

      let result;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`);
        result = await response.json().catch(() => null);
        if (response.ok) break;

        const apiError = result?.error;
        const reason = apiError?.errors?.[0]?.reason;
        const retryable = response.status === 429 || response.status === 503
          || reason === 'rateLimitExceeded' || reason === 'userRateLimitExceeded';
        const message = `Drive API ${response.status}${reason ? ` ${reason}` : ''}: ${apiError?.message || 'Unknown error'}`;
        if (!retryable || attempt === 2) throw new Error(message);
        await new Promise((resolve) => setTimeout(resolve, 1000 * (2 ** attempt) + Math.random() * 500));
      }
      files.push(...(result.files || []));
      pageToken = result.nextPageToken;
    } while (pageToken);
    return files;
  };

  const loadDrivePhotos = async (apiKey) => {
    const folders = [{ id: '1wmSbw2Klg-AmOL0kczy5q4SszjVMmaQB', event: '' }];
    const photos = [];
    while (folders.length) {
      const folder = folders.shift();
      const items = await listFolder(folder.id, apiKey);
      items.forEach((item) => {
        if (item.mimeType === 'application/vnd.google-apps.folder') {
          folders.push({ id: item.id, event: item.name });
        } else if (item.mimeType.startsWith('image/')) {
          photos.push({
            id: item.id,
            modifiedTime: item.modifiedTime,
            src: `https://drive.google.com/thumbnail?id=${encodeURIComponent(item.id)}&sz=w1400&key=${encodeURIComponent(apiKey)}`,
            alt: `Zdjęcie: ${item.name}`,
            event: folder.event || item.name
          });
        }
      });
    }
    return photos;
  };

  const loadPhotos = () => {
    if (apiKey) return loadDrivePhotos(apiKey);
    return fetch('images/gallery/photos.json').then((response) => {
      if (!response.ok) throw new Error('Photo manifest could not be loaded');
      return response.json();
    });
  };

  const shuffle = (items) => {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
    }
    return items;
  };

  const showPhoto = (index) => {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    image.classList.add('is-changing');
    image.onload = () => image.classList.remove('is-changing');
    image.onerror = () => {
      image.classList.remove('is-changing');
      status.textContent = 'Nie udało się wczytać zdjęcia. Otwórz album na Dysku Google.';
    };
    image.alt = `Jugger Trójmiasto — ${photo.alt}`;
    image.src = photo.src;
    eventLabel.textContent = photo.event;
    count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
    progress.setAttribute('aria-valuemax', String(photos.length));
    progress.setAttribute('aria-valuenow', String(current + 1));
    progressFill.style.width = `${((current + 1) / photos.length) * 100}%`;
    status.textContent = '';
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      showPhoto(current + (button.classList.contains('gallery-next') ? 1 : -1));
    });
  });

  gallery.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') showPhoto(current + 1);
    if (event.key === 'ArrowLeft') showPhoto(current - 1);
  });

  gallery.addEventListener('pointerdown', (event) => {
    pointerStart = event.clientX;
  });
  gallery.addEventListener('pointerup', (event) => {
    if (pointerStart === null) return;
    const distance = event.clientX - pointerStart;
    if (Math.abs(distance) > 45) showPhoto(current + (distance < 0 ? 1 : -1));
    pointerStart = null;
  });
  gallery.addEventListener('pointercancel', () => { pointerStart = null; });

  loadPhotos()
    .then((items) => {
      photos = shuffle(items);
      if (!photos.length) throw new Error('The gallery is empty');
      showPhoto(0);
    })
    .catch((error) => {
      console.error('Nie udało się pobrać galerii z Google Drive:', error);
      status.textContent = `Galeria jest chwilowo niedostępna. ${error.message}`;
    });
})();
