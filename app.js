const $ = selector => document.querySelector(selector);

// Draw a family of curves around the same figure eight at any resolution.
function drawOrbit() {
  const orbit = $('.orbit');
  const tau = 2 * Math.PI;
  for (let i = 0; i < 38; i++) {
    const phase = i * tau / 38;
    const line = document.createElementNS(orbit.namespaceURI, 'path');
    let path = 'M';
    for (let j = 0; j < 220; j++) {
      const t = tau * j / 220;
      const x = 92 * Math.cos(t) + 22 * Math.cos(phase + t);
      const y = 38 * Math.sin(2 * t) + 19 * Math.sin(phase - t);
      path += x.toFixed(2) + ',' + y.toFixed(2) + ' ';
    }
    line.setAttribute('d', path + 'Z');
    line.setAttribute('transform', 'rotate(-14)');
    orbit.append(line);
  }
  $('#empty').prepend(orbit.cloneNode(true));
}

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

function renderFeed({ profile, feed, total }) {
  $('#handle').value = '@' + profile.handle;
  const rows = feed.map(({ author, url, id }) => {
    const row = $('#tweet-row').content.cloneNode(true);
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

function navigate() {
  document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
  let home;
  if (location.hash === '#home') {
    try {
      home = demo.home();
    } catch {
      $('#join-error').textContent = storageError;
    }
    if (!home) history.replaceState(null, '', location.pathname);
  }
  $('#join').hidden = !!home;
  $('#home').hidden = $('nav').hidden = !home;
  document.title = home ? 'Home · Nectors' : 'Nectors';
  if (home) renderFeed(home);
}

function update(dialog, action) {
  try {
    action();
    dialog.close();
    renderFeed(demo.home());
  } catch {
    dialog.querySelector('[role=alert]').textContent = storageError;
  }
}

function validate(input, message) {
  document.getElementById(input.getAttribute('aria-describedby')).textContent = message;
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
  try {
    demo.join(handle);
    location.hash = 'home';
  } catch {
    validate(input, storageError);
  }
};

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelectorAll('.dismiss').forEach(button => button.onclick = () => dialog.close());
  dialog.onclose = () => {
    dialog.querySelector('[role=alert]').textContent = '';
    dialog.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
  };
});

$('#open-settings').onclick = () => {
  $('#name').value = demo.home().profile.name;
  $('#settings').showModal();
};

$('#settings form').onsubmit = event => {
  event.preventDefault();
  const name = $('#name').value.trim();
  if (!name) return validate($('#name'), 'Enter your name.');
  update($('#settings'), () => demo.rename(name));
};

$('#open-tweet').onclick = () => {
  $('#url').value = '';
  $('#tweet').showModal();
};

$('#tweet form').onsubmit = event => {
  event.preventDefault();
  const value = $('#url').value.trim();
  if (!value) return validate($('#url'), 'Paste a tweet link before submitting.');
  const url = tweetLink(value);
  if (!url) return validate($('#url'), 'Enter a valid X or Twitter post link.');
  update($('#tweet'), () => demo.post(url));
};

window.addEventListener('hashchange', navigate);
window.addEventListener('storage', event => {
  if (event.key !== demo.key || $('#home').hidden) return;
  const home = demo.home();
  if (home) renderFeed(home);
  else navigate();
});
drawOrbit();
navigate();
