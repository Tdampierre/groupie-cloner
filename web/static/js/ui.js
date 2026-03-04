


document.addEventListener('DOMContentLoaded', function () {
	var nav = document.getElementById('mainNav');
	if (!nav) return;
	var toggle = document.createElement('button');
	toggle.id = 'menuToggle';
	toggle.className = 'menu-toggle';
	toggle.setAttribute('aria-expanded','false');
	toggle.setAttribute('aria-label','Ouvrir le menu');
	toggle.textContent = '\u2630';
	var headerContainer = nav.parentElement;
	if (headerContainer) headerContainer.appendChild(toggle);
	function updateNavVisibility() {
		if (window.innerWidth < 700) {
			if (!nav.dataset.init) {
				nav.style.display = 'none';
				nav.dataset.init = 'true';
			}
		} else {
			nav.style.display = 'flex';
			toggle.setAttribute('aria-expanded','false');
		}
	}
	toggle.addEventListener('click', function () {
		var showing = nav.style.display !== 'none';
		if (showing) {
			nav.style.display = 'none';
			toggle.setAttribute('aria-expanded','false');
		} else {
			nav.style.display = 'flex';
			toggle.setAttribute('aria-expanded','true');
		}
	});
	document.querySelectorAll('a[href^="#"]').forEach(function (a) {
		a.addEventListener('click', function (e) {
			var tgt = document.querySelector(this.getAttribute('href'));
			if (tgt) {
				e.preventDefault();
				tgt.scrollIntoView({behavior:'smooth'});
			}
		});
	});
	window.addEventListener('resize', updateNavVisibility);
	updateNavVisibility();
});


