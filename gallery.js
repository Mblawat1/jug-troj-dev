(() => {
  const apiKey = window.JUGGER_DRIVE_API_KEY;
  const gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;

  const image = gallery.querySelector('.gallery-image');
  const loader = gallery.querySelector('.gallery-loader');
  const eventLabel = gallery.querySelector('.gallery-event');
  const count = gallery.querySelector('.gallery-count');
  const progress = gallery.querySelector('.gallery-progress');
  const progressFill = progress.querySelector('span');
  const folderSelect = gallery.querySelector('.gallery-folder');
  const status = gallery.querySelector('.gallery-status');
  const buttons = gallery.querySelectorAll('.gallery-arrow');
  const stage = gallery.querySelector('.gallery-stage');
  const closeButton = gallery.querySelector('.gallery-close');
  let photos = [];
  let current = 0;
  let pointerStart = null;
  let firstPhotoLoaded = false;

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
    const rootId = '1wmSbw2Klg-AmOL0kczy5q4SszjVMmaQB';
    const folders = [{ id: rootId, event: '', path: [], parentIds: [] }];
    const photos = [];
    const subfolders = [];
    const foldersWithChildren = new Set();
    while (folders.length) {
      const folder = folders.shift();
      const items = await listFolder(folder.id, apiKey);
      items.forEach((item) => {
        if (item.mimeType === 'application/vnd.google-apps.folder') {
          const child = { id: item.id, event: item.name, path: [...folder.path, item.name], parentIds: [...folder.parentIds, folder.id] };
          folders.push(child);
          subfolders.push({ id: child.id, label: child.path.join(' / ') });
          foldersWithChildren.add(folder.id);
        } else if (item.mimeType.startsWith('image/')) {
          photos.push({
            id: item.id,
            modifiedTime: item.modifiedTime,
            src: `https://drive.google.com/thumbnail?id=${encodeURIComponent(item.id)}&sz=w1400&key=${encodeURIComponent(apiKey)}`,
            alt: `Zdjęcie: ${item.name}`,
            event: folder.event || item.name,
            folderIds: [...folder.parentIds, folder.id]
          });
        }
      });
    }
    return { photos, folders: subfolders.filter((subfolder) => !foldersWithChildren.has(subfolder.id)) };
  };

  const loadPhotos = () => {
    if (apiKey) return loadDrivePhotos(apiKey);
    return fetch('images/gallery/photos.json').then((response) => {
      if (!response.ok) throw new Error('Photo manifest could not be loaded');
      return response.json().then((photos) => ({ photos, folders: [] }));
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
    image.classList.remove('is-broken');
    image.classList.add('is-changing');
    image.onload = () => {
      image.classList.remove('is-changing');
      if (!firstPhotoLoaded) {
        firstPhotoLoaded = true;
        loader.hidden = true;
      }
    };
    image.onerror = () => {
      image.classList.remove('is-changing');
      loader.hidden = true;
      image.classList.add('is-broken');
      image.alt = '';
      eventLabel.textContent = '';
      status.textContent = 'Nie udało się wczytać zdjęcia. Otwórz album na Dysku Google.';
    };
    image.alt = `Jugger Trójmiasto — ${photo.alt}`;
    image.src = photo.src;
    if (!firstPhotoLoaded) loader.hidden = false;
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

  const openFullscreen = () => {
    if (document.fullscreenElement || !stage.requestFullscreen) return;
    stage.requestFullscreen().catch(() => {
      status.textContent = 'Nie udało się otworzyć zdjęcia na pełnym ekranie.';
    });
  };
  image.addEventListener('click', openFullscreen);
  image.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openFullscreen();
    }
  });
  closeButton.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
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

  let allPhotos = [];
  const selectFolder = () => {
    const folderId = folderSelect.value;
    const matchingPhotos = folderId ? allPhotos.filter((photo) => photo.folderIds?.includes(folderId)) : allPhotos;
    photos = shuffle([...matchingPhotos]);
    current = 0;
    if (!photos.length) {
      image.removeAttribute('src');
      eventLabel.textContent = '';
      count.textContent = '0 / 0';
      progressFill.style.width = '0%';
      status.textContent = 'W tym albumie nie ma zdjęć.';
      return;
    }
    showPhoto(0);
  };
  folderSelect.addEventListener('change', selectFolder);

  loadPhotos()
    .then(({ photos: items, folders }) => {
      allPhotos = items;
      folders.forEach((folder) => {
        const option = document.createElement('option');
        option.value = folder.id;
        option.textContent = folder.label;
        folderSelect.append(option);
      });
      if (!allPhotos.length) throw new Error('The gallery is empty');
      selectFolder();
    })
    .catch((error) => {
      loader.hidden = true;
      console.error('Nie udało się pobrać galerii z Google Drive:', error);
      status.textContent = `Galeria jest chwilowo niedostępna. ${error.message}`;
    });
})();
