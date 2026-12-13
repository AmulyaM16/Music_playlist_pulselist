/**
 * Doubly Linked List implementation for PulseList
 * - Searches real commercial songs via iTunes Search API (official 30-second audio previews)
 * - Loads full-length local audio files (.mp3, .wav, .ogg, .m4a) via HTML5 File API
 * - Supports direct audio stream URLs
 * - No random synth fallback: if a track has no audio URL/file, notifies the user cleanly
 */
class SongNode {
  constructor(id, title, artist, album, genre, durationSec, audioUrl = null, sourceType = "none", artworkUrl = null) {
    this.id = id;
    this.title = title;
    this.artist = artist;
    this.album = album || "Single";
    this.genre = genre || "Pop";
    this.durationSec = durationSec;
    this.audioUrl = audioUrl || null;
    this.sourceType = sourceType; // "preview" | "local" | "stream" | "none"
    this.artworkUrl = artworkUrl || null;
    this.playCount = 0;
    this.prev = null;
    this.next = null;
  }
}

class HistoryNode {
  constructor(song) {
    this.songId = song.id;
    this.title = song.title;
    this.artist = song.artist;
    this.durationSec = song.durationSec;
    const now = new Date();
    this.playedAt = now.toTimeString().slice(0, 8);
    this.prev = null;
    this.next = null;
  }
}

class DoublyLinkedHistory {
  constructor(maxItems = 50) {
    this.head = null;
    this.tail = null;
    this.count = 0;
    this.maxItems = maxItems;
  }

  push(song) {
    if (!song) return;
    const node = new HistoryNode(song);
    node.next = this.head;
    if (this.head) {
      this.head.prev = node;
    } else {
      this.tail = node;
    }
    this.head = node;
    this.count++;

    while (this.count > this.maxItems && this.tail) {
      const oldTail = this.tail;
      this.tail = oldTail.prev;
      if (this.tail) {
        this.tail.next = null;
      } else {
        this.head = null;
      }
      this.count--;
    }
  }

  clear() {
    this.head = null;
    this.tail = null;
    this.count = 0;
  }

  toArray() {
    const items = [];
    let curr = this.head;
    while (curr) {
      items.push(curr);
      curr = curr.next;
    }
    return items;
  }
}

class DoublyLinkedPlaylist {
  constructor(history) {
    this.history = history;
    this.head = null;
    this.tail = null;
    this.current = null;
    this.count = 0;
    this.nextId = 1;
    this.loopMode = true;
  }

  findById(id) {
    let curr = this.head;
    while (curr) {
      if (curr.id === id) return curr;
      curr = curr.next;
    }
    return null;
  }

  addSong(title, artist, album, genre, durationSec, audioUrl = null, sourceType = "none", artworkUrl = null) {
    const node = new SongNode(this.nextId++, title, artist, album, genre, durationSec, audioUrl, sourceType, artworkUrl);
    if (!this.head) {
      this.head = node;
      this.tail = node;
      this.current = node;
    } else {
      node.prev = this.tail;
      this.tail.next = node;
      this.tail = node;
    }
    this.count++;
    return node;
  }

  deleteSongById(id) {
    const curr = this.findById(id);
    if (!curr) return null;

    if (curr.sourceType === "local" && curr.audioUrl) {
      URL.revokeObjectURL(curr.audioUrl);
    }

    if (this.current === curr) {
      if (curr.next) {
        this.current = curr.next;
      } else if (curr.prev) {
        this.current = curr.prev;
      } else {
        this.current = null;
      }
    }

    if (curr.prev) {
      curr.prev.next = curr.next;
    } else {
      this.head = curr.next;
    }

    if (curr.next) {
      curr.next.prev = curr.prev;
    } else {
      this.tail = curr.prev;
    }

    curr.prev = null;
    curr.next = null;
    this.count--;
    return curr;
  }

