/* LuCI's tab discovery also sees application-owned data-tab controls.
 * Native panes carry data-tab-title; leave other tab systems to their owner.
 * Run before LuCI's luci-loaded listeners, including on classic CBI pages.
 */
(function () {
  document.addEventListener(
    "luci-loaded",
    function () {
      const tabs = window.L?.ui?.tabs;
      if (!tabs || tabs.outlineNativePanes) return;
      const init = tabs.initTabGroup;
      tabs.initTabGroup = function (panes) {
        const native = Array.from(panes || []).filter((pane) =>
          pane.hasAttribute("data-tab-title"),
        );
        if (native.length) return init.call(this, native);
      };
      tabs.outlineNativePanes = true;
    },
    true,
  );
})();
