// Browser-only demo. Replace this adapter with Django API calls for a shared feed.
const demo = (() => {
  const key = 'nectors-site:v1';
  const tabKey = key + ':username';
  const read = () => JSON.parse(localStorage.getItem(key)) || { profiles: {}, tweets: [] };
  const save = data => localStorage.setItem(key, JSON.stringify(data));
  const user = () => sessionStorage.getItem(tabKey);

  return {
    key,
    join(handle) {
      const data = read();
      const id = '@' + handle.toLowerCase();
      data.profiles[id] ??= { handle, name: handle, completed: [] };
      save(data);
      sessionStorage.setItem(tabKey, id);
    },
    home() {
      const { profiles, tweets } = read();
      const profile = profiles[user()];
      if (!profile) return null;
      const hidden = new Set(profile.completed);
      const feed = tweets.filter(tweet => !hidden.has(tweet.id))
        .map(tweet => ({ ...tweet, author: profiles[tweet.owner] }));
      return { profile, feed, total: tweets.length };
    },
    rename(name) {
      const data = read();
      data.profiles[user()].name = name;
      save(data);
    },
    post(url) {
      const data = read();
      data.tweets.unshift({ id: crypto.randomUUID(), owner: user(), url });
      save(data);
    },
    complete(id) {
      const data = read();
      const completed = data.profiles[user()].completed;
      if (!completed.includes(id)) completed.push(id);
      save(data);
    }
  };
})();