  moveUp(id) {
    const node = this.findById(id);
    if (!node || !node.prev) return false;

    const first = node.prev;
    const before = first.prev;
    const after = node.next;

    if (before) {
      before.next = node;
    } else {
      this.head = node;
    }
    node.prev = before;

    node.next = first;
    first.prev = node;

    first.next = after;
    if (after) {
      after.prev = first;
    } else {
      this.tail = first;
    }
    return true;
  }

  moveDown(id) {
    const node = this.findById(id);
    if (!node || !node.next) return false;
    return this.moveUp(node.next.id);
  }

  moveToIndex(id, targetIndex) {
    if (this.count < 2) return false;
    const node = this.findById(id);
    if (!node) return false;

    const clamped = Math.max(0, Math.min(targetIndex, this.count - 1));
    const arr = this.toArray();
    const currIdx = arr.indexOf(node);
    if (currIdx === -1 || currIdx === clamped) return true;

    if (node.prev) node.prev.next = node.next;
    else this.head = node.next;
    if (node.next) node.next.prev = node.prev;
    else this.tail = node.prev;
    node.prev = null;
    node.next = null;

    if (clamped === 0) {
      node.next = this.head;
      if (this.head) this.head.prev = node;
      this.head = node;
      if (!this.tail) this.tail = node;
      return true;
    }

    let insAfter = this.head;
    for (let i = 0; i < clamped - 1 && insAfter.next; i++) {
      insAfter = insAfter.next;
    }

    node.prev = insAfter;
    node.next = insAfter.next;
    if (insAfter.next) {
      insAfter.next.prev = node;
    } else {
      this.tail = node;
    }
    insAfter.next = node;
    return true;
  }

  selectSongById(id) {
    const s = this.findById(id);
    if (!s) return null;
    this.current = s;
    return s;
  }

  playNext() {
    if (!this.current) return null;
    if (this.current.next) {
      this.current = this.current.next;
    } else if (this.loopMode && this.head) {
      this.current = this.head;
    } else {
      return null;
    }
    return this.current;
  }

  playPrev() {
    if (!this.current) return null;
    if (this.current.prev) {
      this.current = this.current.prev;
    } else if (this.loopMode && this.tail) {
      this.current = this.tail;
    } else {
      return null;
    }
    return this.current;
  }

  reshuffle() {
    if (this.count < 2) return false;
    const nodes = this.toArray();
    for (let i = nodes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nodes[i], nodes[j]] = [nodes[j], nodes[i]];
    }
    for (let i = 0; i < nodes.length; i++) {
      nodes[i].prev = i > 0 ? nodes[i - 1] : null;
      nodes[i].next = i < nodes.length - 1 ? nodes[i + 1] : null;
    }
    this.head = nodes[0];
    this.tail = nodes[nodes.length - 1];
    if (!this.current) this.current = this.head;
    return true;
  }

  toggleLoop() {
    this.loopMode = !this.loopMode;
    return this.loopMode;
  }

  toArray() {
    const out = [];
    let curr = this.head;
    while (curr) {
      out.push(curr);
      curr = curr.next;
    }
    return out;
  }

  getTotalDurationSec() {
    let total = 0;
    let curr = this.head;
    while (curr) {
      total += curr.durationSec;
      curr = curr.next;
    }
    return total;
  }
}

/* State & DOM */
const historyList = new DoublyLinkedHistory(50);
const playlist = new DoublyLinkedPlaylist(historyList);
const audio = document.getElementById("audioPlayer");

let searchQuery = "";
let searchField = "all";
let searchResults = [];
let isPlaying = false;
let elapsedSec = 0;
let draggedSongId = null;

