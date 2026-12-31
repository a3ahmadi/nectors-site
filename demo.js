// Local preview data. Django will own authentication and point transactions.
const demo = (() => {
  const key = 'nectors-site:v1';
  const tabKey = key + ':session';
  const read = () => JSON.parse(localStorage.getItem(key)) || { profiles: {}, tweets: [] };
  const save = data => localStorage.setItem(key, JSON.stringify(data));
  const user = () => sessionStorage.getItem(tabKey);
  const cost = 500;
  const insufficient = Symbol('insufficient balance');

  async function verifier(password, salt) {
    const encoder = new TextEncoder();
    const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 600000
    }, material, 256);
    return btoa(String.fromCharCode(...new Uint8Array(bits)));
  }

  function record(profile, label, amount = 0, url = null) {
    profile.activity ??= [];
    profile.activity.unshift({ label, amount, url, time: Date.now() });
  }

  function balance(profile) {
    return profile.activity?.reduce((sum, entry) => sum + entry.amount, 0) ?? 0;
  }

  function statusId(url) {
    return new URL(url).pathname.match(/\/status\/(\d+)/i)?.[1];
  }

  function change(action) {
    return navigator.locks.request(key, () => {
      const data = read();
      const profile = data.profiles[user()];
      if (!profile?.hash) return 'Please sign in again.';
      const error = action(data, profile);
      if (error) return error;
      save(data);
    });
  }

  return {
    key, cost, insufficient,
    async authenticate(handle, password, signup) {
      const id = '@' + handle.toLowerCase();
      const existing = read().profiles[id];
      if (signup && existing?.hash) return 'This account already exists. Please sign in.';
      if (!signup && !existing?.hash) return 'Account not found. Select Sign up to create one.';
      const salt = existing?.salt || crypto.randomUUID();
      const hash = await verifier(password, salt);
      return navigator.locks.request(key, () => {
        const data = read();
        const profile = data.profiles[id] ??= { handle, name: handle, completed: [] };
        if (signup) {
          if (profile.hash) return 'This account already exists. Please sign in.';
          Object.assign(profile, { salt, hash });
          for (const tweet of data.tweets) {
            if (profile.completed.includes(tweet.id)) record(profile, 'Task completed', 10, tweet.url);
          }
          record(profile, 'Account created');
        } else {
          if (hash !== profile.hash) return 'Incorrect password. Please try again.';
          record(profile, 'Signed in');
        }
        save(data);
        sessionStorage.setItem(tabKey, id);
      });
    },
    async logout() {
      await change((data, profile) => { record(profile, 'Signed out'); });
      sessionStorage.removeItem(tabKey);
    },
    home() {
      const { profiles, tweets } = read();
      const profile = profiles[user()];
      if (!profile?.hash) return null;
      const hidden = new Set(profile.completed);
      const feed = tweets.filter(tweet => !hidden.has(tweet.id))
        .map(tweet => ({ ...tweet, author: profiles[tweet.owner] }))
        .sort((a, b) => Number(!!b.boost) - Number(!!a.boost));
      const ranking = Object.values(profiles).filter(account => account.hash)
        .map(account => ({ handle: account.handle, name: account.name, points: balance(account) }))
        .sort((a, b) => b.points - a.points || a.handle.localeCompare(b.handle));
      return { profile, feed, ranking, total: tweets.length, points: balance(profile) };
    },
    updateProfile(name, photo) {
      return change((data, profile) => {
        if (profile.name !== name) {
          profile.name = name;
          record(profile, 'Name changed to ' + name);
        }
        if (photo) {
          profile.photo = photo;
          record(profile, 'Profile photo updated');
        }
      });
    },
    post(url, boost) {
      return change((data, profile) => {
        if (boost && balance(profile) < cost) return insufficient;
        const status = statusId(url);
        const existing = data.tweets.find(tweet => statusId(tweet.url) === status);
        if (existing && (!boost || existing.boost || existing.owner !== user())) {
          return 'This tweet is already in the feed.';
        }
        if (existing) data.tweets.splice(data.tweets.indexOf(existing), 1);
        const id = existing?.id || crypto.randomUUID();
        data.tweets.unshift({ id, owner: user(), url, boost });
        record(profile, boost ? 'Tweet boosted' : 'Tweet shared', boost ? -cost : 0, url);
      });
    },
    complete(id) {
      return change((data, profile) => {
        const tweet = data.tweets.find(item => item.id === id);
        if (!tweet || profile.completed.includes(id)) return;
        profile.completed.push(id);
        record(profile, tweet.boost ? 'Boosted task completed' : 'Task completed', tweet.boost ? 30 : 10, tweet.url);
      });
    }
  };
})();
