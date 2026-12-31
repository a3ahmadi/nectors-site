const $ = selector => document.querySelector(selector);

function tweetLink(value) {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
    if (!/^(?:(?:www|mobile|m)\.)?(?:x|twitter)\.com$/i.test(url.hostname)
        || url.username || url.password || url.port
        || !/^\/(?:[a-z0-9_]{1,15}|i\/web)\/status\/\d{1,20}(?:\/(?:video|photo)\/\d+)?\/?$/i.test(url.pathname)) {
      return null;
    }
    url.protocol = 'https:';
    return url.href;
  } catch {
    return null;
  }
}

function showAvatar(container, profile) {
  if (!profile.photo) {
    container.textContent = Array.from(profile.name)[0].toUpperCase();
    return;
  }
  const image = new Image();
  image.alt = '';
  image.src = profile.photo;
  container.replaceChildren(image);
}

function renderFeed({ profile, feed, total }) {
  $('#handle').value = '@' + profile.handle;
  const rows = feed.map(({ author, url, id, boost }) => {
    const row = $('#tweet-row').content.cloneNode(true);
    showAvatar(row.querySelector('.avatar'), author);
    row.querySelector('small').hidden = !boost;
    row.querySelector('article').classList.toggle('pinned', !!boost);
    row.querySelector('h2').textContent = author.name;
    row.querySelector('p').textContent = '@' + author.handle;
    row.querySelector('a').href = tweetLink(url) || '#home';
    row.querySelector('button').onclick = () => {
      $('#yes').onclick = () => update($('#confirm'), () => demo.complete(id));
      $('#confirm').showModal();
    };
    return row;
  });
  $('#feed').replaceChildren(...rows);
  $('#empty').hidden = feed.length > 0;
  $('#empty h2').textContent = total ? "You’re all caught up" : 'No tweets yet';
  $('#empty p').textContent = total ? 'Check back for new tweets.' : 'Use Set Tweet to share your first tweet.';
}

const storageError = 'Could not save your changes. Allow browser storage and try again.';

function element(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}

function render(home) {
  const { profile, ranking, points } = home;
  renderFeed(home);
  $('#balance').textContent = points.toLocaleString('en-US');
  $('#count').textContent = profile.completed.length;
  $('#ranking').replaceChildren(...ranking.map(({ name, handle, points }, index) => {
    const item = element('li');
    const author = element('div');
    author.className = 'author';
    author.append(element('strong', name), element('p', '@' + handle));
    item.classList.toggle('current', handle === profile.handle);
    item.append(element('b', '#' + (index + 1)), author, element('strong', points + ' Nectors'));
    return item;
  }));
  $('#activity').replaceChildren(...profile.activity.map(({ label, amount, time, url }) => {
    const item = element('li');
    const summary = element('div');
    const link = url && tweetLink(url);
    const title = element(link ? 'a' : 'strong', label);
    if (link) {
      title.href = link;
      title.target = '_blank';
      title.rel = 'noopener noreferrer';
    }
    summary.append(title, element('p', new Date(time).toLocaleString('en-US')));
    item.append(summary);
    if (amount) item.append(element('strong', (amount > 0 ? '+' : '') + amount + ' Nectors'));
    return item;
  }));
}