const dom = {
  playlistStats: document.getElementById("playlistStats"),
  searchField: document.getElementById("searchField"),
  searchInput: document.getElementById("searchInput"),
  tabSearchSongs: document.getElementById("tabSearchSongs"),
  tabLocalAudio: document.getElementById("tabLocalAudio"),
  tabAddCustom: document.getElementById("tabAddCustom"),
  searchSongsPanel: document.getElementById("searchSongsPanel"),
  localAudioPanel: document.getElementById("localAudioPanel"),
  addCustomPanel: document.getElementById("addCustomPanel"),
  itunesSearchForm: document.getElementById("itunesSearchForm"),
  itunesQueryInput: document.getElementById("itunesQueryInput"),
  catalogStatus: document.getElementById("catalogStatus"),
  catalogList: document.getElementById("catalogList"),
  localFileInput: document.getElementById("localFileInput"),
  addSongForm: document.getElementById("addSongForm"),
  songTitle: document.getElementById("songTitle"),
  songArtist: document.getElementById("songArtist"),
  songAlbum: document.getElementById("songAlbum"),
  songGenre: document.getElementById("songGenre"),
  songUrl: document.getElementById("songUrl"),
  songMins: document.getElementById("songMins"),
  songSecs: document.getElementById("songSecs"),
  formError: document.getElementById("formError"),
  btnResetSample: document.getElementById("btnResetSample"),
  tabPlaylist: document.getElementById("tabPlaylist"),
  tabNodes: document.getElementById("tabNodes"),
  tableView: document.getElementById("tableView"),
  nodesView: document.getElementById("nodesView"),
  playlistBody: document.getElementById("playlistBody"),
  nodeChainContainer: document.getElementById("nodeChainContainer"),
  emptyState: document.getElementById("emptyState"),
  historyList: document.getElementById("historyList"),
  historyEmpty: document.getElementById("historyEmpty"),
  btnClearHistory: document.getElementById("btnClearHistory"),
  discArt: document.getElementById("discArt"),
  npTitle: document.getElementById("npTitle"),
  npArtist: document.getElementById("npArtist"),
  npPointers: document.getElementById("npPointers"),
  npSource: document.getElementById("npSource"),
  btnShuffle: document.getElementById("btnShuffle"),
  btnPrev: document.getElementById("btnPrev"),
  btnPlayPause: document.getElementById("btnPlayPause"),
  btnNext: document.getElementById("btnNext"),
  btnLoop: document.getElementById("btnLoop"),
  elapsedTime: document.getElementById("elapsedTime"),
  totalTime: document.getElementById("totalTime"),
  seekBar: document.getElementById("seekBar"),
  volumeBar: document.getElementById("volumeBar"),
  toast: document.getElementById("toast"),
};

audio.volume = Number(dom.volumeBar.value);

let toastTimer = null;
function showToast(msg) {
  if (!msg) return;
  dom.toast.textContent = msg;
  dom.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove("show"), 3000);
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text || "";
  return div.innerHTML;
}

function syncPlayUI(playing) {
  isPlaying = playing;
  dom.btnPlayPause.textContent = isPlaying ? "⏸" : "▶";
  dom.discArt.classList.toggle("spinning", isPlaying);
}

