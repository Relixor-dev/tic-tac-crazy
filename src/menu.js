(function initTicTacCrazyMenu() {
  if (window.__ttcMenuInitialized) return;
  window.__ttcMenuInitialized = true;

  // =========================================
  // DOM REFERENCES
  // =========================================
  const rulesModal = document.getElementById('rules-modal');
  const btnRules = document.getElementById('btn-rules');
  const btnCloseRules = document.getElementById('btn-close-rules');
  const btnGotIt = document.getElementById('btn-got-it');

  const friendsModal = document.getElementById('friends-modal');
  const btnFriends = document.getElementById('btn-friends');
  const btnCloseFriends = document.getElementById('btn-close-friends');
  const addFriendForm = document.getElementById('add-friend-form');
  const friendUsernameInput = document.getElementById('friend-username-input');
  const friendsListEl = document.getElementById('friends-list');
  const onlineBadge = document.getElementById('online-badge');

  const chatPartnerName = document.getElementById('chat-partner-name');
  const chatPartnerStatus = document.getElementById('chat-partner-status');
  const chatMessagesEl = document.getElementById('chat-messages');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const btnSendChat = document.getElementById('btn-send-chat');

  const settingsModal = document.getElementById('settings-modal');
  const btnSettings = document.getElementById('btn-settings');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const btnSaveSettings = document.getElementById('btn-save-settings');

  const usernameGateModal = document.getElementById('username-gate-modal');
  const btnCloseGate = document.getElementById('btn-close-gate');
  const gateUsernameForm = document.getElementById('gate-username-form');
  const gateUsernameInput = document.getElementById('gate-username-input');
  const btnPvp = document.getElementById('btn-pvp');

  const topProfileBadge = document.getElementById('top-profile-badge');
  const topAvatarImg = document.getElementById('top-avatar-img');
  const topAvatarFallback = document.getElementById('top-avatar-fallback');
  const topUsernameLabel = document.getElementById('top-username-label');

  const avatarDropzone = document.getElementById('avatar-dropzone');
  const avatarFileInput = document.getElementById('avatar-file-input');
  const settingsAvatarImg = document.getElementById('settings-avatar-img');
  const settingsAvatarFallback = document.getElementById('settings-avatar-fallback');
  const avatarUploadRing = document.getElementById('avatar-upload-ring');
  const avatarReadyBadge = document.getElementById('avatar-ready-badge');
  const dropzoneTitle = document.getElementById('dropzone-title');
  const dropzoneSub = document.getElementById('dropzone-sub');
  const btnRemoveAvatar = document.getElementById('btn-remove-avatar');

  const playerUsernameInput = document.getElementById('player-username-input');
  const currentUsernameBadge = document.getElementById('current-username-badge');
  const btnApplyUsername = document.getElementById('btn-apply-username');
  const themeChips = document.querySelectorAll('.theme-chip');
  const perfModeToggle = document.getElementById('perf-mode-toggle');
  const particleSlider = document.getElementById('particle-slider');
  const particleCountLabel = document.getElementById('particle-count-label');

  const logoWrapper = document.getElementById('logo-wrapper');
  const bgDecor = document.getElementById('bg-decor');
  const toastEl = document.getElementById('toast');
  // =========================================
  // TOAST, THEME PROFILES & DIRECTORY
  // =========================================
  let toastTimeout;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  const THEME_PARTICLES = {
    emerald: { symbols: ['X', 'O'], mode: 'float' },
    neon: { symbols: ['✦', '⚡', '✧'], mode: 'pulse' },
    toxic: { symbols: ['☢', '●', '◉'], mode: 'rise' },
    forest: { symbols: ['❄', '❅', '❆'], mode: 'snow' }
  };

  function getRegisteredPlayers() {
    try {
      const list = JSON.parse(localStorage.getItem('ttc_registered_players') || '[]');
      return Array.isArray(list) ? list : [];
    } catch (err) {
      return [];
    }
  }

  function registerPlayerInDirectory(username) {
    if (!username) return;
    const list = getRegisteredPlayers();
    if (!list.some((u) => u.toLowerCase() === username.toLowerCase())) {
      list.push(username);
      try {
        localStorage.setItem('ttc_registered_players', JSON.stringify(list));
      } catch (err) {}
    }
  }

  // =========================================
  // SETTINGS & PROFILE STATE
  // =========================================
  const defaultSettings = {
    username: '',
    avatar: '',
    theme: 'emerald',
    lowPerf: false,
    particleCount: 60
  };

  let savedSettings = {};
  try {
    savedSettings = JSON.parse(localStorage.getItem('ttc_settings') || '{}');
  } catch (err) {
    savedSettings = {};
  }

  let settings = Object.assign({}, defaultSettings, savedSettings);
  let particles = [];

  if (settings.username) registerPlayerInDirectory(settings.username);

  function saveSettingsToStorage() {
    try {
      localStorage.setItem('ttc_settings', JSON.stringify(settings));
    } catch (err) {
      showToast('Storage full—try a smaller profile image.');
    }
  }

  function syncProfileUI() {
    const cleanName = (settings.username || '').trim();
    const initial = cleanName ? cleanName.charAt(0).toUpperCase() : '?';

    if (currentUsernameBadge) currentUsernameBadge.textContent = cleanName ? '@' + cleanName : 'Not set';
    if (topUsernameLabel) topUsernameLabel.textContent = cleanName ? '@' + cleanName : 'Guest';
    if (playerUsernameInput && document.activeElement !== playerUsernameInput) {
      playerUsernameInput.value = cleanName;
    }

    const hasAvatar = Boolean(settings.avatar);
    if (topAvatarImg && topAvatarFallback) {
      if (hasAvatar) {
        topAvatarImg.src = settings.avatar;
        topAvatarImg.classList.remove('hidden');
        topAvatarFallback.classList.add('hidden');
      } else {
        topAvatarImg.classList.add('hidden');
        topAvatarFallback.textContent = initial;
        topAvatarFallback.classList.remove('hidden');
      }
    }

    if (settingsAvatarImg && settingsAvatarFallback) {
      if (hasAvatar) {
        settingsAvatarImg.src = settings.avatar;
        settingsAvatarImg.classList.remove('hidden');
        settingsAvatarFallback.classList.add('hidden');
      } else {
        settingsAvatarImg.classList.add('hidden');
        settingsAvatarFallback.textContent = initial;
        settingsAvatarFallback.classList.remove('hidden');
      }
    }

    if (btnRemoveAvatar) btnRemoveAvatar.classList.toggle('hidden', !hasAvatar);
  }

  function updateUsername(rawInput, silent) {
    const cleaned = String(rawInput || '').trim().replace(/\s+/g, '_');
    if (!cleaned) {
      if (!silent) showToast('Please enter a username.');
      return false;
    }
    if (!/^[a-zA-Z0-9_]{3,18}$/.test(cleaned)) {
      if (!silent) showToast('Use 3–18 letters, numbers, or underscores.');
      return false;
    }

    const changed = settings.username !== cleaned;
    settings.username = cleaned;
    registerPlayerInDirectory(cleaned);
    saveSettingsToStorage();
    syncProfileUI();

    if (changed) {
      window.dispatchEvent(new CustomEvent('usernameChanged', { detail: { username: cleaned } }));
    }
    if (!silent) showToast('Username set to @' + cleaned);
    return true;
  }

  if (btnApplyUsername && playerUsernameInput) {
    btnApplyUsername.addEventListener('click', () => updateUsername(playerUsernameInput.value, false));
    playerUsernameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        updateUsername(playerUsernameInput.value, false);
      }
    });
  }
  // =========================================
  // AVATAR UPLOAD / DRAG-AND-DROP WITH ANIMATION
  // =========================================
  function compressAvatarImage(file, callback) {
    const reader = new FileReader();
    reader.onload = function (event) {
      const img = new Image();
      img.onload = function () {
        const maxSide = 256;
        const canvas = document.createElement('canvas');
        canvas.width = maxSide;
        canvas.height = maxSide;
        const ctx = canvas.getContext('2d');

        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, maxSide, maxSide);
        callback(canvas.toDataURL('image/webp', 0.85));
      };
      img.onerror = function () {
        showToast('Could not read that image file.');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  function handleAvatarFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please choose an image file (PNG, JPG, GIF, WebP).');
      return;
    }

    if (avatarReadyBadge) avatarReadyBadge.classList.add('hidden');
    if (avatarUploadRing) avatarUploadRing.classList.remove('hidden');
    if (dropzoneTitle) dropzoneTitle.textContent = 'Uploading avatar...';
    if (dropzoneSub) dropzoneSub.textContent = file.name;

    compressAvatarImage(file, (dataUrl) => {
      setTimeout(() => {
        settings.avatar = dataUrl;
        saveSettingsToStorage();
        syncProfileUI();

        if (avatarUploadRing) avatarUploadRing.classList.add('hidden');
        if (avatarReadyBadge) {
          avatarReadyBadge.classList.remove('hidden');
          setTimeout(() => avatarReadyBadge.classList.add('hidden'), 1400);
        }
        if (dropzoneTitle) dropzoneTitle.textContent = 'Avatar Ready!';
        if (dropzoneSub) dropzoneSub.textContent = 'Drag & drop or click to change';

        showToast('Profile picture updated!');
        window.dispatchEvent(new CustomEvent('avatarChanged', { detail: { avatar: dataUrl } }));
      }, 650);
    });
  }

  if (avatarDropzone && avatarFileInput) {
    avatarDropzone.addEventListener('click', () => avatarFileInput.click());
    avatarDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        avatarFileInput.click();
      }
    });

    avatarFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.item(0)) {
        handleAvatarFile(e.target.files.item(0));
        avatarFileInput.value = '';
      }
    });

    ['dragenter', 'dragover'].forEach((evtName) => {
      avatarDropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        avatarDropzone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach((evtName) => {
      avatarDropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        avatarDropzone.classList.remove('drag-over');
      });
    });

    avatarDropzone.addEventListener('drop', (e) => {
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.item(0)) handleAvatarFile(files.item(0));
    });
  }

  if (btnRemoveAvatar) {
    btnRemoveAvatar.addEventListener('click', () => {
      settings.avatar = '';
      saveSettingsToStorage();
      syncProfileUI();
      if (dropzoneTitle) dropzoneTitle.textContent = 'Drag & drop image or click to browse';
      if (dropzoneSub) dropzoneSub.textContent = 'PNG, JPG, GIF, or WebP';
      showToast('Profile picture removed.');
      window.dispatchEvent(new CustomEvent('avatarChanged', { detail: { avatar: '' } }));
    });
  }

  window.ttcPlayerAPI = {
    getUsername: () => settings.username || '',
    setUsername: (name) => updateUsername(name, true),
    getAvatar: () => settings.avatar || '',
    getProfile: () => ({ username: settings.username || '', avatar: settings.avatar || '' })
  };

  // =========================================
  // THEME-AWARE BACKGROUND PARTICLES (0-500)
  // =========================================
  function getThemeProfile() {
    return THEME_PARTICLES[settings.theme] || THEME_PARTICLES.emerald;
  }

  function createParticleElement(index) {
    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 720;
    const profile = getThemeProfile();

    const el = document.createElement('span');
    el.className = 'bg-symbol';
    el.textContent = profile.symbols[index % profile.symbols.length];

    const size = 20 + Math.random() * 24;
    el.style.fontSize = size + 'px';
    bgDecor.appendChild(el);

    return {
      el: el,
      index: index,
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 1.1,
      vy: (Math.random() - 0.5) * 1.1,
      baseVx: (Math.random() - 0.5) * 0.65,
      baseVy: (Math.random() - 0.5) * 0.65,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * 360,
      vAngle: (Math.random() - 0.5) * 0.8,
      radius: size * 0.5,
      pushTimer: 0
    };
  }

  function refreshParticleSymbols() {
    const profile = getThemeProfile();
    particles.forEach((p, idx) => {
      p.el.textContent = profile.symbols[idx % profile.symbols.length];
    });
  }

  function syncParticleCount(desiredCount) {
    if (!bgDecor) return;
    const target = Math.max(0, Math.min(500, Number(desiredCount) || 0));

    while (particles.length < target) {
      particles.push(createParticleElement(particles.length));
    }
    while (particles.length > target) {
      const removed = particles.pop();
      if (removed && removed.el && removed.el.parentNode) {
        removed.el.parentNode.removeChild(removed.el);
      }
    }
  }

  function applySettings() {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.body.classList.toggle('low-perf', settings.lowPerf);

    syncProfileUI();
    if (perfModeToggle) perfModeToggle.checked = settings.lowPerf;
    if (particleSlider) particleSlider.value = settings.particleCount;
    if (particleCountLabel) particleCountLabel.textContent = settings.particleCount;

    themeChips.forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.themeChoice === settings.theme);
    });

    syncParticleCount(settings.particleCount);
    refreshParticleSymbols();
    saveSettingsToStorage();
  }

  themeChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      settings.theme = chip.dataset.themeChoice;
      applySettings();
    });
  });

  if (perfModeToggle) {
    perfModeToggle.addEventListener('change', () => {
      settings.lowPerf = perfModeToggle.checked;
      applySettings();
    });
  }

  if (particleSlider) {
    particleSlider.addEventListener('input', () => {
      settings.particleCount = Number(particleSlider.value);
      if (particleCountLabel) particleCountLabel.textContent = settings.particleCount;
      syncParticleCount(settings.particleCount);
      saveSettingsToStorage();
    });
  }
  // =========================================
  // ONLINE-READY FRIENDS & CHAT SYSTEM
  // =========================================
  const SEED_NAMES = ['gridmaster99', 'limeninja', 'pixelslayer', 'chillo_bot'];
  let friends = [];
  let chatHistory = {};

  try {
    const storedFriends = JSON.parse(localStorage.getItem('ttc_friends') || '[]');
    if (Array.isArray(storedFriends)) {
      friends = storedFriends.filter((f) => f && f.name && !SEED_NAMES.includes(f.name.toLowerCase()));
    }
    chatHistory = JSON.parse(localStorage.getItem('ttc_chats') || '{}');
  } catch (err) {
    friends = [];
    chatHistory = {};
  }

  let activeChatFriendId = null;

  function saveFriends() {
    try {
      localStorage.setItem('ttc_friends', JSON.stringify(friends));
      localStorage.setItem('ttc_chats', JSON.stringify(chatHistory));
    } catch (err) {}
  }

  function updateOnlineBadge() {
    if (!onlineBadge) return;
    const onlineCount = friends.filter((f) => f.status === 'online' || f.status === 'ingame').length;
    onlineBadge.textContent = onlineCount;
    onlineBadge.style.display = onlineCount > 0 ? 'inline-block' : 'none';
  }

  function resetChatPanel() {
    activeChatFriendId = null;
    if (chatPartnerName) chatPartnerName.textContent = 'Select a friend to chat';
    if (chatPartnerStatus) chatPartnerStatus.textContent = '';
    if (chatInput) {
      chatInput.value = '';
      chatInput.disabled = true;
    }
    if (btnSendChat) btnSendChat.disabled = true;
    if (chatMessagesEl) {
      chatMessagesEl.innerHTML = '<p class="chat-empty">Add a friend and click <strong>Chat</strong> to start messaging.</p>';
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderFriendsList() {
    updateOnlineBadge();
    if (!friendsListEl) return;
    friendsListEl.innerHTML = '';

    if (friends.length === 0) {
      friendsListEl.innerHTML =
        '<div class="chat-empty" style="padding: 1.5rem 0.75rem;">' +
          'No friends added yet.<br/>Enter an existing player\'s username above to add them!' +
        '</div>';
      return;
    }

    friends.forEach((friend) => {
      const card = document.createElement('div');
      card.className = 'friend-card' + (friend.id === activeChatFriendId ? ' active-chat' : '');
      const status = friend.status || 'offline';
      const activity = friend.activity || (status === 'online' ? 'Online' : status === 'ingame' ? 'In Match' : 'Offline');
      const canJoin = status === 'online' || status === 'ingame';

      card.innerHTML =
        '<div class="friend-meta">' +
          '<span class="status-dot ' + status + '"></span>' +
          '<div>' +
            '<div class="friend-name">' + escapeHtml(friend.name) + '</div>' +
            '<div class="friend-sub">' + escapeHtml(activity) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="friend-actions">' +
          '<button type="button" class="mini-btn btn-chat" data-id="' + friend.id + '">Chat</button>' +
          '<button type="button" class="mini-btn btn-join" data-id="' + friend.id + '" ' + (canJoin ? '' : 'disabled') + '>Join</button>' +
          '<button type="button" class="mini-btn btn-remove" data-id="' + friend.id + '" title="Remove friend">×</button>' +
        '</div>';

      friendsListEl.appendChild(card);
    });

    friendsListEl.querySelectorAll('.btn-chat').forEach((btn) => {
      btn.addEventListener('click', () => openChatWith(btn.dataset.id));
    });

    friendsListEl.querySelectorAll('.btn-join').forEach((btn) => {
      btn.addEventListener('click', () => {
        const friend = friends.find((f) => f.id === btn.dataset.id);
        if (!friend) return;
        showToast('Sending join request to ' + friend.name + '...');
        window.dispatchEvent(new CustomEvent('friendJoinRequested', { detail: friend }));
      });
    });

    friendsListEl.querySelectorAll('.btn-remove').forEach((btn) => {
      btn.addEventListener('click', () => removeFriend(btn.dataset.id));
    });
  }

  function removeFriend(friendId) {
    const friend = friends.find((f) => f.id === friendId);
    if (!friend) return;
    friends = friends.filter((f) => f.id !== friendId);
    delete chatHistory[friendId];
    saveFriends();
    if (activeChatFriendId === friendId) resetChatPanel();
    renderFriendsList();
    showToast('Removed ' + friend.name);
    window.dispatchEvent(new CustomEvent('friendRemoved', { detail: friend }));
  }

  function openChatWith(friendId) {
    const friend = friends.find((f) => f.id === friendId);
    if (!friend) return;
    activeChatFriendId = friendId;
    chatPartnerName.textContent = friend.name;
    chatPartnerStatus.textContent = friend.activity || (friend.status === 'online' ? 'Online' : 'Offline');
    chatInput.disabled = false;
    btnSendChat.disabled = false;
    chatInput.focus();
    renderFriendsList();
    renderChatMessages();
  }

  function renderChatMessages() {
    if (!activeChatFriendId || !chatMessagesEl) return;
    const msgs = chatHistory[activeChatFriendId] || [];
    chatMessagesEl.innerHTML = '';

    if (msgs.length === 0) {
      chatMessagesEl.innerHTML = '<p class="chat-empty">No messages yet with <strong>' + escapeHtml(chatPartnerName.textContent) + '</strong>.</p>';
      return;
    }

    msgs.forEach((m) => {
      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble ' + (m.sender === 'me' ? 'msg-me' : 'msg-them');
      bubble.textContent = m.text;
      chatMessagesEl.appendChild(bubble);
    });

    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  async function verifyPlayerExists(username) {
    if (typeof window.ttcLookupPlayer === 'function') {
      return await window.ttcLookupPlayer(username);
    }
    if (!/^[a-zA-Z0-9_]{3,18}$/.test(username)) return null;

    const directory = getRegisteredPlayers();
    const match = directory.find((u) => u.toLowerCase() === username.toLowerCase());
    return match ? { id: 'usr_' + match.toLowerCase(), name: match, status: 'online', activity: 'Online' } : null;
  }

  if (addFriendForm) {
    addFriendForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawName = friendUsernameInput.value.trim();
      if (!rawName) return;

      if (settings.username && rawName.toLowerCase() === settings.username.toLowerCase()) {
        showToast('You cannot add yourself!');
        return;
      }
      if (friends.some((f) => f.name.toLowerCase() === rawName.toLowerCase())) {
        showToast('@' + rawName + ' is already in your friends list!');
        return;
      }

      const foundPlayer = await verifyPlayerExists(rawName);
      if (!foundPlayer) {
        showToast('Cannot add friend: player "' + rawName + '" does not exist.');
        return;
      }

      const newFriend = {
        id: foundPlayer.id || 'usr_' + Date.now(),
        name: foundPlayer.name || rawName,
        status: foundPlayer.status || 'online',
        activity: foundPlayer.activity || 'Online'
      };

      friends.unshift(newFriend);
      friendUsernameInput.value = '';
      saveFriends();
      renderFriendsList();
      openChatWith(newFriend.id);
      showToast('Added @' + newFriend.name + '!');
      window.dispatchEvent(new CustomEvent('friendAdded', { detail: newFriend }));
    });
  }

  if (chatForm) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeChatFriendId) return;
      const text = chatInput.value.trim();
      if (!text) return;

      const friend = friends.find((f) => f.id === activeChatFriendId);
      if (!friend) return;

      if (!chatHistory[activeChatFriendId]) chatHistory[activeChatFriendId] = [];
      const messagePayload = {
        sender: 'me',
        senderName: settings.username || 'Player',
        text: text,
        timestamp: Date.now()
      };

      chatHistory[activeChatFriendId].push(messagePayload);
      chatInput.value = '';
      saveFriends();
      renderChatMessages();

      window.dispatchEvent(new CustomEvent('friendChatSent', {
        detail: { friend: friend, message: messagePayload }
      }));
    });
  }

  window.ttcFriendsAPI = {
    getFriends: () => friends.slice(),
    setFriends: (serverFriendsList) => {
      if (!Array.isArray(serverFriendsList)) return;
      friends = serverFriendsList;
      saveFriends();
      renderFriendsList();
    },
    registerPlayer: (username) => registerPlayerInDirectory(username),
    updateFriendStatus: (friendIdOrName, status, activity) => {
      const friend = friends.find(
        (f) => f.id === friendIdOrName || f.name.toLowerCase() === String(friendIdOrName).toLowerCase()
      );
      if (!friend) return;
      friend.status = status;
      if (activity !== undefined) friend.activity = activity;
      saveFriends();
      renderFriendsList();
      if (activeChatFriendId === friend.id && chatPartnerStatus) {
        chatPartnerStatus.textContent = friend.activity || status;
      }
    },
    receiveMessage: (friendIdOrName, text) => {
      const friend = friends.find(
        (f) => f.id === friendIdOrName || f.name.toLowerCase() === String(friendIdOrName).toLowerCase()
      );
      if (!friend || !text) return;
      if (!chatHistory[friend.id]) chatHistory[friend.id] = [];
      chatHistory[friend.id].push({ sender: 'them', text: text, timestamp: Date.now() });
      saveFriends();
      if (activeChatFriendId === friend.id) {
        renderChatMessages();
      } else {
        showToast('New message from ' + friend.name);
      }
    }
  };
  // =========================================
  // INTERACTIVE PHYSICS & THEME ANIMATION LOOP
  // =========================================
  const bgGlow = document.createElement('div');
  bgGlow.className = 'bg-glow';
  document.body.appendChild(bgGlow);

  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0, lastX: 0, lastY: 0 };

  function updatePointer(clientX, clientY) {
    mouse.vx = clientX - mouse.lastX;
    mouse.vy = clientY - mouse.lastY;
    mouse.lastX = clientX;
    mouse.lastY = clientY;
    mouse.x = clientX;
    mouse.y = clientY;

    if (!settings.lowPerf) {
      bgGlow.style.left = clientX + 'px';
      bgGlow.style.top = clientY + 'px';
    }
  }

  document.addEventListener('mousemove', (e) => updatePointer(e.clientX, e.clientY));
  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 0) {
      const touch = e.touches.item(0);
      if (touch) updatePointer(touch.clientX, touch.clientY);
    }
  }, { passive: true });

  document.addEventListener('click', (e) => {
    if (e.target.closest('.menu-card') || e.target.closest('.modal') || e.target.closest('.profile-pill')) return;
    particles.forEach((p) => {
      const dx = p.x - e.clientX;
      const dy = p.y - e.clientY;
      const dist = Math.hypot(dx, dy);
      if (dist < 240 && dist > 0) {
        const force = (240 - dist) / 240;
        p.vx += (dx / dist) * force * 14;
        p.vy += (dy / dist) * force * 14;
        p.vAngle += (Math.random() - 0.5) * 12;
        p.pushTimer = 28;
      }
    });
  });

  let tick = 0;
  function animateBackground() {
    tick += 0.04;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pushRadius = 160;
    const mode = getThemeProfile().mode;
    const enableCollisions = !settings.lowPerf && particles.length <= 140;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const dx = p.x - mouse.x;
      const dy = p.y - mouse.y;
      const dist = Math.hypot(dx, dy);

      if (dist < pushRadius && dist > 0) {
        const force = (pushRadius - dist) / pushRadius;
        const nx = dx / dist;
        const ny = dy / dist;
        p.vx += nx * force * 2.8 + mouse.vx * 0.12 * force;
        p.vy += ny * force * 2.8 + mouse.vy * 0.12 * force;
        p.vAngle += (Math.random() - 0.5) * force * 3.5;
        p.pushTimer = 24;
      }

      if (enableCollisions) {
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const cdx = p2.x - p.x;
          const cdy = p2.y - p.y;
          const cdist = Math.hypot(cdx, cdy);
          const minDist = p.radius + p2.radius;

          if (cdist < minDist && cdist > 0) {
            const overlap = (minDist - cdist) * 0.5;
            const nx = cdx / cdist;
            const ny = cdy / cdist;
            p.x -= nx * overlap;
            p.y -= ny * overlap;
            p2.x += nx * overlap;
            p2.y += ny * overlap;

            const dvx = p2.vx - p.vx;
            const dvy = p2.vy - p.vy;
            const dot = dvx * nx + dvy * ny;
            if (dot < 0) {
              const impulse = dot * 0.85;
              p.vx += nx * impulse;
              p.vy += ny * impulse;
              p2.vx -= nx * impulse;
              p2.vy -= ny * impulse;
            }
          }
        }
      }

      let scale = 1;
      if (mode === 'snow') {
        p.vx = p.vx * 0.94 + Math.sin(tick + p.phase) * 0.08;
        p.vy = p.vy * 0.94 + 0.085;
        p.vAngle = p.vAngle * 0.95 + 0.03;
      } else if (mode === 'rise') {
        p.vx = p.vx * 0.94 + Math.cos(tick + p.phase) * 0.06;
        p.vy = p.vy * 0.94 - 0.08;
        scale = 1 + Math.sin(tick * 1.5 + p.phase) * 0.15;
      } else if (mode === 'pulse') {
        p.vx = p.vx * 0.95 + p.baseVx * 0.06;
        p.vy = p.vy * 0.95 + p.baseVy * 0.06;
        scale = 1 + Math.sin(tick * 2.4 + p.phase) * 0.25;
      } else {
        p.vx = p.vx * 0.95 + p.baseVx * 0.05;
        p.vy = p.vy * 0.95 + p.baseVy * 0.05;
      }

      p.vAngle *= 0.96;
      p.x += p.vx;
      p.y += p.vy;
      p.angle += p.vAngle;

      if (mode === 'snow' && p.y > height + p.radius) {
        p.y = -p.radius;
        p.x = Math.random() * width;
      } else if (mode === 'rise' && p.y < -p.radius) {
        p.y = height + p.radius;
        p.x = Math.random() * width;
      } else {
        if (p.y < p.radius) { p.y = p.radius; p.vy *= -0.85; p.baseVy *= -1; }
        if (p.y > height - p.radius) { p.y = height - p.radius; p.vy *= -0.85; p.baseVy *= -1; }
      }

      if (p.x < p.radius) { p.x = p.radius; p.vx *= -0.85; p.baseVx *= -1; }
      if (p.x > width - p.radius) { p.x = width - p.radius; p.vx *= -0.85; p.baseVx *= -1; }

      if (p.pushTimer > 0) {
        p.pushTimer--;
        p.el.classList.add('pushed');
      } else {
        p.el.classList.remove('pushed');
      }

      p.el.style.transform =
        'translate3d(' + (p.x - p.radius) + 'px, ' + (p.y - p.radius) + 'px, 0) rotate(' + p.angle + 'deg) scale(' + scale.toFixed(2) + ')';
    }

    mouse.vx *= 0.8;
    mouse.vy *= 0.8;
    requestAnimationFrame(animateBackground);
  }

  // =========================================
  // MULTIPLAYER GATE, LOGO & MODAL LISTENERS
  // =========================================
  let pendingMultiplayerAction = null;

  function requireUsernameForMultiplayer(onSuccess) {
    if ((settings.username || '').trim().length >= 3) {
      onSuccess();
      return true;
    }
    pendingMultiplayerAction = onSuccess;
    if (usernameGateModal) {
      usernameGateModal.classList.remove('hidden');
      if (gateUsernameInput) {
        gateUsernameInput.value = '';
        gateUsernameInput.focus();
      }
    }
    return false;
  }

  if (gateUsernameForm && gateUsernameInput) {
    gateUsernameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!updateUsername(gateUsernameInput.value, false)) return;
      if (usernameGateModal) usernameGateModal.classList.add('hidden');
      if (typeof pendingMultiplayerAction === 'function') {
        const action = pendingMultiplayerAction;
        pendingMultiplayerAction = null;
        action();
      }
    });
  }

  if (btnCloseGate && usernameGateModal) {
    btnCloseGate.addEventListener('click', () => {
      pendingMultiplayerAction = null;
      usernameGateModal.classList.add('hidden');
    });
  }

  if (btnPvp) {
    btnPvp.addEventListener('click', () => {
      if (!requireUsernameForMultiplayer(() => {
        document.dispatchEvent(new CustomEvent('ttc:start-game', { detail: { mode: 'players' } }));
      })) {
        return;
      }
    }, true);
  }

  if (logoWrapper) {
    logoWrapper.addEventListener('click', () => {
      logoWrapper.classList.remove('pop-spin');
      void logoWrapper.offsetWidth;
      logoWrapper.classList.add('pop-spin');

      const rect = logoWrapper.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      particles.forEach((p) => {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        p.vx += (dx / dist) * 10;
        p.vy += (dy / dist) * 10;
        p.pushTimer = 25;
      });
    });
  }

  if (topProfileBadge && settingsModal) {
    topProfileBadge.addEventListener('click', () => {
      syncProfileUI();
      settingsModal.classList.remove('hidden');
      if (playerUsernameInput) playerUsernameInput.focus();
    });
  }

  if (btnFriends && friendsModal) {
    btnFriends.addEventListener('click', () => {
      requireUsernameForMultiplayer(() => {
        renderFriendsList();
        friendsModal.classList.remove('hidden');
      });
    });
  }
  if (btnCloseFriends && friendsModal) {
    btnCloseFriends.addEventListener('click', () => friendsModal.classList.add('hidden'));
  }

  if (btnSettings && settingsModal) {
    btnSettings.addEventListener('click', () => {
      syncProfileUI();
      settingsModal.classList.remove('hidden');
    });
  }
  if (btnCloseSettings && settingsModal) {
    btnCloseSettings.addEventListener('click', () => settingsModal.classList.add('hidden'));
  }
  if (btnSaveSettings && settingsModal) {
    btnSaveSettings.addEventListener('click', () => {
      if (playerUsernameInput && playerUsernameInput.value.trim()) {
        if (!updateUsername(playerUsernameInput.value, true)) return;
      }
      settingsModal.classList.add('hidden');
      showToast('Settings saved!');
    });
  }

  if (btnRules && rulesModal) {
    btnRules.addEventListener('click', () => rulesModal.classList.remove('hidden'));
  }
  if (btnCloseRules && rulesModal) {
    btnCloseRules.addEventListener('click', () => rulesModal.classList.add('hidden'));
  }
  if (btnGotIt && rulesModal) {
    btnGotIt.addEventListener('click', () => rulesModal.classList.add('hidden'));
  }

  [friendsModal, settingsModal, rulesModal, usernameGateModal].forEach((modal) => {
    if (!modal) return;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (friendsModal) friendsModal.classList.add('hidden');
      if (settingsModal) settingsModal.classList.add('hidden');
      if (rulesModal) rulesModal.classList.add('hidden');
      if (usernameGateModal) usernameGateModal.classList.add('hidden');
    }
  });

  // Start everything up
  applySettings();
  resetChatPanel();
  renderFriendsList();
  animateBackground();
})();