const pages = ['#home', '#leaderboard', '#points'];
function navigate() {
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  toggleMenu(false);
  let home;
  try {
    home = demo.home();
  } catch {
    $('#join-error').textContent = storageError;
  }
  const route = home ? (pages.includes(location.hash) ? location.hash : '#home') : '';
  if (location.hash !== route) history.replaceState(null, '', location.pathname + route);
  $('#join').hidden = !!home;
  $('nav').hidden = !home;
  $('.brand').href = home ? '#home' : './';
  for (const page of pages) {
    $(page).hidden = page !== route;
    const link = document.querySelector('.pages a[href="' + page + '"]');
    if (page === route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = home ? $(route + ' h1').textContent + ' · Nectors' : 'Nectors';
  if (home) render(home);
}

async function update(dialog, action) {
  const button = dialog.querySelector('button[type=submit], #yes, #leave');
  if (button.disabled) return;
  button.disabled = true;
  if (dialog.id === 'auth') $('#mode').disabled = true;
  try {
    const error = await action();
    if (error === demo.insufficient) {
      $('#insufficient').showModal();
      return;
    }
    if (error) {
      dialog.querySelector('[role=alert]').textContent = error;
      return;
    }
    dialog.close();
    if (dialog.id === 'tweet' && location.hash !== '#home') location.hash = 'home';
    navigate();
  } catch {
    dialog.querySelector('[role=alert]').textContent = storageError;
  } finally {
    button.disabled = false;
    if (dialog.id === 'auth') $('#mode').disabled = false;
  }
}

function validate(input, message) {
  input.form.querySelector('[role=alert]').textContent = message;
  input.setAttribute('aria-invalid', 'true');
  input.focus();
}

document.querySelectorAll('form').forEach(form => {
  form.oninput = event => {
    form.querySelector('[role=alert]').textContent = '';
    event.target.removeAttribute('aria-invalid');
  };
});

$('#join-form').onsubmit = event => {
  event.preventDefault();
  const input = $('#username');
  const handle = input.value.trim().replace(/^@/, '');
  if (!handle) return validate(input, 'Enter your X username.');
  if (!/^[a-z0-9_]{1,15}$/i.test(handle)) {
    return validate(input, 'Use up to 15 letters, numbers or underscores.');
  }
  $('#identity').value = '@' + handle;
  showAuth(false);
};

function showAuth(signup) {
  $('#auth-heading').textContent = signup ? 'Sign up' : 'Sign in';
  $('#auth button[type=submit]').textContent = signup ? 'Sign up' : 'Continue';
  $('#mode').textContent = signup ? 'Sign in' : 'Sign up';
  $('.switch span').textContent = signup ? 'Already have an account?' : 'New to Nectors?';
  $('#password').autocomplete = signup ? 'new-password' : 'current-password';
  $('#password').value = '';
  $('#auth-error').textContent = '';
  $('#password').removeAttribute('aria-invalid');
  reveal(false);
  if (!$('#auth').open) $('#auth').showModal();
  $('#password').focus();
}

function reveal(visible) {
  $('#password').type = visible ? 'text' : 'password';
  $('#eye').setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
  $('#slash').toggleAttribute('hidden', !visible);
}

$('#eye').onclick = () => reveal($('#password').type === 'password');
$('#mode').onclick = () => showAuth($('#password').autocomplete === 'current-password');
$('#auth form').onsubmit = event => {
  event.preventDefault();
  const input = $('#password');
  if (!input.value.trim()) return validate(input, 'Enter your Nectors password.');
  const signup = input.autocomplete === 'new-password';
  update($('#auth'), () => demo.authenticate($('#identity').value.slice(1), input.value, signup));
};

function toggleMenu(open) {
  $('#menu').hidden = !open;
  $('#account-button').setAttribute('aria-expanded', String(open));
}

$('#account-button').onclick = () => toggleMenu($('#menu').hidden);
document.addEventListener('click', event => {
  if (!event.target.closest('#account-button')) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('#menu').hidden) {
    toggleMenu(false);
    $('#account-button').focus();
  }
});
$('#open-logout').onclick = () => $('#logout').showModal();
$('#leave').onclick = () => update($('#logout'), demo.logout);

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.oncancel = event => {
    if (dialog.querySelector('button:disabled')) event.preventDefault();
  };
  dialog.querySelectorAll('.dismiss').forEach(button => {
    button.onclick = () => {
      if (!dialog.querySelector('button:disabled')) dialog.close();
    };
  });
  dialog.onclose = () => {
    if (dialog.id === 'auth') $('#password').value = '';
    const alert = dialog.querySelector('[role=alert]');
    if (alert) alert.textContent = '';
    dialog.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
  };
});

const photoInput = $('#photo');
const upload = $('#upload');
const saveProfile = $('#profile button[type=submit]');
let pendingPhoto;

$('#open-profile').onclick = () => {
  const { profile } = demo.home();
  $('#name').value = profile.name;
  photoInput.value = '';
  pendingPhoto = null;
  showAvatar($('#profile .avatar'), profile);
  $('#profile').showModal();
};

upload.onclick = () => photoInput.click();
photoInput.onchange = async () => {
  const file = photoInput.files[0];
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return validate(upload, 'Choose a JPG, PNG or WebP image.');
  }
  upload.disabled = true;
  saveProfile.disabled = true;
  try {
    const bitmap = await createImageBitmap(file);
    // Keep a small, square thumbnail in browser storage, even for large phone photos.
    const canvas = document.createElement('canvas');
    const size = 192;
    canvas.width = canvas.height = size;
    const side = Math.min(bitmap.width, bitmap.height);
    const x = (bitmap.width - side) / 2;
    const y = (bitmap.height - side) / 2;
    canvas.getContext('2d').drawImage(bitmap, x, y, side, side, 0, 0, size, size);
    bitmap.close();
    pendingPhoto = canvas.toDataURL('image/webp', 0.85);
    showAvatar($('#profile .avatar'), { photo: pendingPhoto });
    upload.removeAttribute('aria-invalid');
  } catch {
    validate(upload, 'Could not open this image. Choose a different photo.');
  } finally {
    upload.disabled = false;
    saveProfile.disabled = false;
    photoInput.value = '';
  }
};

$('#profile form').onsubmit = event => {
  event.preventDefault();
  const name = $('#name').value.trim();
  if (!name) return validate($('#name'), 'Enter your name.');
  update($('#profile'), () => demo.updateProfile(name, pendingPhoto));
};

function setBoost(boost) {
  $('#cost').hidden = !boost;
  $('#boost').setAttribute('aria-pressed', String(boost));
  $('#tweet-heading').setAttribute('aria-pressed', String(!boost));
  $('#url').placeholder = boost ? 'Paste a tweet link to boost' : 'Share your tweet';
  $('#url-error').textContent = '';
  $('#url').focus();
}
$('#boost').onclick = () => setBoost(true);
$('#tweet-heading').onclick = () => setBoost(false);
$('#open-tweet').onclick = () => {
  setBoost(false);
  $('#url').value = '';
  $('#tweet').showModal();
};

$('#tweet form').onsubmit = event => {
  event.preventDefault();
  const value = $('#url').value.trim();
  if (!value) return validate($('#url'), 'Paste a tweet link before submitting.');
  const url = tweetLink(value);
  if (!url) return validate($('#url'), 'Enter a valid X or Twitter post link.');
  update($('#tweet'), () => demo.post(url, !$('#cost').hidden));
};

window.addEventListener('hashchange', navigate);
window.addEventListener('storage', event => {
  if (event.key !== demo.key || $('nav').hidden) return;
  const home = demo.home();
  if (home) render(home);
  else navigate();
});

navigate();