/* Search Real Songs via iTunes Search API (30s Previews) */
async function searchRealSongs(term) {
  const cleanTerm = (term || "").trim();
  if (!cleanTerm) return;

  dom.catalogStatus.textContent = `Searching "${cleanTerm}"...`;
  dom.catalogList.innerHTML = "";

  try {
    const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanTerm)}&media=music&entity=song&limit=12`;
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error("Search request failed");
    const data = await res.json();

    searchResults = (data.results || [])
      .filter((r) => Boolean(r.previewUrl))
      .map((r) => ({
        title: r.trackName || "Unknown Track",
        artist: r.artistName || "Unknown Artist",
        album: r.collectionName || "Single",
        genre: r.primaryGenreName || "Pop",
        durationSec: 30,
        audioUrl: r.previewUrl,
        sourceType: "preview",
        artworkUrl: r.artworkUrl100 || null
      }));

    if (searchResults.length === 0) {
      dom.catalogStatus.textContent = `No playable previews found for "${cleanTerm}".`;
      return;
    }

    dom.catalogStatus.textContent = `Found ${searchResults.length} tracks (30s official previews):`;
    renderSearchResults();
  } catch (_) {
    dom.catalogStatus.textContent = "Could not reach iTunes Search (offline or blocked). Load local files instead.";
  }
}

function renderSearchResults() {
  dom.catalogList.innerHTML = searchResults
    .map((item, idx) => `
      <div class="catalog-card">
        <div class="catalog-left">
          ${item.artworkUrl ? `<img class="catalog-art" src="${escapeHtml(item.artworkUrl)}" alt="" />` : ""}
          <div class="catalog-info">
            <div class="catalog-title">${escapeHtml(item.title)}</div>
            <div class="catalog-meta">${escapeHtml(item.artist)} • 00:30 preview</div>
          </div>
        </div>
        <div class="catalog-actions">
          <button type="button" class="mini-btn" data-result-play="${idx}" title="Add & Play Preview">▶</button>
          <button type="button" class="mini-btn" data-result-add="${idx}" title="Add to Playlist">+ Add</button>
        </div>
      </div>
    `)
    .join("");
}

function startSong(song, recordHistory = true) {
  if (!song) return;
  playlist.current = song;
  elapsedSec = 0;

  if (!song.audioUrl) {
    audio.pause();
    audio.removeAttribute("src");
    syncPlayUI(false);
    render();
    showToast(`No playable audio link for "${song.title}" — add a local file or audio URL.`);
    return;
  }

  if (recordHistory) {
    song.playCount++;
    historyList.push(song);
  }

  audio.src = song.audioUrl;
  audio.currentTime = 0;
  audio.play().then(() => {
    syncPlayUI(true);
    render();
    const label = song.sourceType === "preview" ? "30s preview" : "audio";
    showToast(`Playing ${label}: "${song.title}"`);
  }).catch(() => {
    syncPlayUI(false);
    render();
    showToast(`Unable to play "${song.title}" — check the audio URL or load a local file.`);
  });
}

function togglePlayPause() {
  const curr = playlist.current;
  if (!curr) return;

  if (!curr.audioUrl) {
    showToast(`No playable audio link for "${curr.title}" — add a local file or audio URL.`);
    return;
  }

  if (!audio.src) {
    startSong(curr, true);
    return;
  }

  if (audio.paused) {
    audio.play().then(() => {
      syncPlayUI(true);
      render();
    }).catch(() => {
      syncPlayUI(false);
      showToast(`Unable to play "${curr.title}".`);
    });
  } else {
    audio.pause();
    syncPlayUI(false);
    render();
  }
}

/* HTML5 Audio Events */
audio.addEventListener("loadedmetadata", () => {
  if (playlist.current && Number.isFinite(audio.duration) && audio.duration > 0) {
    playlist.current.durationSec = Math.round(audio.duration);
    updateProgressUI(playlist.current.durationSec);
    render();
  }
});

audio.addEventListener("timeupdate", () => {
  if (!playlist.current) return;
  elapsedSec = Math.floor(audio.currentTime || 0);
  const dur = (Number.isFinite(audio.duration) && audio.duration > 0)
    ? Math.round(audio.duration)
    : playlist.current.durationSec;
  updateProgressUI(dur);
});

audio.addEventListener("ended", () => {
  const nxt = playlist.playNext();
  if (nxt) {
    startSong(nxt, true);
  } else {
    elapsedSec = 0;
    syncPlayUI(false);
    render();
  }
});

function updateProgressUI(durationSec) {
  const dur = Math.max(1, durationSec || 1);
  dom.elapsedTime.textContent = formatDuration(elapsedSec);
  dom.totalTime.textContent = formatDuration(durationSec || 0);
  dom.seekBar.max = String(dur);
  dom.seekBar.value = String(Math.min(elapsedSec, dur));
}

function seedSamples() {
  audio.pause();
  audio.removeAttribute("src");
  elapsedSec = 0;
  syncPlayUI(false);

  playlist.toArray().forEach((s) => {
    if (s.sourceType === "local" && s.audioUrl) {
      URL.revokeObjectURL(s.audioUrl);
    }
  });

  playlist.head = null;
  playlist.tail = null;
  playlist.current = null;
  playlist.count = 0;
  playlist.nextId = 1;
  historyList.clear();

  playlist.addSong(
    "SoundHelix Song 1 (Full Track)",
    "SoundHelix",
    "Full Stream Demo",
    "Electronic",
    372,
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    "stream",
    null
  );
  playlist.addSong(
    "SoundHelix Song 2 (Full Track)",
    "SoundHelix",
    "Full Stream Demo",
    "Electronic",
    425,
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    "stream",
    null
  );
}

function getFilteredSongs() {
  const all = playlist.toArray().map((song, index) => ({ song, index }));
  const q = searchQuery.trim().toLowerCase();
  if (!q) return all;

  return all.filter(({ song }) => {
    if (searchField === "title") return song.title.toLowerCase().includes(q);
    if (searchField === "artist") return song.artist.toLowerCase().includes(q);
    if (searchField === "genre") return song.genre.toLowerCase().includes(q);
    return (
      song.title.toLowerCase().includes(q) ||
      song.artist.toLowerCase().includes(q) ||
      song.album.toLowerCase().includes(q) ||
      song.genre.toLowerCase().includes(q)
    );
  });
}

function getSourceBadge(sourceType) {
  if (sourceType === "preview") return `<span class="source-tag">30s Preview</span>`;
  if (sourceType === "local") return `<span class="source-tag local">Local Full</span>`;
  if (sourceType === "stream") return `<span class="source-tag">Stream URL</span>`;
  return `<span class="source-tag none">No Audio</span>`;
}

function render() {
  const totalSec = playlist.getTotalDurationSec();
  dom.playlistStats.textContent = `${playlist.count} Song${playlist.count === 1 ? "" : "s"} • ${formatDuration(totalSec)} Total`;
  dom.btnLoop.classList.toggle("active-toggle", playlist.loopMode);

  const curr = playlist.current;
  if (curr) {
    const prevLabel = curr.prev ? `[#${curr.prev.id}] ${curr.prev.title}` : "NULL";
    const nextLabel = curr.next ? `[#${curr.next.id}] ${curr.next.title}` : "NULL";
    dom.npTitle.textContent = curr.title;
    dom.npArtist.textContent = `${curr.artist} • ${curr.album}`;
    dom.npPointers.textContent = `prev: ${prevLabel} | next: ${nextLabel}`;
    dom.discArt.innerHTML = curr.artworkUrl ? `<img src="${escapeHtml(curr.artworkUrl)}" alt="" />` : "♪";

    if (curr.sourceType === "preview") dom.npSource.textContent = "30s Preview";
    else if (curr.sourceType === "local") dom.npSource.textContent = "Local Full";
    else if (curr.sourceType === "stream") dom.npSource.textContent = "Stream URL";
    else dom.npSource.textContent = "No Audio";

    updateProgressUI(curr.durationSec);
  } else {
    syncPlayUI(false);
    dom.npTitle.textContent = "No Song Selected";
    dom.npArtist.textContent = "Search a song or load local audio files";
    dom.npPointers.textContent = "prev: NULL | next: NULL";
    dom.discArt.innerHTML = "♪";
    dom.npSource.textContent = "—";
    updateProgressUI(0);
  }

  const filtered = getFilteredSongs();
  if (filtered.length === 0) {
    dom.emptyState.classList.remove("hidden");
    dom.playlistBody.innerHTML = "";
    dom.nodeChainContainer.innerHTML = "";
  } else {
    dom.emptyState.classList.add("hidden");
    const isFiltered = searchQuery.trim().length > 0;

    dom.playlistBody.innerHTML = filtered
      .map(({ song: s, index }) => {
        const isCurr = curr && curr.id === s.id;
        const isFirst = s === playlist.head;
        const isLast = s === playlist.tail;
        const tag = getSourceBadge(s.sourceType);

        return `
          <tr class="${isCurr ? "active-row" : ""}" draggable="${!isFiltered}" data-song-id="${s.id}" data-song-index="${index}">
            <td class="drag-handle" title="${isFiltered ? "Clear search to drag-reorder" : "Drag to rearrange"}">⋮⋮</td>
            <td>${isCurr ? "▶" : index + 1}</td>
            <td class="track-title-cell" data-play-id="${s.id}">
              <div class="song-name">${escapeHtml(s.title)}${tag}</div>
              <div class="album-sub">${escapeHtml(s.album)}</div>
            </td>
            <td>${escapeHtml(s.artist)}</td>
            <td>${escapeHtml(s.genre)}</td>
            <td>${formatDuration(s.durationSec)}</td>
            <td>${s.playCount}</td>
            <td>
              <div class="row-actions">
                <button type="button" class="mini-btn" data-move-up="${s.id}" ${isFirst || isFiltered ? "disabled" : ""} title="Move Up">▲</button>
                <button type="button" class="mini-btn" data-move-down="${s.id}" ${isLast || isFiltered ? "disabled" : ""} title="Move Down">▼</button>
                <button type="button" class="mini-btn" data-play-id="${s.id}" title="Play Now">Play</button>
                <button type="button" class="mini-btn danger" data-delete-id="${s.id}" title="Delete Song">✕</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    const chain = ['<div class="null-box">HEAD ← NULL</div>'];
    filtered.forEach(({ song: s }, idx) => {
      const isCurr = curr && curr.id === s.id;
      const badges = [`#${s.id}`];
      if (s === playlist.head) badges.push("HEAD");
      if (s === playlist.tail) badges.push("TAIL");
      if (isCurr) badges.push("CURRENT");

      chain.push(`
        <div class="dll-node ${isCurr ? "active-node" : ""}" data-play-id="${s.id}">
          <div class="node-badges">${badges.map((b) => `<span class="badge-mini">${b}</span>`).join("")}</div>
          <div class="song-name">${escapeHtml(s.title)}</div>
          <div class="album-sub">${escapeHtml(s.artist)} • ${formatDuration(s.durationSec)}</div>
        </div>
      `);
      if (idx < filtered.length - 1) {
        chain.push('<div class="arrow-pair">⇄</div>');
      }
    });
    chain.push('<div class="null-box">NULL → TAIL</div>');
    dom.nodeChainContainer.innerHTML = chain.join("");
  }

  const hItems = historyList.toArray();
  if (hItems.length === 0) {
    dom.historyEmpty.classList.remove("hidden");
    dom.historyList.innerHTML = "";
  } else {
    dom.historyEmpty.classList.add("hidden");
    dom.historyList.innerHTML = hItems
      .map(
        (h) => `
        <li class="history-item" data-play-id="${h.songId}" title="Click to play again">
          <div>
            <div class="history-title">${escapeHtml(h.title)}</div>
            <div class="history-meta">${escapeHtml(h.artist)} • ${formatDuration(h.durationSec)}</div>
          </div>
          <span class="history-time">${escapeHtml(h.playedAt)}</span>
        </li>
      `
      )
      .join("");
  }
}

