/* A slow lazy script request may still be in flight when the app retries
 * it with ocbust. Share that request so the same global controller cannot
 * be evaluated twice. A failed request still gets its requested retry.
 */
(function () {
  const STEM = "admin-services-openclash";
  let original;
  let wrapped;
  let mounted = false;
  let removePoll;
  const guarded = [];
  const delayed = new Set();
  const pending = new Map();

  function mount() {
    if (mounted) return;
    mounted = true;
    const poll = window.L?.Poll;
    if (poll) {
      for (const entry of poll.queue) {
        const fn = entry.fn;
        const safe = function () {
          return Promise.resolve(fn.call(this)).then(
            (result) => {
              delayed.delete(entry);
              if (mounted && !delayed.size)
                window.L.ui?.hideIndicator("outline-poll-delay");
              return result;
            },
            (error) => {
              if (error.message !== "XHR request timed out") throw error;
              delayed.add(entry);
              // The request remains bounded by LuCI's timeout and is retried
              // by its next poll. Report the delay without an unhandled
              // rejection from Poll.step()'s otherwise uncaught finally().
              if (mounted)
                window.L.ui?.showIndicator(
                  "outline-poll-delay",
                  _("Status delayed; retrying…"),
                  null,
                  "inactive",
                );
            },
          );
        };
        entry.fn = safe;
        guarded.push({ entry, fn, safe });
      }
      removePoll = poll.remove;
      const remove = removePoll;
      poll.remove = function (fn) {
        return remove.call(this, guarded.find((g) => g.fn === fn)?.safe || fn);
      };
    }
    if (typeof window.ocRequireScript !== "function") return;
    original = window.ocRequireScript;
    wrapped = function (url, callback) {
      const key = new URL(url, location.href);
      key.searchParams.delete("ocbust");
      const id = key.href;
      const active = pending.get(id);
      if (active) {
        if (callback) active.callbacks.push(callback);
        if (url !== active.url) active.retry = url;
        return;
      }
      const entry = { url, callbacks: callback ? [callback] : [], retry: null };
      pending.set(id, entry);
      return original.call(this, url, function () {
        pending.delete(id);
        if (!original) return;
        const done = () => entry.callbacks.forEach((cb) => cb());
        if (entry.retry && window.ocScriptState?.[url] === 0)
          wrapped.call(window, entry.retry, done);
        else done();
      });
    };
    window.ocRequireScript = wrapped;
  }

  function unmount() {
    document.removeEventListener("DOMContentLoaded", mount);
    mounted = false;
    for (const { entry, fn, safe } of guarded)
      if (entry.fn === safe) entry.fn = fn;
    guarded.length = 0;
    delayed.clear();
    if (removePoll) window.L.Poll.remove = removePoll;
    removePoll = null;
    window.L?.ui?.hideIndicator("outline-poll-delay");
    if (window.ocRequireScript === wrapped) window.ocRequireScript = original;
    original = wrapped = null;
    pending.clear();
  }

  (window.luciPatches ||= {})[STEM] = { mount, unmount };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