document.addEventListener('DOMContentLoaded', function () {
	const LOCAL_API = '/api/artists-proxy';
	const REMOTE_API = 'https://groupietrackers.herokuapp.com/api/artists';
	const LOCAL_LOCATIONS_API = '/api/locations-proxy';
	const REMOTE_LOCATIONS_API = 'https://groupietrackers.herokuapp.com/api/locations';
	const LOCAL_DATES_API = '/api/dates-proxy';
	const REMOTE_DATES_API = 'https://groupietrackers.herokuapp.com/api/dates';
	const LOCAL_RELATIONS_API = '/api/relations-proxy';
	const REMOTE_RELATIONS_API = 'https://groupietrackers.herokuapp.com/api/relation';
	const SAMPLE_ARTISTS = [
		{ id: 0, name: 'Artist Demo 1', image: '/static/images/vinyle.png', members: [], creationDate: 2000 },
		{ id: 1, name: 'Artist Demo 2', image: '/static/images/vinyle.png', members: [], creationDate: 2005 }
	];
	const vinylGrid = document.querySelector('.vinyl-area .vinyl-grid');
	if (!vinylGrid) return;
	let locationsData = null;
	let datesData = null;
	let relationsData = null;
	async function tryFetch(url) {
		const res = await fetch(url, {cache: 'no-store'});
		if (!res.ok) throw new Error('API response ' + res.status);
		return res.json();
	}
	async function loadLocations() {
		try {
			locationsData = await tryFetch(LOCAL_LOCATIONS_API);
		} catch (err) {
			try {
				locationsData = await tryFetch(REMOTE_LOCATIONS_API);
			} catch (err2) {
				console.warn('Failed to load locations from both proxy and remote API', err, err2);
			}
		}
	}
	async function loadDates() {
		try {
			datesData = await tryFetch(LOCAL_DATES_API);
		} catch (err) {
			try {
				datesData = await tryFetch(REMOTE_DATES_API);
			} catch (err2) {
				console.warn('Failed to load dates from both proxy and remote API', err, err2);
			}
		}
	}
	async function loadRelations() {
		try {
			relationsData = await tryFetch(LOCAL_RELATIONS_API);
		} catch (err) {
			try {
				relationsData = await tryFetch(REMOTE_RELATIONS_API);
			} catch (err2) {
				relationsData = { index: [] };
			}
		}
	}
	function getLocationsForArtist(artistId) {
		if (!locationsData || !locationsData.index) return null;
		const artistLoc = locationsData.index.find(l => l.id === artistId);
		return artistLoc ? artistLoc.locations : null;
	}
	function getDatesForArtist(artistId) {
		if (!datesData || !datesData.index) return null;
		const artistDates = datesData.index.find(d => d.id === artistId);
		return artistDates ? artistDates.dates : null;
	}
	function getRelationsForArtist(artistId) {
		if (!relationsData || !relationsData.index) return null;
		const artistRel = relationsData.index.find(r => r.id === artistId);
		return artistRel ? artistRel.datesLocations : null;
	}
	async function loadArtists() {
		await Promise.all([
			loadLocations().catch(() => {}),
			loadDates().catch(() => {}),
			loadRelations().catch(() => {})
		]);
		let data;
		try {
			data = await tryFetch(LOCAL_API);
		} catch (err) {
			try {
				data = await tryFetch(REMOTE_API);
			} catch (err2) {
				data = SAMPLE_ARTISTS;
			}
		}
		const artists = Array.isArray(data) ? data : (data.artists || data);
		if (!artists || !artists.length) return;
		vinylGrid.innerHTML = '';
		artists.forEach((a) => {
			const item = document.createElement('div');
			item.className = 'vinyl-item';
			const frame = document.createElement('div');
			frame.className = 'vinyl-frame';
			frame.style.cursor = 'pointer';
			const cover = document.createElement('img');
			cover.className = 'vinyl-cover';
			cover.alt = a.name || '';
			cover.src = a.image || '/static/images/vinyle.png';
			frame.appendChild(cover);
			item.appendChild(frame);
			const caption = document.createElement('div');
			caption.className = 'vinyl-caption';
			caption.textContent = (a.name || '') + ' (#' + a.id + ')';
			item.appendChild(caption);
			frame.addEventListener('click', function () {
				openArtistModal(a);
			});
			vinylGrid.appendChild(item);
		});
	}
	let modalEl = null;
	function createEl(tag, className, text) {
		var el = document.createElement(tag);
		if (className) el.className = className;
		if (text) el.textContent = text;
		return el;
	}
	function createModal() {
		modalEl = createEl('div', 'artist-modal');
		modalEl.id = 'artistModal';
		var panel = createEl('div', 'artist-modal__panel');
		panel.setAttribute('role', 'dialog');
		panel.setAttribute('aria-modal', 'true');
		var closeBtn = createEl('button', 'artist-modal__close', '×');
		closeBtn.setAttribute('aria-label', 'Fermer');
		closeBtn.addEventListener('click', hideModal);
		modalEl.closeBtn = closeBtn;
		var content = createEl('div', 'artist-modal__content');
		panel.appendChild(closeBtn);
		panel.appendChild(content);
		modalEl.appendChild(panel);
		document.body.appendChild(modalEl);
		modalEl.addEventListener('click', function (e) { if (e.target === modalEl) hideModal(); });
	}
	function buildMembersList(membersArr) {
		if (!membersArr || !membersArr.length) {
			var empty = createEl('em');
			empty.textContent = 'Aucun membre listé';
			return empty;
		}
		var ul = createEl('ul', 'artist-members');
		membersArr.forEach(function (m) {
			ul.appendChild(createEl('li', '', m));
		});
		return ul;
	}
	function buildSection(title, contentEl) {
		var section = createEl('section', 'artist-section');
		section.appendChild(createEl('h3', '', title));
		if (contentEl) section.appendChild(contentEl);
		return section;
	}
	function buildLocationsSection(artist) {
		var locations = getLocationsForArtist(artist.id);
		if (!locations || !locations.length) {
			return buildSection('Lieux de concerts', createEl('p', 'muted', 'Aucun lieu disponible pour cet artiste.'));
		}
		var locList = createEl('ul', 'artist-locations');
		locations.forEach(function (loc) {
			locList.appendChild(createEl('li', '', formatLocationName(loc)));
		});
		return buildSection('Lieux de concerts', locList);
	}
	function buildDatesSection(artist) {
		var artistDates = getDatesForArtist(artist.id);
		if (!artistDates || !artistDates.length) {
			return buildSection('Dates', createEl('p', 'muted', 'Aucune date connue pour cet artiste.'));
		}
		var dateList = createEl('ul', 'artist-dates');
		artistDates.forEach(function (d) {
			dateList.appendChild(createEl('li', '', formatDateLabel(d)));
		});
		return buildSection('Dates', dateList);
	}
	function buildRelationsSection(artist) {
		var rel = getRelationsForArtist(artist.id);
		if (!rel || Object.keys(rel).length === 0) {
			return buildSection('Dates par lieu', createEl('p', 'muted', 'Aucune relation disponible.'));
		}
		var relList = createEl('div', 'artist-relations');
		Object.keys(rel).forEach(function (locKey) {
			var group = createEl('div', 'artist-relations__group');
			group.appendChild(createEl('div', 'artist-relations__loc', formatLocationName(locKey)));
			var datesArr = rel[locKey] || [];
			var ul = createEl('ul', 'artist-relations__dates');
			datesArr.forEach(function (d) {
				ul.appendChild(createEl('li', '', formatDateLabel(d)));
			});
			group.appendChild(ul);
			relList.appendChild(group);
		});
		return buildSection('Dates par lieu', relList);
	}
	function formatLocationName(loc) {
		if (!loc) return '';
		var formatted = loc.replace(/_/g, ' ').replace(/-/g, ', ');
		return formatted.split(' ').map(function (w) {
			return w ? w.charAt(0).toUpperCase() + w.slice(1) : '';
		}).join(' ');
	}
	function formatDateLabel(dateStr) {
		if (!dateStr) return '';
		var clean = dateStr.replace(/^\*/, '');
		return clean.replace(/-/g, '/');
	}
	function openArtistModal(artist) {
		if (!modalEl) createModal();
		var panel = modalEl.querySelector('.artist-modal__content');
		while (panel.firstChild) panel.removeChild(panel.firstChild);
		var membersArr = Array.isArray(artist.members) ? artist.members : (artist.members ? [artist.members] : []);
		var hero = createEl('div', 'artist-modal__hero');
		if (artist.image) {
			var cover = createEl('img', 'artist-cover');
			cover.src = artist.image;
			cover.alt = artist.name || '';
			hero.appendChild(cover);
		}
		var head = createEl('div', 'artist-modal__head');
		head.appendChild(createEl('h2', '', artist.name || 'Artiste'));
		head.appendChild(createEl('p', 'muted', 'Année de création: ' + (artist.creationDate || '—')));
		hero.appendChild(head);
		var body = createEl('div', 'artist-modal__body');
		var mainView = createEl('div', 'artist-main');
		mainView.appendChild(createEl('h3', '', 'Membres'));
		mainView.appendChild(buildMembersList(membersArr));
		mainView.appendChild(createEl('p', '', 'Premier album: ' + (artist.firstAlbum || '—')));
		var actions = createEl('div', 'artist-links');
		var detail = createEl('div', 'artist-detail is-hidden');
		var detailHeader = createEl('div', 'artist-detail__head');
		var backBtn = createEl('button', 'artist-link-btn artist-link-btn--ghost', 'Retour');
		var detailTitle = createEl('h3', '', '');
		var detailContent = createEl('div', 'artist-detail__content');
		function showMain() {
			mainView.classList.remove('is-hidden');
			actions.classList.remove('is-hidden');
			detail.classList.add('is-hidden');
			hero.classList.remove('is-hidden');
			if (modalEl.closeBtn) modalEl.closeBtn.classList.remove('is-hidden');
		}
		backBtn.type = 'button';
		backBtn.addEventListener('click', function () {
			showMain();
			backBtn.blur();
		});
		detailHeader.appendChild(backBtn);
		detailHeader.appendChild(detailTitle);
		detail.appendChild(detailHeader);
		detail.appendChild(detailContent);
		function addInfoButton(label, key, builder) {
			var btn = createEl('button', 'artist-link-btn', label);
			btn.type = 'button';
			btn.addEventListener('click', function () {
				var section = builder();
				if (!section) {
					section = buildSection(label, createEl('p', 'muted', 'Données indisponibles pour cet artiste.'));
				}
				detailTitle.textContent = label;
				while (detailContent.firstChild) detailContent.removeChild(detailContent.firstChild);
				detailContent.appendChild(section);
				mainView.classList.add('is-hidden');
				actions.classList.add('is-hidden');
				detail.classList.remove('is-hidden');
				hero.classList.add('is-hidden');
				if (modalEl.closeBtn) modalEl.closeBtn.classList.add('is-hidden');
				backBtn.focus();
			});
			actions.appendChild(btn);
		}
		addInfoButton('Locations', 'locations', function () { return buildLocationsSection(artist); });
		addInfoButton('Dates', 'dates', function () { return buildDatesSection(artist); });
		addInfoButton('Relations', 'relations', function () { return buildRelationsSection(artist); });
		body.appendChild(mainView);
		body.appendChild(actions);
		body.appendChild(detail);
		panel.appendChild(hero);
		panel.appendChild(body);
		modalEl.classList.add('open');
	}
	function hideModal() {
		if (modalEl) modalEl.classList.remove('open');
	}
	loadArtists();
	});