/* Sidebar Tab Switching */
function setSidebarTab(activeTab) {
  dom.tabSearchSongs.classList.toggle("active", activeTab === "search");
  dom.tabLocalAudio.classList.toggle("active", activeTab === "local");
  dom.tabAddCustom.classList.toggle("active", activeTab === "custom");

  dom.searchSongsPanel.classList.toggle("hidden", activeTab !== "search");
  dom.localAudioPanel.classList.toggle("hidden", activeTab !== "local");
  dom.addCustomPanel.classList.toggle("hidden", activeTab !== "custom");
}

dom.tabSearchSongs.addEventListener("click", () => setSidebarTab("search"));
dom.tabLocalAudio.addEventListener("click", () => setSidebarTab("local"));
dom.tabAddCustom.addEventListener("click", () => setSidebarTab("custom"));

/* Real Song Search Form */
dom.itunesSearchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  searchRealSongs(dom.itunesQueryInput.value);
});

dom.catalogList.addEventListener("click", (e) => {
  const addBtn = e.target.closest("[data-result-add]");
  const playBtn = e.target.closest("[data-result-play]");
  const idxStr = addBtn ? addBtn.dataset.resultAdd : (playBtn ? playBtn.dataset.resultPlay : null);
  if (idxStr === null) return;

  const item = searchResults[Number(idxStr)];
  if (!item) return;

  const addedNode = playlist.addSong(
    item.title,
    item.artist,
    item.album,
    item.genre,
    item.durationSec,
    item.audioUrl,
    "preview",
    item.artworkUrl
  );
  render();

  if (playBtn) {
    startSong(addedNode, true);
  } else {
    showToast(`Added "${item.title}" (30s preview) to playlist`);
  }
});

