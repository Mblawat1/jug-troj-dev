document.addEventListener('DOMContentLoaded', async () => {
  const tabs = document.querySelector('.activity-year-tabs');
  const panels = document.querySelector('.activity-year-panels');
  if (!tabs || !panels) return;

  try {
    const fileId = '1hYYgzZEM-t9kzh6oIrL7xESHEWE7XdVF';
    const apiKey = window.JUGGER_DRIVE_API_KEY;
    if (!apiKey) throw new Error('Missing Google Drive API key');

    const params = new URLSearchParams({ alt: 'media', key: apiKey });
    const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?${params}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const years = await response.json();
    if (!Array.isArray(years)) throw new Error('Invalid activities data');

    const orderedYears = [...years].sort((a, b) => Number(b.year) - Number(a.year));
    const allEvents = orderedYears.flatMap(({ events = [] }) =>
      events
    ).sort((a, b) => (b.sortDate || '').localeCompare(a.sortDate || ''));
    const tabsAndPanels = [];

    const recentPanel = createPanel('recent', 'Najnowsze');
    const recentEvents = allEvents.slice(0, 5);
    if (recentEvents.length) {
      const recentList = createList(recentEvents);
      recentPanel.append(recentList);
    } else {
      recentPanel.append(createEmptyMessage('Brak dodanych wydarzeń.'));
    }
    addTab('recent', 'Najnowsze', recentPanel, recentEvents);

    orderedYears.forEach(({ year, events = [] }) => {
      const panel = createPanel(year, `Wydarzenia w ${year} roku`);
      if (events.length) {
        const sortedEvents = [...events].sort((a, b) => (b.sortDate || '').localeCompare(a.sortDate || ''));
        panel.append(createList(sortedEvents));
      } else {
        panel.append(createEmptyMessage('Brak dodanych wydarzeń w tym roku.'));
      }
      addTab(year, year, panel, events);
    });

    function addTab(key, label, panel, panelEvents) {
      const button = document.createElement('button');
      button.type = 'button';
      button.id = `activity-tab-${key}`;
      button.className = 'activity-year-tab';
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', panel.id);
      button.setAttribute('aria-selected', 'false');
      button.tabIndex = -1;
      button.textContent = label;
      tabs.append(button);
      panels.append(panel);
      tabsAndPanels.push({ button, panel, events: panelEvents });
    }

    function createPanel(key, label) {
      const panel = document.createElement('section');
      panel.id = `activity-year-panel-${key}`;
      panel.className = 'activity-year';
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-label', label);
      panel.hidden = true;
      return panel;
    }

    function activate(index, moveFocus = false) {
      tabsAndPanels.forEach(({ button, panel }, tabIndex) => {
        const active = tabIndex === index;
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
        panel.hidden = !active;
      });
      if (moveFocus) tabsAndPanels[index].button.focus();
    }

    tabsAndPanels.forEach(({ button }, index) => {
      button.addEventListener('click', () => activate(index));
      button.addEventListener('keydown', (event) => {
        let nextIndex;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabsAndPanels.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabsAndPanels.length) % tabsAndPanels.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabsAndPanels.length - 1;
        else return;
        event.preventDefault();
        activate(nextIndex, true);
      });
    });

    activate(0);
    try {
      const driveLogos = await loadDriveLogos(apiKey, allEvents);
      panels.querySelectorAll('img[data-drive-name]').forEach((image) => {
        const fileId = driveLogos.get(image.dataset.driveName);
        if (fileId) {
          image.src = `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w800&key=${encodeURIComponent(apiKey)}`;
          image.loading = 'eager';
        } else {
          image.remove();
        }
      });
    } catch (error) {
      console.error('Nie udało się pobrać logotypów z Google Drive:', error);
    }
  } catch (error) {
    const errorMessage = createEmptyMessage('Nie udało się wczytać listy wydarzeń.');
    panels.append(errorMessage);
    console.error('Nie udało się wczytać activities.json:', error);
  }
});

async function loadDriveLogos(apiKey, events) {
  const folderId = '1EAz-Ix8TmKGHKdoKy9yXZB045vZyjXot';
  const requiredNames = [...new Set(events
    .map((event) => event.image?.split('/').pop().toLowerCase())
    .filter(Boolean))];
  if (!requiredNames.length) return new Map();

  const nameQuery = requiredNames
    .map((name) => `name = '${name.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`)
    .join(' or ');
  const params = new URLSearchParams({
    q: `'${folderId}' in parents and trashed = false and (${nameQuery})`,
    fields: 'files(id,name,mimeType)',
    pageSize: String(requiredNames.length),
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
    key: apiKey
  });
  const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(`Drive logos HTTP ${response.status}: ${body?.error?.message || response.statusText}`);
  }
  const { files = [] } = await response.json();
  return new Map(files
    .filter((file) => file.mimeType?.startsWith('image/'))
    .map((file) => [file.name.toLowerCase(), file.id]));
}

function createList(events) {
  const list = document.createElement('ul');
  list.className = 'activity-items';
  events.forEach((event) => list.append(createActivityItem(event)));
  return list;
}

function createEmptyMessage(message) {
  const emptyMessage = document.createElement('p');
  emptyMessage.className = 'activity-empty';
  emptyMessage.textContent = message;
  return emptyMessage;
}

function createActivityItem(event) {
  const item = document.createElement('li');
  item.className = 'activity-item';

  if (event.image) {
    const fileName = event.image.split('/').pop().toLowerCase();
    const image = document.createElement('img');
    image.dataset.driveName = fileName;
    image.alt = event.imageAlt || '';
    image.loading = 'eager';
    item.append(image);
  }

  const description = document.createElement('div');
  description.className = 'activity-description';
  const title = document.createElement('h5');
  title.textContent = event.title || '';
  description.append(title);

  if (event.date) {
    const date = document.createElement('p');
    date.className = 'activity-date';
    date.textContent = event.date;
    description.append(date);
  }

  if (event.description) {
    const details = document.createElement('p');
    details.textContent = event.description;
    description.append(details);
  }
  item.append(description);

  if (event.link) {
    const link = document.createElement('a');
    link.className = 'text-link';
    link.href = event.link;
    link.target = '_blank';
    link.rel = 'noopener';
    link.append(document.createTextNode('Więcej informacji'));
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    link.append(arrow);
    item.append(link);
  }

  return item;
}
