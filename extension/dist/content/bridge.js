// Synko — Content Script (ISOLATED world, runs on fiverr.com)
// Uses Fiverr's OWN inbox API for an exact 1:1 sync (discovered live):
//   GET /inbox/contacts                      -> conversation list (paginated, ~30/page)
//   GET /inbox/contacts/{username}/conversation -> full message thread { messages:[...] }
// A message is: { id, sender, recipient, body, type, createdAt(ms), status, ... }
// Same-origin fetches include the user's session cookies, so this is exactly the
// data Fiverr's own inbox renders. READ-ONLY: only GETs; never sends/edits on Fiverr
// (reply delivery is a separate, explicitly-gated path that fills the composer box).

(function () {
  "use strict";

  var myUsername = null;
  var conversations = [];                 // mapped conversation list
  var messagesByConv = {};                // conversationId -> [mapped messages]
  var seenStamp = {};                     // username -> recentMessageDate (change detection)
  var syncing = false;
  var lastSyncAt = null;
  var lastError = null;
  var totalMessages = 0;
  var phase = "idle";                     // idle | fetching | done | error
  var progress = { done: 0, total: 0 };   // conversation threads fetched / total
  var logs = [];                          // rolling activity log for the popup

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function log(msg) {
    logs.push({ t: Date.now(), m: msg });
    if (logs.length > 50) logs.shift();
    console.log("[FTH]", msg);
  }

  // ---- detect logged-in user ----
  // Best-effort only (used for display/attribution; direction no longer depends on it).
  function detectUser() {
    try {
      var m = document.cookie.match(/(?:^|;\s*)username=([^;]+)/);
      if (m) return decodeURIComponent(m[1]);
    } catch (e) {}
    try {
      var el = document.getElementById("perseus-initial-props");
      if (el) {
        var d = JSON.parse(el.textContent);
        var id = d && d.initialData || {};
        var rc = d && d.requestContext || {};
        var u = (id.userInfo && (id.userInfo.username || id.userInfo.name || id.userInfo.userName)) ||
                rc.userName || rc.username || rc.loggedInUsername;
        if (u) return u;
      }
    } catch (e) {}
    return null;
  }

  // ---- Fiverr API calls (same-origin, credentialed) ----
  function api(path) {
    return fetch(path, {
      headers: { "X-Requested-With": "XMLHttpRequest", "Accept": "application/json" },
      credentials: "include",
    }).then(function (r) {
      if (!r.ok) throw new Error(path + " -> " + r.status);
      return r.json();
    });
  }

  function getContacts() {
    // Paginate until a short page is returned.
    var all = [];
    function page(p) {
      return api("/inbox/contacts?page=" + p).then(function (arr) {
        if (!Array.isArray(arr) || arr.length === 0) return all;
        all = all.concat(arr);
        if (arr.length < 30 || p >= 15) return all;
        return page(p + 1);
      });
    }
    return page(1).catch(function () { return all; });
  }

  function getConversation(username) {
    return api("/inbox/contacts/" + encodeURIComponent(username) + "/conversation");
  }

  // ---- mappers ----
  function mapContact(c) {
    var id = String(c.conversationId || c.inboxConversationId || c.username);
    return {
      id: id,
      username: c.username,
      displayName: c.displayName || c.username,
      lastMessage: c.excerpt || "",
      lastMessageAt: c.recentMessageDate ? new Date(c.recentMessageDate).toISOString() : "",
      unreadCount: Number(c.unreadCount || 0),
    };
  }

  function mapMessages(conv, username) {
    // Key messages by the USERNAME (stable join key). Fiverr's contact-list and
    // conversation-detail endpoints return different conversationId values, so
    // using the hash here caused the backend to create duplicate conversations.
    var cid = username;
    var arr = (conv && conv.messages) || [];
    return arr.map(function (m) {
      // Direction is reliable from the participants: in a thread with `username`
      // (the client/contact), a message whose sender IS that contact is incoming;
      // anything else is from us. No need for the (HttpOnly) username cookie.
      var fromClient = m.sender === username;
      return {
        id: String(m.id),
        conversationId: cid,
        content: m.body != null ? String(m.body) : "",
        isFromClient: fromClient,
        sender: m.sender,
        createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : "",
        type: m.type || "text",
      };
    });
  }

  // ---- full / incremental sync ----
  // force=true re-fetches every thread; otherwise only conversations whose
  // recentMessageDate changed since we last fetched them.
  function syncAll(force) {
    if (syncing) return Promise.resolve();
    syncing = true;
    lastError = null;
    phase = "fetching";
    if (!myUsername) myUsername = detectUser();
    log(force ? "Full sync started…" : "Checking for new messages…");

    return getContacts().then(function (contacts) {
      conversations = contacts.map(mapContact);
      log("Conversation list: " + contacts.length + " conversations");
      progress = { done: 0, total: contacts.length };
      // Push the conversation list immediately (names, previews, unread, timestamps).
      try {
        chrome.runtime.sendMessage({ type: "FIVERR_CONVERSATIONS", conversations: conversations }).catch(function () {});
      } catch (e) {}

      // Fetch message threads sequentially (gentle on Fiverr; mimics browsing).
      var i = 0, fetched = 0, skipped = 0;
      function next() {
        if (i >= contacts.length) return Promise.resolve();
        var c = contacts[i++];
        progress.done = i;
        var stamp = c.recentMessageDate || 0;
        if (!force && seenStamp[c.username] === stamp && messagesByConv[String(c.conversationId || c.username)]) {
          skipped++;
          return next(); // unchanged — skip
        }
        return getConversation(c.username).then(function (conv) {
          var msgs = mapMessages(conv, c.username);
          var cid = String((conv && conv.conversationId) || c.username);
          messagesByConv[cid] = msgs;
          seenStamp[c.username] = stamp;
          fetched++;
          log("Fetched " + c.username + " (" + msgs.length + " messages)");
          try {
            chrome.runtime.sendMessage({ type: "FIVERR_MESSAGES", conversationId: cid, username: c.username, messages: msgs }).catch(function () {});
          } catch (e) {}
          return sleep(350).then(next);
        }).catch(function (e) {
          lastError = String(e);
          log("Error fetching " + c.username + ": " + e);
          return sleep(350).then(next);
        });
      }
      return next().then(function () { return { fetched: fetched, skipped: skipped }; });
    }).then(function (r) {
      totalMessages = 0;
      for (var k in messagesByConv) totalMessages += messagesByConv[k].length;
      lastSyncAt = new Date().toISOString();
      phase = lastError ? "error" : "done";
      log("Done: " + conversations.length + " conversations, " + totalMessages + " messages" +
          (r ? " (" + r.fetched + " fetched, " + r.skipped + " unchanged)" : ""));
      syncing = false;
    }).catch(function (e) {
      lastError = String(e);
      phase = "error";
      log("Sync failed: " + e);
      syncing = false;
    });
  }

  // Automatic syncs run only when the master "Automatic sync" switch is ON
  // (settings.autoSync, default true). Manual REFRESH_NOW always works.
  function maybeAutoSync(force) {
    try {
      chrome.storage.local.get("settings", function (d) {
        var on = !(d && d.settings && d.settings.autoSync === false);
        if (on) {
          syncAll(force);
        } else {
          phase = "paused";
        }
      });
    } catch (e) {}
  }

  // ---- init + polling for near-real-time ----
  function init() {
    myUsername = detectUser();
    console.log("[FTH] content script v5 loaded; user =", myUsername);
    setTimeout(function () { maybeAutoSync(true); }, 1500);
    // Poll the lightweight contacts list every 25s (only when automation is ON).
    setInterval(function () { maybeAutoSync(false); }, 25000);
    // Re-sync when the tab becomes visible again.
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") maybeAutoSync(false);
    });
  }

  function snapshot() {
    var flat = [];
    for (var k in messagesByConv) for (var i = 0; i < messagesByConv[k].length; i++) flat.push(messagesByConv[k][i]);
    return {
      conversations: conversations,
      messages: flat,
      messagesByConversation: messagesByConv,
      detectedUsername: myUsername,
      url: location.href,
      isInbox: location.pathname.indexOf("/inbox") > -1,
      phase: phase,
      progress: progress,
      logs: logs.slice(-40),
      lastSyncAt: lastSyncAt,
      lastError: lastError,
      debug: {
        user: myUsername,
        conversations: conversations.length,
        messages: flat.length,
        syncing: syncing,
        lastSyncAt: lastSyncAt,
        lastError: lastError,
      },
    };
  }

  // ---- message handlers (popup / background) ----
  chrome.runtime.onMessage.addListener(function (msg, sender, respond) {
    if (msg.type === "GET_CAPTURED_DATA") {
      // Return cached snapshot immediately; kick a refresh if we have nothing yet.
      if (conversations.length === 0 && !syncing) syncAll(true);
      respond(snapshot());
      return true;
    }
    if (msg.type === "REFRESH_NOW") {
      // Awaited fresh fetch, then respond with the snapshot (used by Sync Now / Capture).
      syncAll(true).then(function () { respond(snapshot()); });
      return true;
    }
    if (msg.type === "GET_FIVERR_USER") {
      if (!myUsername) myUsername = detectUser();
      respond({ username: myUsername });
      return true;
    }
    if (msg.type === "RESET_STATE") {
      // Clear all in-memory mappings so the next sync re-fetches everything fresh.
      conversations = [];
      messagesByConv = {};
      seenStamp = {};
      logs = [];
      phase = "idle";
      progress = { done: 0, total: 0 };
      lastSyncAt = null;
      lastError = null;
      totalMessages = 0;
      log("State reset — ready for clean resync");
      respond({ ok: true });
      return true;
    }
    if (msg.type === "PING") {
      respond({ ok: true, conversations: conversations.length, messages: totalMessages, user: myUsername });
      return true;
    }
    if (msg.type === "DELIVER_MESSAGE") {
      deliverMessage(msg.username, msg.content, msg.autoSend).then(respond);
      return true;
    }
  });

  // ============================================================
  //  REPLY DELIVERY (Phase 7) — gated: only approved messages arrive here,
  //  and the actual send is gated again by the autoSend master switch.
  //  Fills Fiverr's composer; only clicks Send when autoSend is true.
  // ============================================================
  function namesMatch(a, b) {
    if (!a || !b) return false;
    a = String(a).toLowerCase().replace(/[^a-z0-9]/g, "");
    b = String(b).toLowerCase().replace(/[^a-z0-9]/g, "");
    return a === b || (a.length > 3 && b.indexOf(a) > -1) || (b.length > 3 && a.indexOf(b) > -1);
  }
  function findComposer() {
    return document.querySelector('textarea[placeholder*="message" i]') ||
           document.querySelector('textarea[placeholder*="reply" i]') ||
           document.querySelector('[contenteditable="true"]') ||
           document.querySelector('textarea');
  }
  function findSendButton(composer) {
    var c = document.querySelectorAll('button[type="submit"], button[aria-label*="send" i], button[class*="send" i], [data-testid*="send" i]');
    for (var i = 0; i < c.length; i++) if (c[i].offsetParent !== null && !c[i].disabled) return c[i];
    if (composer) {
      var box = composer.closest("form") || composer.parentElement;
      for (var up = 0; up < 4 && box; up++) {
        var b = box.querySelector("button:not([disabled])");
        if (b && b.offsetParent !== null) return b;
        box = box.parentElement;
      }
    }
    return null;
  }
  function setComposerValue(el, value) {
    el.focus();
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      var proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      el.textContent = "";
      try { document.execCommand("insertText", false, value); } catch (e) { el.textContent = value; }
      el.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
  }
  function deliverMessage(username, content, autoSend) {
    return new Promise(function (resolve) {
      var current = (location.pathname.match(/\/inbox\/([a-zA-Z0-9_.-]+)/) || [])[1] || null;
      if (!current || !namesMatch(current, username)) {
        resolve({ ok: false, error: "Open /inbox/" + username + " first (currently: " + (current || "none") + ")" });
        return;
      }
      var composer = findComposer();
      if (!composer) { resolve({ ok: false, error: "Could not find the Fiverr message box" }); return; }
      var existing = (composer.value || composer.textContent || "").trim();
      if (existing && existing !== content) { resolve({ ok: false, error: "Message box already has text — skipped" }); return; }
      setComposerValue(composer, content);
      if (!autoSend) { resolve({ ok: true, filled: true, sent: false }); return; }
      setTimeout(function () {
        var btn = findSendButton(composer);
        if (!btn) { resolve({ ok: true, filled: true, sent: false, error: "Send button not found — send manually" }); return; }
        btn.click();
        setTimeout(function () {
          var after = (composer.value || composer.textContent || "").trim();
          resolve({ ok: true, filled: true, sent: after.length === 0 });
        }, 1200);
      }, 400);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