/* Local Full Audio Loader */
dom.localFileInput.addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  if (files.length === 0) return;

  let firstAdded = null;
  for (const file of files) {
    const objectUrl = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, "");
    const node = playlist.addSong(
      cleanName,
      "Local Audio File",
      "Device Storage",
      "Local MP3/Audio",
      180,
      objectUrl,
      "local",
      null
    );
    if (!firstAdded) firstAdded = node;
  }

  e.target.value = "";
  render();
  showToast(`Loaded ${files.length} full audio file${files.length === 1 ? "" : "s"}`);
  if (firstAdded && !isPlaying) {
    startSong(firstAdded, true);
  }
});

/* Custom Track / URL Form */
dom.addSongForm.addEventListener("submit", (e) => {
  e.preventDefault();
  dom.formError.textContent = "";

  const title = dom.songTitle.value.trim();
  const artist = dom.songArtist.value.trim();
  const album = dom.songAlbum.value.trim();
  const genre = dom.songGenre.value.trim();
  const urlVal = dom.songUrl.value.trim();
  const mins = parseInt(dom.songMins.value, 10);
  const secs = parseInt(dom.songSecs.value, 10);

  if (!title || !artist) {
    dom.formError.textContent = "Song title and artist are required.";
    return;
  }
  if (Number.isNaN(mins) || mins < 0 || Number.isNaN(secs) || secs < 0 || secs > 59 || mins * 60 + secs <= 0) {
    dom.formError.textContent = "Please enter a valid duration.";
    return;
  }

  const sourceType = urlVal ? "stream" : "none";
  playlist.addSong(title, artist, album, genre, mins * 60 + secs, urlVal || null, sourceType, null);

  dom.songTitle.value = "";
  dom.songArtist.value = "";
  dom.songAlbum.value = "";
  dom.songGenre.value = "";
  dom.songUrl.value = "";
  dom.songMins.value = "3";
  dom.songSecs.value = "31";

  render();
  if (urlVal) {
    showToast(`Added "${title}" by ${artist}`);
  } else {
    showToast(`Added "${title}" (no audio URL attached)`);
  }
});

