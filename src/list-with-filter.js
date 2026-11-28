/**
 * ListWithFilter — filterable hierarchical list (vanilla JS, no dependencies).
 * @license MIT
 * @see https://github.com/Harrix/Harrix-ListWithFilter.js
 */
(function (global) {
  "use strict";

  var COLLAPSED_START_MAP = {
    all: 0,
    none: "all",
    "first-open": 1,
    "close-last-ul": "all-but-last",
  };

  var RESULTS_MAP = {
    default: "tree",
    tree: "tree",
    "with-sublists": "with-sublists",
    "only-leafs": "leaves",
    leaves: "leaves",
  };

  var COUNT_MAP = {
    none: "none",
    "only-leafs": "leaves",
    leaves: "leaves",
    "all-li": "all",
    all: "all",
  };

  var COUNT_FILTER_MAP = {
    none: "hide",
    hide: "hide",
    "not-changed": "keep",
    keep: "keep",
    changed: "update",
    update: "update",
  };

  var SEARCH_IN_MAP = {
    content: "text",
    text: "text",
    value: "value",
    "text+value": "text+value",
  };

  function resolveElement(value) {
    if (!value) return null;
    if (typeof value === "string") return document.querySelector(value);
    if (value && value.nodeType === 1) return value;
    return null;
  }

  function isElement(value) {
    return !!(value && value.nodeType === 1);
  }

  function normalizeOptions(raw) {
    var o = raw || {};
    var options = {};

    if (o.expandDepth !== undefined) {
      options.expandDepth = o.expandDepth;
    } else if (o.collapsedStart !== undefined) {
      options.expandDepth =
        COLLAPSED_START_MAP[o.collapsedStart] !== undefined
          ? COLLAPSED_START_MAP[o.collapsedStart]
          : o.collapsedStart;
    } else {
      options.expandDepth = "all";
    }

    var resultsKey = o.results !== undefined ? o.results : o.showFilterResults;
    options.results =
      resultsKey !== undefined && RESULTS_MAP[resultsKey] !== undefined
        ? RESULTS_MAP[resultsKey]
        : resultsKey !== undefined
          ? resultsKey
          : "tree";

    var countKey = o.count !== undefined ? o.count : o.countItems;
    options.count =
      countKey !== undefined && COUNT_MAP[countKey] !== undefined
        ? COUNT_MAP[countKey]
        : countKey !== undefined
          ? countKey
          : "none";

    var countFilterKey =
      o.countWhileFiltering !== undefined
        ? o.countWhileFiltering
        : o.countItemsInFilter;
    options.countWhileFiltering =
      countFilterKey !== undefined && COUNT_FILTER_MAP[countFilterKey] !== undefined
        ? COUNT_FILTER_MAP[countFilterKey]
        : countFilterKey !== undefined
          ? countFilterKey
          : "hide";

    var searchKey = o.searchIn !== undefined ? o.searchIn : o.searchBy;
    options.searchIn =
      searchKey !== undefined && SEARCH_IN_MAP[searchKey] !== undefined
        ? SEARCH_IN_MAP[searchKey]
        : searchKey !== undefined
          ? searchKey
          : "text";

    options.style = o.style !== undefined ? o.style : o.listStyle || "default";
    options.leafPadding =
      o.leafPadding !== undefined ? o.leafPadding : o.paddingLi || "default";
    options.rememberCollapse =
      o.rememberCollapse !== undefined
        ? !!o.rememberCollapse
        : o.rememberStateBeforeFiltering !== undefined
          ? !!o.rememberStateBeforeFiltering
          : true;
    options.showExpandCollapseAll =
      o.showExpandCollapseAll !== undefined
        ? !!o.showExpandCollapseAll
        : o.showCollapsedExpandedAll !== undefined
          ? !!o.showCollapsedExpandedAll
          : o.showCollapsedExpndedAll !== undefined
            ? !!o.showCollapsedExpndedAll
            : false;
    options.showZeroCount =
      o.showZeroCount !== undefined
        ? !!o.showZeroCount
        : o.showZeroCountItems !== undefined
          ? !!o.showZeroCountItems
          : true;
    options.changeCursor = o.changeCursor !== undefined ? !!o.changeCursor : true;

    if (typeof o.match === "function") {
      options.match = o.match;
    } else if (typeof o.functionSearch === "function") {
      options.match = o.functionSearch;
    } else if (o.match === "starts-with") {
      options.match = "starts-with";
    } else {
      options.match = "includes";
    }

    options.clearButton = o.clearButton || null;
    options.expandButton = o.expandButton || null;
    options.collapseButton = o.collapseButton || null;
    options.noResults = o.noResults || null;
    options.onlyLeavesContainer = o.onlyLeavesContainer || null;
    options.buttonsContainer = o.buttonsContainer || null;
    options.list = o.list || null;
    options.input = o.input || null;

    return options;
  }

  function ListWithFilter(rootOrList, inputOrOptions, maybeOptions) {
    var root;
    var input;
    var options;

    if (
      typeof inputOrOptions === "string" ||
      isElement(inputOrOptions) ||
      inputOrOptions === null
    ) {
      root = resolveElement(rootOrList);
      input = resolveElement(inputOrOptions);
      options = normalizeOptions(maybeOptions || {});
      this._ul = root;
      this._root = root ? root.closest(".list-with-filter") || root.parentElement : null;
      this._input = input;
    } else {
      root = resolveElement(rootOrList);
      options = normalizeOptions(inputOrOptions || {});
      this._root = root;
      this._ul =
        resolveElement(options.list) ||
        (root ? root.querySelector(".ul-root") : null) ||
        (root && root.tagName === "UL" ? root : null);
      this._input =
        resolveElement(options.input) ||
        (root ? root.querySelector(".input-filter") : null);
    }

    if (!this._ul || !this._input) {
      throw new Error("ListWithFilter: list or input element not found");
    }

    if (!this._root) {
      this._root = this._ul.closest(".list-with-filter") || this._ul.parentElement;
    }

    this._settings = options;
    this._matchFn = this._resolveMatchFn(options.match);

    this._clearBtn =
      resolveElement(options.clearButton) ||
      (this._root && this._root.querySelector(".search-clear"));
    this._expandBtn =
      resolveElement(options.expandButton) ||
      (this._root && this._root.querySelector(".button-expand"));
    this._collapseBtn =
      resolveElement(options.collapseButton) ||
      (this._root && this._root.querySelector(".button-collapse"));
    this._noResultsEl =
      resolveElement(options.noResults) ||
      (this._root && this._root.querySelector(".no-results"));
    this._onlyLeavesEl =
      resolveElement(options.onlyLeavesContainer) ||
      (this._root && this._root.querySelector(".only-li"));
    this._buttonsEl =
      resolveElement(options.buttonsContainer) ||
      (this._root && this._root.querySelector(".buttons"));

    this._bound = {};
    this._filterActive = false;
    this._lastQuery = "";
    this._init();
  }

  ListWithFilter.prototype._resolveMatchFn = function (match) {
    if (typeof match === "function") return match;
    if (match === "starts-with") {
      return function (text, query) {
        return text.indexOf(query) === 0;
      };
    }
    return function (text, query) {
      return text.indexOf(query) >= 0;
    };
  };

  ListWithFilter.prototype.expandAll = function () {
    var subs = this._ul.querySelectorAll("ul");
    for (var i = 0; i < subs.length; i++) {
      this._setCollapsed(subs[i], false, true);
    }
    this._syncBranchClasses();
  };

  ListWithFilter.prototype.collapseAll = function () {
    var subs = this._ul.querySelectorAll("ul");
    for (var i = 0; i < subs.length; i++) {
      this._setCollapsed(subs[i], true, true);
    }
    this._syncBranchClasses();
  };

  ListWithFilter.prototype.clearFilter = function () {
    this._input.value = "";
    this._applyFilter("");
    this._input.focus();
  };

  ListWithFilter.prototype.destroy = function () {
    this._ul.removeEventListener("click", this._bound.click);
    this._input.removeEventListener("input", this._bound.input);
    if (this._expandBtn) {
      this._expandBtn.removeEventListener("click", this._bound.expand);
    }
    if (this._collapseBtn) {
      this._collapseBtn.removeEventListener("click", this._bound.collapse);
    }
    if (this._clearBtn) {
      this._clearBtn.removeEventListener("click", this._bound.clear);
    }
  };

  ListWithFilter.prototype._init = function () {
    if (this._root && this._root.classList) {
      this._root.classList.add("list-with-filter");
      this._root.classList.add("is-ready");
    }
    this._ul.classList.add("ul-root");

    this._applyStyle();
    this._applyExpandDepth(this._settings.expandDepth);
    this._initCounts();
    this._applyLeafPadding();
    this._applyCursors();
    this._syncBranchClasses();

    if (this._settings.showExpandCollapseAll && this._buttonsEl) {
      this._show(this._buttonsEl);
    } else if (this._buttonsEl) {
      this._hide(this._buttonsEl);
    }

    if (this._noResultsEl) this._hide(this._noResultsEl);
    if (this._onlyLeavesEl) this._hide(this._onlyLeavesEl);
    if (this._clearBtn) this._hide(this._clearBtn);

    this._setupEvents();
  };

  ListWithFilter.prototype._setupEvents = function () {
    var self = this;
    this._bound.click = function (event) {
      self._onToggle(event);
    };
    this._bound.input = function () {
      self._applyFilter(self._input.value);
    };
    this._bound.expand = function (event) {
      event.preventDefault();
      self.expandAll();
    };
    this._bound.collapse = function (event) {
      event.preventDefault();
      self.collapseAll();
    };
    this._bound.clear = function (event) {
      event.preventDefault();
      self.clearFilter();
    };

    this._ul.addEventListener("click", this._bound.click);
    this._input.addEventListener("input", this._bound.input);

    if (this._expandBtn) {
      this._expandBtn.addEventListener("click", this._bound.expand);
    }
    if (this._collapseBtn) {
      this._collapseBtn.addEventListener("click", this._bound.collapse);
    }
    if (this._clearBtn) {
      this._clearBtn.addEventListener("click", this._bound.clear);
    }
  };

  ListWithFilter.prototype._applyStyle = function () {
    var style = this._settings.style;
    var lis = this._ul.querySelectorAll("li");
    var i;

    if (style === "none" || style === "arrows") {
      for (i = 0; i < lis.length; i++) {
        lis[i].style.listStyle = "none";
      }
      this._ul.style.paddingLeft = "0";
      if (style === "arrows") {
        this._ul.classList.add("list-with-filter--arrows");
      }
    } else {
      for (i = 0; i < lis.length; i++) {
        lis[i].style.listStyle = "";
      }
    }
  };

  ListWithFilter.prototype._ulDepth = function (subUl) {
    var depth = 0;
    var node = subUl;
    while (node && node !== this._ul) {
      if (node.tagName === "UL") depth += 1;
      node = node.parentElement;
    }
    return depth;
  };

  ListWithFilter.prototype._applyExpandDepth = function (depth) {
    var subs = this._ul.querySelectorAll("ul");
    var i;
    var sub;
    var level;

    if (depth === "all") {
      for (i = 0; i < subs.length; i++) {
        this._setCollapsed(subs[i], false, true);
      }
      return;
    }

    if (depth === "all-but-last") {
      for (i = 0; i < subs.length; i++) {
        sub = subs[i];
        this._setCollapsed(sub, sub.querySelector("ul") === null, true);
      }
      return;
    }

    var max = Number(depth);
    if (isNaN(max)) max = 0;

    for (i = 0; i < subs.length; i++) {
      sub = subs[i];
      level = this._ulDepth(sub);
      this._setCollapsed(sub, level > max, true);
    }
  };

  ListWithFilter.prototype._isLeaf = function (li) {
    return li.tagName === "LI" && li.querySelector("li") === null;
  };

  ListWithFilter.prototype._directChildUl = function (li) {
    for (var i = 0; i < li.children.length; i++) {
      if (li.children[i].tagName === "UL") return li.children[i];
    }
    return null;
  };

  ListWithFilter.prototype._setCollapsed = function (ul, collapsed, writeHistory) {
    if (collapsed) {
      ul.classList.add("is-collapsed");
      ul.hidden = true;
    } else {
      ul.classList.remove("is-collapsed");
      ul.hidden = false;
    }
    ul.dataset.collapse = collapsed ? "true" : "false";
    if (writeHistory) {
      ul.dataset.collapseHistory = collapsed ? "true" : "false";
    }
  };

  ListWithFilter.prototype._isCollapsed = function (ul) {
    return ul.dataset.collapse === "true" || ul.hidden;
  };

  ListWithFilter.prototype._show = function (el) {
    if (!el) return;
    el.hidden = false;
    if (el.style.display === "none") el.style.display = "";
  };

  ListWithFilter.prototype._hide = function (el) {
    if (!el) return;
    el.hidden = true;
  };

  ListWithFilter.prototype._syncBranchClasses = function () {
    var lis = this._ul.querySelectorAll("li");
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i];
      if (this._isLeaf(li)) {
        li.classList.remove("collapsed", "expanded");
        continue;
      }
      var childUl = this._directChildUl(li);
      if (!childUl) continue;
      if (this._isCollapsed(childUl)) {
        li.classList.add("collapsed");
        li.classList.remove("expanded");
      } else {
        li.classList.add("expanded");
        li.classList.remove("collapsed");
      }
    }
  };

  ListWithFilter.prototype._getOwnText = function (li) {
    var parts = [];
    for (var i = 0; i < li.childNodes.length; i++) {
      var node = li.childNodes[i];
      if (node.nodeType === 3) {
        parts.push(node.textContent);
      } else if (node.nodeType === 1) {
        if (node.tagName === "UL") continue;
        if (node.classList && node.classList.contains("count-li")) continue;
        parts.push(this._textWithoutNestedLists(node));
      }
    }
    return parts.join("").replace(/\s+/g, " ").trim();
  };

  ListWithFilter.prototype._textWithoutNestedLists = function (el) {
    var clone = el.cloneNode(true);
    var nested = clone.querySelectorAll("ul");
    for (var i = 0; i < nested.length; i++) {
      nested[i].parentNode.removeChild(nested[i]);
    }
    return clone.textContent || "";
  };

  ListWithFilter.prototype._getSearchTexts = function (li) {
    var label = this._getOwnText(li);
    var value = li.getAttribute("data-value");
    var mode = this._settings.searchIn;
    var texts = [];

    if (mode === "value") {
      if (value !== null && String(value).trim()) {
        texts.push(String(value));
      } else {
        texts.push(label);
      }
    } else if (mode === "text+value") {
      texts.push(label);
      if (value !== null && String(value).trim()) {
        texts.push(String(value));
      }
    } else {
      texts.push(label);
    }
    return texts;
  };

  ListWithFilter.prototype._itemMatches = function (li, query) {
    var texts = this._getSearchTexts(li);
    for (var i = 0; i < texts.length; i++) {
      if (this._matchFn(texts[i].toLowerCase(), query)) return true;
    }
    return false;
  };

  ListWithFilter.prototype._onToggle = function (event) {
    var target = event.target;
    if (!target) return;
    if (target.closest && target.closest("a")) return;
    if (target.tagName === "A") return;

    var li =
      target.tagName === "LI" ? target : target.closest ? target.closest("li") : null;
    if (!li || !this._ul.contains(li)) return;

    var childUl = this._directChildUl(li);
    if (!childUl) return;

    event.preventDefault();
    var nextCollapsed = !this._isCollapsed(childUl);
    var writeHistory =
      !this._filterActive || !this._settings.rememberCollapse;
    this._setCollapsed(childUl, nextCollapsed, writeHistory);
    this._syncBranchClasses();
  };

  ListWithFilter.prototype._initCounts = function () {
    if (this._settings.count === "none") return;

    var lis = this._ul.querySelectorAll("li");
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i];
      if (this._isLeaf(li)) continue;
      var childUl = this._directChildUl(li);
      if (!childUl) continue;

      var count = 0;
      if (this._settings.count === "all") {
        count = childUl.querySelectorAll("li").length;
      } else {
        var nested = childUl.querySelectorAll("li");
        for (var j = 0; j < nested.length; j++) {
          if (this._isLeaf(nested[j])) count += 1;
        }
      }

      if (!this._settings.showZeroCount && count === 0) continue;

      var span = document.createElement("span");
      span.className = "count-li";
      span.dataset.count = String(count);
      span.textContent = String(count);
      li.insertBefore(span, li.firstChild);
    }
  };

  ListWithFilter.prototype._applyLeafPadding = function () {
    if (this._settings.leafPadding === "none") {
      var all = this._ul.querySelectorAll("li");
      for (var i = 0; i < all.length; i++) {
        all[i].style.paddingLeft = "0";
      }
      return;
    }
    if (this._settings.leafPadding === "left-leafs") {
      var lis = this._ul.querySelectorAll("li");
      for (var j = 0; j < lis.length; j++) {
        if (this._isLeaf(lis[j])) lis[j].classList.add("padding-left");
      }
    }
  };

  ListWithFilter.prototype._applyCursors = function () {
    if (!this._settings.changeCursor) return;
    var lis = this._ul.querySelectorAll("li");
    for (var i = 0; i < lis.length; i++) {
      lis[i].style.cursor = this._isLeaf(lis[i]) ? "pointer" : "default";
    }
  };

  ListWithFilter.prototype._applyFilter = function (rawQuery) {
    var query = String(rawQuery || "")
      .trim()
      .toLowerCase();

    if (query === this._lastQuery && this._filterActive === !!query) {
      return;
    }
    this._lastQuery = query;

    var lis = this._ul.querySelectorAll("li");
    for (var i = 0; i < lis.length; i++) {
      delete lis[i].dataset.find;
      delete lis[i].dataset.selfMatch;
    }

    if (!query) {
      this._clearFilterState();
      return;
    }

    this._filterActive = true;
    if (this._clearBtn) this._show(this._clearBtn);
    if (this._settings.showExpandCollapseAll && this._buttonsEl) {
      this._hide(this._buttonsEl);
    }

    if (this._settings.results === "leaves") {
      this._filterLeaves(query);
    } else if (this._settings.results === "with-sublists") {
      this._filterWithSublists(query);
    } else {
      this._filterTree(query);
    }
  };

  ListWithFilter.prototype._markMatches = function (query) {
    var self = this;
    var info = [];

    function walk(li) {
      var selfMatch = self._itemMatches(li, query);
      var descendantMatch = false;
      var childUl = self._directChildUl(li);
      if (childUl) {
        for (var c = 0; c < childUl.children.length; c++) {
          var child = childUl.children[c];
          if (child.tagName !== "LI") continue;
          var childInfo = walk(child);
          if (childInfo.selfMatch || childInfo.descendantMatch) {
            descendantMatch = true;
          }
        }
      }
      if (selfMatch) li.dataset.selfMatch = "true";
      if (selfMatch || descendantMatch) li.dataset.find = "true";
      var item = {
        li: li,
        selfMatch: selfMatch,
        descendantMatch: descendantMatch,
      };
      info.push(item);
      return item;
    }

    for (var i = 0; i < this._ul.children.length; i++) {
      var top = this._ul.children[i];
      if (top.tagName === "LI") walk(top);
    }
    return info;
  };

  ListWithFilter.prototype._filterTree = function (query) {
    if (this._onlyLeavesEl) this._hide(this._onlyLeavesEl);
    this._show(this._ul);

    var info = this._markMatches(query);
    var visibleCount = 0;
    var i;

    for (i = 0; i < info.length; i++) {
      var item = info[i];
      if (item.selfMatch || item.descendantMatch) {
        item.li.hidden = false;
        visibleCount += 1;
      } else {
        item.li.hidden = true;
      }
    }

    for (i = 0; i < info.length; i++) {
      item = info[i];
      var childUl = this._directChildUl(item.li);
      if (!childUl) continue;

      if (item.descendantMatch) {
        this._setCollapsed(childUl, false, false);
        continue;
      }

      if (item.selfMatch) {
        this._setCollapsed(childUl, true, false);
        var nestedLis = childUl.querySelectorAll("li");
        for (var n = 0; n < nestedLis.length; n++) {
          nestedLis[n].hidden = false;
        }
      }
    }

    this._finishFilterUi(visibleCount);
    this._handleCountsWhileFiltering();
    this._syncBranchClasses();
  };

  ListWithFilter.prototype._filterWithSublists = function (query) {
    if (this._onlyLeavesEl) this._hide(this._onlyLeavesEl);
    this._show(this._ul);

    var info = this._markMatches(query);
    var visibleCount = 0;
    var i;

    for (i = 0; i < info.length; i++) {
      var item = info[i];
      if (item.selfMatch || item.descendantMatch) {
        item.li.hidden = false;
        visibleCount += 1;
      } else {
        item.li.hidden = true;
      }
    }

    for (i = 0; i < info.length; i++) {
      item = info[i];
      if (!item.selfMatch) continue;

      var allNested = item.li.querySelectorAll("li");
      for (var n = 0; n < allNested.length; n++) {
        allNested[n].hidden = false;
      }

      var nestedUls = item.li.querySelectorAll("ul");
      for (var u = 0; u < nestedUls.length; u++) {
        var sub = nestedUls[u];
        var hasNestedMatch = !!sub.querySelector('[data-self-match="true"]');
        this._setCollapsed(sub, !hasNestedMatch, false);
      }
    }

    for (i = 0; i < info.length; i++) {
      item = info[i];
      if (!item.descendantMatch || item.selfMatch) continue;
      var pathUl = this._directChildUl(item.li);
      if (pathUl) this._setCollapsed(pathUl, false, false);
    }

    this._finishFilterUi(visibleCount);
    this._handleCountsWhileFiltering();
    this._syncBranchClasses();
  };

  ListWithFilter.prototype._filterLeaves = function (query) {
    this._hide(this._ul);
    if (!this._onlyLeavesEl) {
      this._finishFilterUi(0);
      return;
    }

    this._onlyLeavesEl.innerHTML = "";
    this._show(this._onlyLeavesEl);

    var lis = this._ul.querySelectorAll("li");
    var count = 0;
    for (var i = 0; i < lis.length; i++) {
      var li = lis[i];
      if (!this._isLeaf(li)) continue;
      if (!this._itemMatches(li, query)) continue;
      li.dataset.find = "true";
      li.dataset.selfMatch = "true";
      this._onlyLeavesEl.appendChild(li.cloneNode(true));
      count += 1;
    }

    this._finishFilterUi(count);
  };

  ListWithFilter.prototype._finishFilterUi = function (visibleCount) {
    if (visibleCount === 0) {
      if (this._settings.results !== "leaves") this._hide(this._ul);
      if (this._onlyLeavesEl && this._settings.results === "leaves") {
        this._hide(this._onlyLeavesEl);
      }
      if (this._noResultsEl) this._show(this._noResultsEl);
    } else {
      if (this._settings.results !== "leaves") this._show(this._ul);
      if (this._noResultsEl) this._hide(this._noResultsEl);
    }
  };

  ListWithFilter.prototype._handleCountsWhileFiltering = function () {
    var mode = this._settings.countWhileFiltering;
    var spans = this._ul.querySelectorAll(".count-li");
    var i;

    if (mode === "hide") {
      for (i = 0; i < spans.length; i++) this._hide(spans[i]);
      return;
    }

    if (mode === "keep") {
      for (i = 0; i < spans.length; i++) {
        this._show(spans[i]);
        spans[i].textContent = spans[i].dataset.count || spans[i].textContent;
      }
      return;
    }

    if (mode !== "update" || this._settings.count === "none") return;

    for (i = 0; i < spans.length; i++) this._show(spans[i]);

    var lis = this._ul.querySelectorAll("li");
    for (i = 0; i < lis.length; i++) {
      var li = lis[i];
      if (li.hidden || this._isLeaf(li)) continue;
      var childUl = this._directChildUl(li);
      if (!childUl) continue;
      var span = null;
      for (var s = 0; s < li.children.length; s++) {
        if (li.children[s].classList && li.children[s].classList.contains("count-li")) {
          span = li.children[s];
          break;
        }
      }
      if (!span) continue;

      var count = 0;
      var nested = childUl.querySelectorAll("li");
      for (var j = 0; j < nested.length; j++) {
        if (nested[j].hidden) continue;
        if (this._settings.count === "all") {
          count += 1;
        } else if (this._isLeaf(nested[j])) {
          count += 1;
        }
      }
      span.textContent = String(count);
    }
  };

  ListWithFilter.prototype._clearFilterState = function () {
    this._filterActive = false;
    this._lastQuery = "";

    var lis = this._ul.querySelectorAll("li");
    for (var i = 0; i < lis.length; i++) {
      lis[i].hidden = false;
      delete lis[i].dataset.find;
      delete lis[i].dataset.selfMatch;
    }

    var subs = this._ul.querySelectorAll("ul");
    for (var u = 0; u < subs.length; u++) {
      var sub = subs[u];
      if (this._settings.rememberCollapse) {
        this._setCollapsed(sub, sub.dataset.collapseHistory === "true", false);
      } else {
        this._setCollapsed(sub, sub.dataset.collapse === "true", true);
      }
    }

    var spans = this._ul.querySelectorAll(".count-li");
    for (var s = 0; s < spans.length; s++) {
      this._show(spans[s]);
      spans[s].textContent = spans[s].dataset.count || spans[s].textContent;
    }

    this._show(this._ul);
    if (this._onlyLeavesEl) {
      this._onlyLeavesEl.innerHTML = "";
      this._hide(this._onlyLeavesEl);
    }
    if (this._noResultsEl) this._hide(this._noResultsEl);
    if (this._clearBtn) this._hide(this._clearBtn);
    if (this._settings.showExpandCollapseAll && this._buttonsEl) {
      this._show(this._buttonsEl);
    }

    this._syncBranchClasses();
  };

  global.ListWithFilter = ListWithFilter;
})(typeof window !== "undefined" ? window : this);
