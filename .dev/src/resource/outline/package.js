"use strict";
"require baseclass";
"require rpc";
"require ui";
"require outline.ui as w";

/* Local package information and removal; updates are not part of this build. */

const callState = rpc.declare({ object: "luci.outline", method: "get_state" });
const callJobStart = rpc.declare({
  object: "luci.outline",
  method: "job_start",
  params: ["action"],
});
const callJobStatus = rpc.declare({
  object: "luci.outline",
  method: "job_status",
});
const STEPS = {
  deactivate: _("Switching LuCI back to Bootstrap…"),
  remove: _("Removing the package…"),
  cleanup: _("Deleting leftover files…"),
  done: _("Done"),
};
const ERRORS = {
  busy: _("Another operation is still running."),
  no_pkg_manager: _("Neither opkg nor apk was found on this router."),
  remove: _(
    "The package manager could not remove the package. See the log below.",
  ),
};

const Page = {
  load() {
    return L.resolveDefault(callState(), null);
  },

  render(data) {
    this.data = data || {};
    this.root = E("div", { class: "ot" });
    this.paint();

    /* A job started from another tab (or before a reload) is picked up. */
    const job = this.data.job;
    if (job && job.state == "running") this.follow(job.action);

    return E("div", {}, [w.styleNode(), this.root]);
  },

  refresh() {
    return L.resolveDefault(callState(), null).then((data) => {
      if (data) this.data = data;
      this.paint();
    });
  },

  /* ── Jobs ── */

  start(action) {
    return callJobStart(action)
      .then((res) => {
        if (!res || res.error) {
          w.toast(
            ERRORS[res && res.error] ||
              _("The operation could not be started."),
            "danger",
          );
          return;
        }
        this.follow(action);
      })
      .catch((err) => w.toast(err.message || String(err), "danger"));
  },

  follow(action) {
    const step = E("p", { class: "ot-label" }, STEPS.deactivate);
    const log = E("pre", { class: "ot-log" }, "");
    const close = E(
      "button",
      { type: "button", class: "ot-btn", disabled: "" },
      _("Close"),
    );

    const title =
      action == "purge"
        ? _("Removing Outline completely")
        : _("Uninstalling Outline");
    ui.showModal(title, [
      E("div", { class: "ot" }, [
        step,
        log,
        E("div", { class: "ot-dialog-actions" }, [close]),
      ]),
    ]);

    let misses = 0;
    const later = () => setTimeout(tick, 1000);
    const tick = () => {
      callJobStatus()
        .then((job) => {
          misses = 0;
          if (!job || !job.state) return later();
          step.textContent =
            job.state == "error"
              ? ERRORS[job.error] ||
                _("The operation failed (%s).").format(job.error)
              : STEPS[job.step] || job.step || "";
          if (job.log != null) {
            log.textContent = job.log;
            log.scrollTop = log.scrollHeight;
          }
          if (job.state == "running") return later();
          this.finish(action, job, close);
        })
        .catch(() => {
          /* rpcd reloads after a package install, and luci.outline is gone
				   for good once the theme is removed; give it a few beats. */
          if (++misses > 3)
            return this.finish(action, { state: "done" }, close);
          later();
        });
    };
    later();
  },

  finish(action, job, close) {
    close.disabled = false;
    /* LuCI keeps the menu tree in the browser and draws the tab bar from
		   it; after the package changed, the cached tree must go. */
    if (ui.menu && ui.menu.flushCache) ui.menu.flushCache();

    if (job.state != "done") {
      close.onclick = () => {
        ui.hideModal();
        this.refresh();
      };
      return;
    }

    /* Removed: this page is gone with the package. */
    if (action == "purge")
      try {
        Object.keys(localStorage).forEach((k) => {
          if (/^outline\./.test(k)) localStorage.removeItem(k);
        });
        sessionStorage.removeItem("outline.sidebar.cache");
      } catch (e) {}
    close.textContent = _("Continue");
    close.onclick = () => {
      location.href = L.url("admin/system/system");
    };
  },

  confirm(title, text, label, onYes) {
    ui.showModal(title, [
      E("div", { class: "ot" }, [
        E(
          "p",
          { class: "ot-desc", style: "font-size:var(--text-sm,14px)" },
          text,
        ),
        E("div", { class: "ot-dialog-actions" }, [
          E(
            "button",
            { type: "button", class: "ot-btn", click: ui.hideModal },
            _("Cancel"),
          ),
          E(
            "button",
            {
              type: "button",
              class: "ot-btn solid-danger",
              click: () => {
                ui.hideModal();
                onYes();
              },
            },
            label,
          ),
        ]),
      ]),
    ]);
  },

  /* ── Render ── */

  paint() {
    const d = this.data;
    const theme = d.theme || {};
    const short = (v) => String(v || "").replace(/-r\d+$/, "");

    const card = w.card([
      w.row({
        label: theme.version
          ? _("Outline %s").format(short(theme.version))
          : _("Outline"),
        description: _("Install reviewed local packages manually."),
      }),
      w.row({
        label: _("Remove Outline completely"),
        description: _(
          "The theme, its settings and uploaded images; LuCI goes back to Bootstrap",
        ),
        control: w.button(_("Remove"), {
          kind: "danger",
          onClick: () =>
            this.confirm(
              _("Remove Outline completely?"),
              _(
                "The theme, its settings and every uploaded image are deleted. This cannot be undone.",
              ),
              _("Remove everything"),
              () => this.start("purge"),
            ),
        }),
      }),
    ]);

    this.root.replaceChildren(
      d.system
        ? ""
        : E(
            "div",
            { class: "ot-banner warn" },
            _(
              "The settings service did not answer. Reload the page; if it persists, restart rpcd.",
            ),
          ),
      E("div", { class: "ot-sections" }, [
        w.section(_("Outline"), null, [card]),
      ]),
    );
  },
};

return baseclass.extend({
  load() {
    return Page.load();
  },

  /* A page instance: render(data) builds it. Nothing here is a setting --
     every action runs at once -- so it has no part in the tab's Save. */
  create() {
    return Object.create(Page);
  },
});