/* Playlist Table Actions */
dom.playlistBody.addEventListener("click", (e) => {
  const playEl = e.target.closest("[data-play-id]");
  const delEl = e.target.closest("[data-delete-id]");
  const upEl = e.target.closest("[data-move-up]");
  const downEl = e.target.closest("[data-move-down]");

  if (playEl) {
    const s = playlist.selectSongById(Number(playEl.dataset.playId));
    if (s) startSong(s, true);
  } else if (delEl) {
    const idNum = Number(delEl.dataset.deleteId);
    const wasCurrent = playlist.current && playlist.current.id === idNum;
    const removed = playlist.deleteSongById(idNum);
    if (removed) {
      if (wasCurrent) {
        audio.pause();
        audio.removeAttribute("src");
        elapsedSec = 0;
        syncPlayUI(false);
      }
      render();
      showToast(`Deleted "${removed.title}"`);
    }
  } else if (upEl) {
    if (playlist.moveUp(Number(upEl.dataset.moveUp))) {
      render();
      showToast("Moved song up");
    }
  } else if (downEl) {
    if (playlist.moveDown(Number(downEl.dataset.moveDown))) {
      render();
      showToast("Moved song down");
    }
  }
});

dom.playlistBody.addEventListener("dragstart", (e) => {
  const row = e.target.closest("tr[data-song-id]");
  if (!row) return;
  draggedSongId = Number(row.dataset.songId);
  e.dataTransfer.effectAllowed = "move";
});

dom.playlistBody.addEventListener("dragover", (e) => {
  const row = e.target.closest("tr[data-song-id]");
  if (!row) return;
  e.preventDefault();
  row.classList.add("drag-over");
});

dom.playlistBody.addEventListener("dragleave", (e) => {
  const row = e.target.closest("tr[data-song-id]");
  if (row) row.classList.remove("drag-over");
});

dom.playlistBody.addEventListener("drop", (e) => {
  e.preventDefault();
  const row = e.target.closest("tr[data-song-id]");
  if (!row || draggedSongId === null) return;
  row.classList.remove("drag-over");
  const targetIndex = Number(row.dataset.songIndex);
  if (playlist.moveToIndex(draggedSongId, targetIndex)) {
    render();
    showToast("Playlist order updated");
  }
  draggedSongId = null;
});

dom.nodeChainContainer.addEventListener("click", (e) => {
  const node = e.target.closest("[data-play-id]");
  if (node) {
    const s = playlist.selectSongById(Number(node.dataset.playId));
    if (s) startSong(s, true);
  }
});

dom.historyList.addEventListener("click", (e) => {
  const item = e.target.closest("[data-play-id]");
  if (item) {
    const s = playlist.selectSongById(Number(item.dataset.playId));
    if (s) {
      startSong(s, true);
    } else {
      showToast("Track is no longer in the playlist");
    }
  }
});

dom.btnPlayPause.addEventListener("click", togglePlayPause);

dom.btnNext.addEventListener("click", () => {
  const nxt = playlist.playNext();
  if (nxt) {
    startSong(nxt, true);
  } else {
    showToast("Reached the end of the playlist");
  }
});

dom.btnPrev.addEventListener("click", () => {
  const prv = playlist.playPrev();
  if (prv) {
    startSong(prv, true);
  } else {
    showToast("Already at the start of the playlist");
  }
});

dom.btnShuffle.addEventListener("click", () => {
  if (playlist.reshuffle()) {
    render();
    showToast("Playlist reshuffled and pointers relinked");
  } else {
    showToast("Add at least 2 songs to reshuffle");
  }
});

dom.btnLoop.addEventListener("click", () => {
  const on = playlist.toggleLoop();
  render();
  showToast(`Playlist loop: ${on ? "ON" : "OFF"}`);
});

dom.btnClearHistory.addEventListener("click", () => {
  historyList.clear();
  render();
  showToast("History cleared");
});

dom.seekBar.addEventListener("input", (e) => {
  const targetSec = Number(e.target.value);
  elapsedSec = targetSec;
  dom.elapsedTime.textContent = formatDuration(elapsedSec);
  if (playlist.current && playlist.current.audioUrl && Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = Math.min(targetSec, audio.duration);
  }
});

dom.volumeBar.addEventListener("input", (e) => {
  audio.volume = Number(e.target.value);
});

dom.searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  render();
});

dom.searchField.addEventListener("change", (e) => {
  searchField = e.target.value;
  render();
});

dom.tabPlaylist.addEventListener("click", () => {
  dom.tabPlaylist.classList.add("active");
  dom.tabNodes.classList.remove("active");
  dom.tableView.classList.remove("hidden");
  dom.nodesView.classList.add("hidden");
});

dom.tabNodes.addEventListener("click", () => {
  dom.tabNodes.classList.add("active");
  dom.tabPlaylist.classList.remove("active");
  dom.nodesView.classList.remove("hidden");
  dom.tableView.classList.add("hidden");
});

dom.btnResetSample.addEventListener("click", () => {
  searchQuery = "";
  dom.searchInput.value = "";
  seedSamples();
  render();
  showToast("Sample tracks restored");
});

seedSamples();
render();
searchRealSongs("Attention Charlie Puth");
