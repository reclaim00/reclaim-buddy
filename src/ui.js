// ====== GLOBAL ERROR HANDLING ======
var _lastRuntimeErrorRecord = null;
var _lastRuntimeErrorShownAt = 0;
function captureRuntimeError(kind, message, source, line, column, error, notifyUser) {
  var id = 'ERR-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  var sourceName = '';
  if (source) { try { sourceName = new URL(source, location.href).pathname.split('/').pop() || ''; } catch(e) {} }
  var record = { id: id, kind: String(kind || 'app'), message: String(message || 'Unknown error').slice(0, 1200), source: sourceName, line: Number(line) || 0, column: Number(column) || 0, stack: error && error.stack ? String(error.stack).slice(0, 4000) : '' };
  _lastRuntimeErrorRecord = record;
  try { sessionStorage.setItem('rc_last_runtime_error', JSON.stringify(record)); } catch(e) {}
  console.error('[Re.Claim ' + id + '] ' + record.kind + ':', error || record.message, record.source ? record.source + ':' + record.line + ':' + record.column : '');
  if (notifyUser !== false && Date.now() - _lastRuntimeErrorShownAt > 10000) {
    _lastRuntimeErrorShownAt = Date.now();
    try {
      showToast('App error ' + id + ' — tap for details.', 'danger');
      var container = document.getElementById('toast-container');
      var toast = container && container.lastElementChild;
      if (toast) { toast.setAttribute('role', 'button'); toast.tabIndex = 0; toast.style.cursor = 'pointer'; toast.addEventListener('click', showLastRuntimeErrorDetails); toast.addEventListener('keydown', function(e) { if (e.key === 'Enter' || e.key === ' ') showLastRuntimeErrorDetails(); }); }
    } catch(e) {}
  }
  return record;
}
function showLastRuntimeErrorDetails() {
  var record = _lastRuntimeErrorRecord;
  if (!record) { try { record = JSON.parse(sessionStorage.getItem('rc_last_runtime_error') || 'null'); } catch(e) {} }
  if (!record) return;
  var existing = document.getElementById('runtime-error-ov');
  if (existing) existing.remove();
  var overlay = document.createElement('div');
  overlay.className = 'overlay'; overlay.id = 'runtime-error-ov';
  var content = document.createElement('div'); content.className = 'overlay-content';
  var title = document.createElement('h3'); title.textContent = 'App error details'; title.style.marginBottom = '8px';
  var description = document.createElement('p'); description.textContent = 'Try closing and reopening the app. If this happens again, copy these details and send them to support.'; description.style.cssText = 'font-size:13px;color:var(--muted);line-height:1.5';
  var details = document.createElement('pre'); details.tabIndex = 0; details.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;max-height:35vh;overflow:auto;padding:10px;border-radius:8px;background:var(--primary-light);font-size:11px';
  details.textContent = ['Reference: ' + record.id, 'Type: ' + record.kind, 'Error: ' + record.message, record.source ? 'File: ' + record.source + ':' + record.line + ':' + record.column : '', record.stack || ''].filter(Boolean).join('\n');
  var copy = document.createElement('button'); copy.className = 'btn btn-primary'; copy.textContent = 'Copy error details'; copy.style.marginTop = '8px';
  copy.addEventListener('click', function() {
    var text = details.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function(){ showToast('Error details copied.', 'success'); }).catch(function(){ details.focus(); showToast('Select and copy the details above.', 'warning'); });
    else { details.focus(); showToast('Select and copy the details above.', 'warning'); }
  });
  var close = document.createElement('button'); close.className = 'btn btn-outline'; close.textContent = 'Close'; close.style.marginTop = '8px'; close.addEventListener('click', function(){ overlay.remove(); });
  content.appendChild(title); content.appendChild(description); content.appendChild(details); content.appendChild(copy); content.appendChild(close); overlay.appendChild(content); document.body.appendChild(overlay);
}
function runtimeErrorFallbackHTML() {
  return '<div class=\"card\"><h3>We couldn’t open this page</h3><p style=\"font-size:13px;color:var(--muted)\">Your saved information is still on this device. Try again. If it happens again, view the error details and send them to support.</p><button class=\"btn btn-outline btn-sm\" onclick=\"showLastRuntimeErrorDetails()\">View error details</button></div>';
}
window.onerror = function(msg, url, line, col, err) { captureRuntimeError('javascript', msg, url, line, col, err); return false; };
window.addEventListener('unhandledrejection', function(e) {
  var reason = e.reason;
  // Background sync/auth requests can reject during startup without breaking the app.
  // Keep details for support, but don't present those as a fatal app startup error.
  captureRuntimeError('background-promise', reason && reason.message ? reason.message : String(reason || 'Unhandled promise rejection'), '', 0, 0, reason, false);
});
var _lastRenderedPg = null;
// ====== NOTIFICATIONS ======
function notifRowHTML(key, emoji, label, desc) {
  var n = D.notifications || {morning:false,evening:false,morningTime:'08:00',eveningTime:'20:00',craving:false,journal:false,breathe:false,cravingTime:'14:00',journalTime:'12:00',breatheTime:'10:00',buddyCheckin:false};
  var enabled = n[key] || false;
  var timeKey = key + 'Time';
  var timeVal = n[timeKey] || (key==='morning'?'08:00':key==='evening'?'20:00':key==='craving'?'14:00':key==='journal'?'12:00':key==='breathe'?'10:00':'12:00');
  return '<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;margin-top:4px"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:18px">'+emoji+'</span><div><div style="font-size:13px;font-weight:600">'+label+'</div><div style="font-size:11px;color:var(--muted)">'+desc+'</div></div></div><div style="display:flex;align-items:center;gap:8px"><input type="time" value="'+timeVal+'" onchange="D.notifications.'+timeKey+'=this.value;saveDataSilent()" style="width:auto;padding:4px 8px;font-size:12px;margin:0;border-radius:8px;border:1px solid var(--border)"><label style="position:relative;display:inline-block;width:44px;height:24px;cursor:pointer"><input type="checkbox" '+(enabled?'checked':'')+' onchange="D.notifications.'+key+'=this.checked;if(this.checked)requestNotif();saveDataSilent();var sw=this.nextSibling;sw.style.background=this.checked?\'var(--primary)\':\'var(--border)\';sw.firstChild.style.left=this.checked?\'23px\':\'3px\';if(this.checked){var p=notifPermissionStatus();if(p===\'denied\')showToast(\'Notifications blocked — allow them in browser site settings.\',\'warning\');else if(!("Notification" in window))showToast(\'Notifications not supported by this browser.\',\'warning\');}" style="opacity:0;width:0;height:0"><span style="position:absolute;inset:0;background:'+(enabled?'var(--primary)':'var(--border)')+';border-radius:12px;transition:.2s"><span style="position:absolute;top:3px;left:'+(enabled?'23':'3')+'px;width:18px;height:18px;border-radius:9px;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.15)"></span></span></label></div></div>';
}
function reminderNotifRowHTML() {
  var n = D.notifications || {};
  var enabled = n.reminderNotif !== false;
  return '<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;margin-top:4px"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:18px">&#9200;</span><div><div style="font-size:13px;font-weight:600">Reminders</div><div style="font-size:11px;color:var(--muted)">Get notified when a reminder is due</div></div></div><div style="display:flex;align-items:center;gap:8px"><label style="position:relative;display:inline-block;width:44px;height:24px;cursor:pointer"><input type="checkbox" '+(enabled?'checked':'')+' onchange="D.notifications.reminderNotif=this.checked;if(this.checked)requestNotif();saveDataSilent();var sw=this.nextSibling;sw.style.background=this.checked?\'var(--primary)\':\'var(--border)\';sw.firstChild.style.left=this.checked?\'23px\':\'3px\';if(this.checked){var p=notifPermissionStatus();if(p===\'denied\')showToast(\'Notifications blocked — allow them in browser site settings.\',\'warning\');else if(!("Notification" in window))showToast(\'Notifications not supported by this browser.\',\'warning\');}" style="opacity:0;width:0;height:0"><span style="position:absolute;inset:0;background:'+(enabled?'var(--primary)':'var(--border)')+';border-radius:12px;transition:.2s"><span style="position:absolute;top:3px;left:'+(enabled?'23':'3')+'px;width:18px;height:18px;border-radius:9px;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.15)"></span></span></label></div></div>';
}
function notifToggleHTML(key, emoji, label, desc) {
  var n = D.notifications || {morning:false,evening:false,morningTime:'08:00',eveningTime:'20:00',craving:false,journal:false,breathe:false,cravingTime:'14:00',journalTime:'12:00',breatheTime:'10:00',buddyCheckin:false};
  var enabled = n[key] || false;
  return '<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;margin-top:4px"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:18px">'+emoji+'</span><div><div style="font-size:13px;font-weight:600">'+label+'</div><div style="font-size:11px;color:var(--muted)">'+desc+'</div></div></div><label style="position:relative;display:inline-block;width:44px;height:24px;cursor:pointer"><input type="checkbox" '+(enabled?'checked':'')+' onchange="D.notifications.'+key+'=this.checked;if(this.checked)requestNotif();saveDataSilent();var sw=this.nextSibling;sw.style.background=this.checked?\'var(--primary)\':\'var(--border)\';sw.firstChild.style.left=this.checked?\'23px\':\'3px\';if(this.checked){var p=notifPermissionStatus();if(p===\'denied\')showToast(\'Notifications blocked — allow them in browser site settings.\',\'warning\');else if(!("Notification" in window))showToast(\'Notifications not supported by this browser.\',\'warning\');}" style="opacity:0;width:0;height:0"><span style="position:absolute;inset:0;background:'+(enabled?'var(--primary)':'var(--border)')+';border-radius:12px;transition:.2s"><span style="position:absolute;top:3px;left:'+(enabled?'23':'3')+'px;width:18px;height:18px;border-radius:9px;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.15)"></span></span></label></div>';
}
function pushToggleRowHTML() {
  var n = D.notifications || {};
  var enabled = n.push !== false;
  var perm = notifPermissionStatus();
  var permText = perm === 'granted' ? '\u2705 Browser notifications allowed' : perm === 'denied' ? '\u274C Notifications blocked by browser \u2014 allow in site settings (padlock icon)' : perm === 'unsupported' ? '\u26A0\uFE0F Notifications not supported' : '\u23F3 Your browser will ask when a notification is due';
  var toastOn = perm === 'granted' ? 'showToast(\'Push notifications enabled.\')' : perm === 'denied' ? 'showToast(\'Notifications blocked \u2014 allow them in browser site settings (padlock icon).\',\'warning\')' : perm === 'unsupported' ? 'showToast(\'Notifications not supported by this browser.\',\'warning\')' : 'showToast(\'Push toggle on \u2014 your browser will ask for permission now.\')';
  return '<div style="margin-bottom:4px;border-bottom:1px solid var(--border);padding-bottom:6px"><div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0"><div style="display:flex;align-items:center;gap:8px"><span style="font-size:18px">&#128276;</span><div><div style="font-size:13px;font-weight:600">Push Notifications</div><div style="font-size:11px;color:var(--muted)">Receive alerts on this device</div></div></div><label style="position:relative;display:inline-block;width:44px;height:24px;cursor:pointer"><input type="checkbox" '+(enabled?'checked':'')+' onchange="D.notifications.push=this.checked;if(this.checked)requestNotif();else unsubscribePush();saveDataSilent();var sw=this.nextSibling;sw.style.background=this.checked?\'var(--primary)\':\'var(--border)\';sw.firstChild.style.left=this.checked?\'23px\':\'3px\';'+(enabled?'showToast(\'Push notifications turned off.\')':toastOn)+'" style="opacity:0;width:0;height:0"><span style="position:absolute;inset:0;background:'+(enabled?'var(--primary)':'var(--border)')+';border-radius:12px;transition:.2s"><span style="position:absolute;top:3px;left:'+(enabled?'23':'3')+'px;width:18px;height:18px;border-radius:9px;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.15)"></span></span></label></div><div style="font-size:10px;color:var(--muted);padding-left:28px;margin-top:-2px">'+permText+'</div></div>';
}
function syncNativeReminders() {
  if (typeof Capacitor === 'undefined' || !Capacitor.isNativePlatform || !Capacitor.isNativePlatform()) return;
  if (!Capacitor.Plugins || !Capacitor.Plugins.LocalNotifications) return;
  var all = [];
  var n = D.notifications || {};
  var j = D.journal || [];
  var h = n.morning ? [n.morningTime || '08:00'] : [];
  var f = n.evening ? [n.eveningTime || '20:00'] : [];
  var c = n.craving ? [n.cravingTime || '14:00'] : [];
  var r = n.journal ? [n.journalTime || '12:00'] : [];
  var b = n.breathe ? [n.breatheTime || '10:00'] : [];
  var max = 64;
  pushNativeNotifs(all, h, '08:00', 'Re.Claim Morning', 'Day ' + (D.streak || 0) + ' forward \u2014 log your mood and set your intention.', 201, 'checkin');
  pushNativeNotifs(all, f, '20:00', 'Re.Claim Evening', 'Day ' + (D.streak || 0) + ' made \u2014 journal what happened today.', 202, 'journal');
  pushNativeNotifs(all, c, '14:00', 'Craving Check-In', 'Pause and check in with yourself \u2014 the urge is not you.', 203, 'craving');
  pushNativeNotifs(all, r, '12:00', 'Journal Prompt', 'Write one line about today \u2014 that counts.', 204, 'journal');
  pushNativeNotifs(all, b, '10:00', 'Breathe', 'Step outside the spiral \u2014 2 minutes of breathing.', 205, 'breathe');
  if (all.length > max) all = all.slice(0, max);
  Capacitor.Plugins.LocalNotifications.cancel({ notifications: all.map(function(x) { return { id: x.id }; }) }).catch(function() {});
  if (all.length) {
    Capacitor.Plugins.LocalNotifications.schedule({ notifications: all }).then(function() {
      Capacitor.Plugins.LocalNotifications.requestPermissions().catch(function() {});
    }).catch(function() {});
  }
}
function pushNativeNotifs(list, times, dflt, title, body, baseId, tag) {
  var seen = {};
  for (var i = 0; i < times.length && list.length < 64; i++) {
    var t = times[i] || dflt;
    var hm = t.split(':');
    if (hm.length !== 2) continue;
    var hour = parseInt(hm[0], 10), minute = parseInt(hm[1], 10);
    if (isNaN(hour) || isNaN(minute)) continue;
    var key = tag + ':' + t;
    if (seen[key]) continue;
    seen[key] = 1;
    list.push({
      id: baseId + i,
      title: title,
      body: body,
      schedule: { on: { hour: hour, minute: minute }, allowWhileIdle: true, repeats: true },
      sound: null,
      smallIcon: 'ic_launcher',
      data: { url: tag }
    });
  }
}
  function notifPermissionStatus() {
  if (typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) return 'granted';
  if ('Notification' in window) return Notification.permission;
  return 'unsupported';
}
function requestNotif() {
  if (typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) {
    if (Capacitor.Plugins && Capacitor.Plugins.LocalNotifications) {
      Capacitor.Plugins.LocalNotifications.requestPermissions().catch(function() {});
      syncNativeReminders();
    }
    return;
  }
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") { subscribePush(); return; }
  if (Notification.permission === "default") {
    Notification.requestPermission().then(function(perm) {
      if (perm === "granted") subscribePush();
    });
  }
}
function showToast(text, type) {
  type = type || 'info';
  var c = document.getElementById('toast-container');
  if (!c) return;
  while (c.children.length >= 3) { c.removeChild(c.firstChild); }
  var icons = {info:'&#128172;',success:'&#10004;',warning:'&#9888;',danger:'&#10060;'};
  var t = document.createElement('div');
  t.className = 'toast toast-' + type;
  var icon = document.createElement('span');
  icon.style.cssText = 'opacity:.6;margin-right:6px';
  icon.innerHTML = icons[type] || '&#128172;';
  t.appendChild(icon);
  var message = String(text == null ? '' : text).replace(/&#(\d+);/g, function(entity, code) {
    var point = Number(code);
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
  t.appendChild(document.createTextNode(message));
  c.appendChild(t);
  setTimeout(function() {
    t.className += ' toast-out';
    setTimeout(function() { if (t.parentNode) t.parentNode.removeChild(t); }, 260);
  }, 3200);
}
function swNotify(title, body, icon, tag) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    showToast(title + (body ? ' \u2014 ' + body : ''), 'info');
    return;
  }
  if (navigator.serviceWorker) {
    navigator.serviceWorker.ready.then(function(reg) {
      reg.showNotification(title, {body:body, icon:icon || 'icon-192.png', tag:tag || 'reclaim-notification'});
    }).catch(function() {
      try { new Notification(title, {body:body, icon:icon, tag:tag}); } catch(e) {}
    });
  } else {
    try { new Notification(title, {body:body, icon:icon, tag:tag}); } catch(e) {}
  }
}
function checkNotifications() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  var n = D.notifications || {morning:false,evening:false,morningTime:'08:00',eveningTime:'20:00',craving:false,journal:false,breathe:false,cravingTime:'14:00',journalTime:'12:00',breatheTime:'10:00',buddyCheckin:false};
  if (n.push === false) return;
  var now = new Date();
  var hm = String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  var hmNum = now.getHours() * 60 + now.getMinutes();
  var s = soberDays();
  var todayStr = now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  if (D._notifiedDate !== todayStr) {
    D._notifiedMorning = false; D._notifiedEvening = false; D._notifiedCraving = false; D._notifiedJournal = false; D._notifiedBreathe = false;
    D._notifiedDate = todayStr;
  }
  if (n.streakMilestone && s > 0 && s % 30 === 0 && D._notifiedMilestone !== todayStr) {
    swNotify('Milestone Reached', 'Day ' + s + '! Your consistency is shaping your world.', 'icon-192.png', 'reclaim-milestone');
    D._notifiedMilestone = todayStr; saveData();
  }
  function notifDue(key, timeStr) {
    if (!n[key]) return false;
    if (D['_notified'+key.charAt(0).toUpperCase()+key.slice(1)]) return false;
    var parts = timeStr.split(':');
    var targetMin = parseInt(parts[0])*60 + parseInt(parts[1]);
    var graceByKey = {morning:300, evening:180, craving:180, journal:240, breathe:180};
    var grace = graceByKey[key] !== undefined ? graceByKey[key] : 180;
    return hmNum >= targetMin && hmNum <= targetMin + grace;
  }
  if (notifDue('morning', n.morningTime)) {
    swNotify('Re.Claim Morning', s > 0 ? 'Day ' + s + '! Log your mood and set your intention.' : 'Log your mood and set your intention for today.', 'icon-192.png', 'reclaim-morning');
    D._notifiedMorning = true; saveData();
  }
  if (notifDue('evening', n.eveningTime)) {
    swNotify('Re.Claim Evening', s > 0 ? 'Day ' + s + ' made it! Journal what happened today.' : 'Journal what happened and how you feel today.', 'icon-192.png', 'reclaim-evening');
    D._notifiedEvening = true; saveData();
  }
  if (notifDue('craving', n.cravingTime)) {
    swNotify('Craving Check-In', 'Pause and Check in with yourself. Log any cravings or urges you\'re feeling.', 'icon-192.png', 'reclaim-craving');
    D._notifiedCraving = true; saveData();
  }
  if (notifDue('journal', n.journalTime)) {
    swNotify('Journal Prompt', 'Take 5 minutes to write about what\'s on your mind. You\'ve got this.', 'icon-192.png', 'reclaim-journal');
    D._notifiedJournal = true; saveData();
  }
  if (notifDue('breathe', n.breatheTime)) {
    swNotify('Time to Breathe', 'Take a 2-minute breathing exercise. Inhale calm, exhale stress.', 'icon-192.png', 'reclaim-breathe');
    D._notifiedBreathe = true; saveData();
  }
  // Buddy check-in reminder
  if (n.buddyCheckin && D.buddy && D.buddy.name && D._notifiedBuddyCheckin !== todayStr) {
    var acc = D.accountability || {};
    var buddyNextDue = acc.lastCheckin ? acc.lastCheckin + (acc.frequency || 1) * 86400000 : now - 1;
    if (now >= buddyNextDue) {
      swNotify('Partner check-in', 'Time to check in with ' + D.buddy.name + '! Reach out and stay connected.', 'icon-192.png', 'reclaim-buddy');
      D._notifiedBuddyCheckin = todayStr; saveData();
    }
  }
  // Presence reminder � nudge if no check-in (mood or journal) yet today
  if (n.checkinReminder && notifDue('checkinReminder', n.checkinReminderTime || '18:00')) {
    var hasJournalToday = (D.journal || []).some(function(j){ var jd = j.date || j.timestamp; if (typeof jd === 'number') jd = new Date(jd); return String(jd).indexOf(todayStr) === 0; });
    var hasMoodToday = (D.moods || []).some(function(mc){ return (mc.date || '').indexOf(todayStr) === 0 || (mc.timestamp && new Date(mc.timestamp).toISOString().indexOf(todayStr) === 0); });
    if (!hasJournalToday && !hasMoodToday) {
      swNotify('Presence Reminder', 'You haven\'t checked in yet today. Take one minute to log a mood or jot a line about your day.', 'icon-192.png', 'reclaim-presence');
      D._notifiedCheckinReminder = todayStr; saveData();
    }
  }
  // Check due reminders
  if (n.reminderNotif !== false && D.reminders) {
    for (var ri=0;ri<D.reminders.length;ri++) {
      var rr = D.reminders[ri];
      if (rr.notified) continue;
      var rDtStr = rr.date + (rr.time ? 'T'+rr.time : 'T23:59');
      if (new Date(rDtStr) <= now) {
        swNotify('Reminder: '+(rr.title||'Reminder'), rr.notes || 'You have a reminder due.', 'icon-192.png', 'reclaim-reminder-'+ri);
        rr.notified = true;
        saveData();
      }
    }
  }
  // Re-arm repeating reminders at day boundary
  if (hmNum >= 1 && hmNum < 4 && D.reminders) {
    D.reminders.forEach(function(rr){if(rr.repeat&&rr.repeat!=='none')rr.notified=false});
  }
}
setInterval(checkNotifications, 30000);
checkNotifications();

function showTeamBattle(data) {
  var existing = document.querySelector('.overlay');
  if (existing) existing.remove();
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.style.background = 'rgba(0,0,0,.6)';
  overlay.style.alignItems = 'flex-start';
  overlay.style.paddingTop = '30px';

  var mood = data && data.mood ? data.mood : 3;
  var win = data && data.win ? data.win : '';

  var teamMembers = [
    {id:'ta-heroguide',color:'#ffd700',label:'You',svg:
      '<svg class="heroguide-svg" viewBox="0 0 30 54"><ellipse cx="15" cy="52" rx="9" ry="1.5" fill="rgba(0,0,0,.1)"/><line x1="15" y1="30" x2="11" y2="39" stroke="#e8b88a" stroke-width="3" stroke-linecap="round"/><line x1="11" y1="39" x2="8" y2="51" stroke="#e8b88a" stroke-width="2.5" stroke-linecap="round"/><path d="M6 49 L11 49 L12 52 L5 52 Z" fill="#6d28d9"/><line x1="15" y1="30" x2="20" y2="38" stroke="#e8b88a" stroke-width="3" stroke-linecap="round"/><line x1="20" y1="38" x2="23" y2="51" stroke="#e8b88a" stroke-width="2.5" stroke-linecap="round"/><path d="M19 49 L24 49 L25 52 L18 52 Z" fill="#6d28d9"/><path d="M10.5 12 Q9 20 8 28 L8 44 Q8 48 9 49 L9 51 L21 51 L21 49 Q22 48 22 44 L22 28 Q21 20 19.5 12 Z" fill="#6d28d9" class="tb-body"/><line x1="15" y1="12" x2="15" y2="48" stroke="#ffd700" stroke-width="0.8"/><rect x="9" y="26" width="12" height="2.5" rx="1" fill="#ffd700"/><circle cx="15" cy="27.25" r="1.5" fill="#e11d48"/><g class="tb-arm-g" style="transform-origin:15px 17px"><path d="M15 17 L19 14" stroke="#e8b88a" stroke-width="3" stroke-linecap="round" fill="none"/><g transform="translate(19,14)"><use href="#star4" transform="scale(1.5)" fill="#e8b88a"/></g><g style="transform-origin:19px 14px"><line x1="19" y1="14" x2="21" y2="10" stroke="#e8b88a" stroke-width="2.5" stroke-linecap="round"/><g transform="translate(22,10)"><use href="#star4" transform="scale(1.8)" fill="#ffd700"/></g></g></g><ellipse cx="15" cy="8" rx="5.5" ry="5.5" fill="#e8b88a"/><path d="M9.5 5 Q9.5 2 12 1.5 Q15 1 18 1.5 Q20.5 2 20.5 5 Q20.5 3.5 17 3 Q15 2.8 13 3 Q9.5 3.5 9.5 5" fill="#8B4513"/><path d="M11.5 10 Q11 12.5 12 15 Q13.5 17 15 17 Q16.5 17 18 15 Q19 12.5 18.5 10 Z" fill="#8B4513"/><path d="M12 11 Q12.5 13 15 13.5 Q17.5 13 18 11" fill="#6B3410" opacity=".5"/><path d="M10.5 3 L11 0.5 L12.5 2 L15 0 L17.5 2 L19 0.5 L19.5 3 Z" fill="#ffd700" stroke="#b8860b" stroke-width="0.4"/><rect x="10.5" y="3" width="9" height="2" rx="0.5" fill="#ffd700" stroke="#b8860b" stroke-width="0.3"/><g transform="translate(13,2)"><use href="#star4" transform="scale(0.6)" fill="#e11d48"/></g><circle cx="15" cy="1.2" r="0.7" fill="#3b82f6"/><g transform="translate(17,2)"><use href="#star4" transform="scale(0.6)" fill="#22c55e"/></g><circle cx="12.5" cy="6.5" r=".8" fill="#222"/><circle cx="17.5" cy="6.5" r=".8" fill="#222"/></svg>'
    },
    {id:'ta-seer',color:'#4338ca',label:'Ally 2',svg:
      '<svg class="seer-svg" viewBox="0 0 30 54"><ellipse cx="15" cy="52" rx="9" ry="1.5" fill="rgba(0,0,0,.1)"/><line x1="15" y1="30" x2="10" y2="39" stroke="#4338ca" stroke-width="3" stroke-linecap="round"/><line x1="10" y1="39" x2="7" y2="51" stroke="#4338ca" stroke-width="2.5" stroke-linecap="round"/><path d="M5 49 L10 49 L11 52 L4 52 Z" fill="#1e1b4b"/><line x1="15" y1="30" x2="21" y2="38" stroke="#4338ca" stroke-width="3" stroke-linecap="round"/><line x1="21" y1="38" x2="24" y2="51" stroke="#4338ca" stroke-width="2.5" stroke-linecap="round"/><path d="M20 49 L25 49 L26 52 L19 52 Z" fill="#1e1b4b"/><path d="M10.5 12 Q10 15 10 28 L10 45 Q10 48 9 49 L9 51 L21 51 L21 49 Q20 48 20 45 L20 28 Q20 15 19.5 12 Z" fill="#4338ca" class="tb-body"/><rect x="10.5" y="26" width="9" height="2.5" rx="1" fill="#1e1b4b"/><rect x="14" y="26.3" width="2" height="1.9" rx=".3" fill="#fbbf24"/><g class="tb-arm-g" style="transform-origin:15px 17px"><path d="M15 17 L20 21" stroke="#4338ca" stroke-width="4.5" stroke-linecap="round" fill="none"/><g style="transform-origin:20px 21px"><ellipse cx="20.5" cy="21" rx="1.8" ry="1.5" fill="#f0d5b0"/><line x1="21" y1="22" x2="27" y2="10" stroke="#4a3728" stroke-width="2" stroke-linecap="round" class="tb-weapon"/><g transform="translate(27,9)"><use href="#star4" transform="scale(2.5)" fill="#a5b4fc"/></g><g transform="translate(27,9)"><use href="#star4" transform="scale(1)" fill="#e0e7ff"/></g><path d="M26 6.5 L27 4 L28 6.5 Z" fill="#fbbf24"/></g></g><ellipse cx="15" cy="7" rx="5.5" ry="5" fill="#f0d5b0"/><ellipse cx="15" cy="3.5" rx="7.5" ry="2" fill="#4338ca"/><path d="M9 3.5 L15 -2.5 L21 3.5 Z" fill="#4338ca"/><rect x="11" y="2.8" width="8" height="1.5" rx=".5" fill="#fbbf24"/><text x="15" y="1" font-size="2.5" fill="#fbbf24" text-anchor="middle">?</text><circle cx="12.5" cy="6" r=".8" fill="#333"/><circle cx="17.5" cy="6" r=".8" fill="#333"/><path d="M13 9 Q15 10.5 17 9" fill="none" stroke="#333" stroke-width=".6" stroke-linecap="round"/><path d="M12.5 9 L15 14 L17.5 9 Z" fill="#e0e0e0"/></svg>'
    },
    {id:'ta-guardian',color:'#be185d',label:'Ally 1',svg:
      '<svg class="erin-svg" viewBox="0 0 30 54"><ellipse cx="15" cy="52" rx="9" ry="1.5" fill="rgba(0,0,0,.1)"/><path d="M11 12 Q10 15 10.5 27 L19.5 27 Q20 15 19 12 Z" fill="#94a3b8" class="tb-body"/><path d="M11.5 13 Q11 15 11.5 25 L18.5 25 Q19 15 18.5 13 Z" fill="#be185d"/><path d="M10.5 25 L19.5 25 L19 33 L11 33 Z" fill="#9d174d"/><rect x="10.5" y="26.5" width="9" height="2" rx=".5" fill="#78350f"/><rect x="14" y="26.8" width="2" height="1.4" rx=".3" fill="#fbbf24"/><g class="tb-arm-g" style="transform-origin:15px 17px"><path d="M15 17 L9 19" stroke="#94a3b8" stroke-width="4.5" stroke-linecap="round" fill="none"/><g style="transform-origin:9px 19px"><path d="M9 19 L7 13" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round" fill="none"/><g transform="translate(6,12)"><use href="#star4" transform="scale(1.5)" fill="#f0d5b0"/></g><path d="M1 7 Q-1 12 1 17 L6 17 Q7 12 6 7 Z" fill="#be185d" stroke="#fbbf24" stroke-width=".5"/></g></g><g class="tb-rarm-g" style="transform-origin:15px 17px"><path d="M15 17 L21 19" stroke="#94a3b8" stroke-width="4.5" stroke-linecap="round" fill="none"/><g style="transform-origin:21px 19px"><path d="M21 19 L23 13" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round" fill="none"/><g transform="translate(24,12)"><use href="#star4" transform="scale(1.5)" fill="#f0d5b0"/></g><line x1="24" y1="12" x2="28" y2="-2" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round" class="tb-weapon"/></g></g><line x1="15" y1="30" x2="10" y2="39" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><line x1="10" y1="39" x2="7" y2="51" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><path d="M5 49 L10 49 L11 52 L4 52 Z" fill="#8B4513"/><line x1="15" y1="30" x2="21" y2="38" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><line x1="21" y1="38" x2="24" y2="51" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><path d="M20 49 L25 49 L26 52 L19 52 Z" fill="#8B4513"/><ellipse cx="15" cy="7" rx="5.5" ry="5" fill="#f0d5b0"/><path d="M9.5 5 Q9.5 1 15 1 Q20.5 1 20.5 5 Q20.5 3 17.5 2.2 Q15 1.8 12.5 2.2 Q9.5 3 9.5 5" fill="#be185d"/><path d="M10 3.5 Q12.5 1.5 15 3.5 Q17.5 1.5 20 3.5" fill="none" stroke="#fbbf24" stroke-width="1.2" stroke-linecap="round"/><circle cx="15" cy="2.5" r=".8" fill="#fbbf24"/><circle cx="12.5" cy="6" r=".8" fill="#333"/><circle cx="17.5" cy="6" r=".8" fill="#333"/><path d="M13 9.5 Q15 11 17 9.5" fill="none" stroke="#333" stroke-width=".6" stroke-linecap="round"/></svg>'
    }
  ];

  var monsterEmojis = ['&#128128;','&#9762;&#65039;','&#128123;','&#9760;&#65039;','&#128169;'];

  overlay.innerHTML =
    '<div class="overlay-content" style="background:linear-gradient(135deg,#0f0f1a 0%,#1a0a2e 100%);border:2px solid rgba(255,255,255,.1);padding:10px;overflow:hidden;text-align:center;max-width:520px">' +
    '<div style="font-size:12px;font-weight:700;color:#fff;margin-bottom:2px;text-shadow:0 1px 4px rgba(0,0,0,.5)">&#9889; TEAM RECLAIM VS THE DARKNESS</div>' +
    '<div style="font-size:10px;color:rgba(255,255,255,.4);margin-bottom:6px">Each check-in powers the fight</div>' +
    '<div class="tb-ring" style="position:relative;height:140px;background:radial-gradient(ellipse at center,rgba(30,20,60,.8) 0%,rgba(10,5,20,.9) 100%);border-radius:14px;overflow:hidden;margin:0 auto 6px">' +
      // Team on left
      '<div id="tb-team" style="position:absolute;left:6%;bottom:10px;display:flex;gap:4px;align-items:flex-end;z-index:3">';
  for (var ti=0;ti<teamMembers.length;ti++) {
    var tm = teamMembers[ti];
    overlay.innerHTML += '<div id="'+tm.id+'" style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 0 6px '+tm.color.replace('#','')+'88)">' +
      tm.svg +
      '</div>';
  }
  overlay.innerHTML +=
      '</div>' +
      // Enemy area
      '<div id="tb-enemies" style="position:absolute;right:5%;top:20px;z-index:2">' +
        '<div class="tb-monster" id="tb-monster-0" style="font-size:38px;position:absolute;top:10px;right:20px;opacity:0">'+monsterEmojis[0]+'</div>' +
        '<div class="tb-monster" id="tb-monster-1" style="font-size:32px;position:absolute;top:40px;right:60px;opacity:0">'+monsterEmojis[1]+'</div>' +
        '<div class="tb-monster" id="tb-monster-2" style="font-size:36px;position:absolute;top:0;right:80px;opacity:0">'+monsterEmojis[2]+'</div>' +
      '</div>' +
      // Flash overlay
      '<div id="tb-flash" style="position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:5"></div>' +
      // Gun blast
      '<div id="tb-blast" style="position:absolute;top:52px;left:125px;font-size:24px;opacity:0;z-index:4;pointer-events:none">&#9889;</div>' +
      // Status text
      '<div id="tb-status" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:13px;font-weight:700;color:#fff;text-shadow:0 0 20px rgba(255,215,0,.5);opacity:0;z-index:6;pointer-events:none;text-align:center"></div>' +
    '</div>' +
    '<div style="display:flex;gap:6px;justify-content:center;margin-top:2px">' +
    '<button class="btn btn-outline btn-sm" onclick="this.closest(\'.overlay\').remove()" style="font-size:11px;color:#fff;border-color:rgba(255,255,255,.3)">Close</button>' +
    '</div>' +
    '</div>';

  document.body.appendChild(overlay);

  var timers = [];
  function ct() { timers.forEach(function(t){clearTimeout(t)}); timers = []; }

  // Get elements
  var A = document.getElementById('ta-heroguide');
  var P = document.getElementById('ta-seer');
  var E = document.getElementById('ta-guardian');
  var m0 = document.getElementById('tb-monster-0');
  var m1 = document.getElementById('tb-monster-1');
  var m2 = document.getElementById('tb-monster-2');
  var flash = document.getElementById('tb-flash');
  var blast = document.getElementById('tb-blast');
  var status = document.getElementById('tb-status');

  // Phase 1 (500ms): Monsters appear
  timers.push(setTimeout(function(){
    if (m0) { m0.style.animation = 'monsterApproach 2.5s ease forwards'; m0.style.opacity = '1'; }
    if (m1) { m1.style.animation = 'monsterApproach 2.8s ease forwards 0.3s'; m1.style.opacity = '1'; }
    if (m2) { m2.style.animation = 'monsterApproach 3s ease forwards 0.6s'; m2.style.opacity = '1'; }
    if (status) { status.textContent = '&#9760;&#65039; The darkness approaches...'; status.style.opacity = '1'; setTimeout(function(){ if(status) status.style.opacity = '0'; }, 1800); }
  }, 500));

  // Phase 2 (2500ms): You step forward and punch
  timers.push(setTimeout(function(){
    if (A) { A.style.animation = 'battleHeroGuide .7s ease'; A.classList.add('fight'); setTimeout(function(){if(A)A.classList.remove('fight');},600); }
    if (m0) { m0.style.animation = 'monsterHit .6s ease forwards'; }
    if (flash) { flash.style.animation = 'battleFlash .4s ease'; }
    if (status) { status.textContent = '&#128170; PUNCH!'; status.style.opacity = '1'; setTimeout(function(){ if(status) status.style.opacity = '0'; }, 1200); }
  }, 2500));

  // Phase 3 (3800ms): Ally 1 attacks
  timers.push(setTimeout(function(){
    if (E) { E.style.animation = 'battleErin .5s ease'; E.classList.add('fight'); setTimeout(function(){if(E)E.classList.remove('fight');},400); }
    if (blast) { blast.style.animation = 'gunBlast .4s ease forwards'; blast.style.opacity = '1'; setTimeout(function(){ if(blast) { blast.style.animation = 'none'; blast.style.opacity = '0'; } }, 400); }
    if (m1) { m1.style.animation = 'monsterHit .5s ease forwards'; }
    if (flash) { flash.style.animation = 'battleFlash .3s ease'; }
    if (status) { status.textContent = '&#9876; STRIKE!'; status.style.opacity = '1';  setTimeout(function(){ if(status) status.style.opacity = '0'; }, 1200); }
  }, 3800));

  // Phase 4 (5000ms): Ally 2 smashes
  timers.push(setTimeout(function(){
    if (P) { P.style.animation = 'battleSeer .6s ease'; P.classList.add('fight'); setTimeout(function(){if(P)P.classList.remove('fight');},500); }
    if (m2) { m2.style.animation = 'monsterHit .5s ease forwards'; }
    if (flash) { flash.style.animation = 'battleFlash .4s ease'; }
    if (status) { status.textContent = '&#127928; CRUSH!'; status.style.opacity = '1'; setTimeout(function(){ if(status) status.style.opacity = '0'; }, 1200); }
  }, 5000));

  // Phase 5 (6500ms): Victory
  timers.push(setTimeout(function(){
    if (status) {
      var winText = win ? '&#127775; "' + win.substring(0,50) + (win.length > 50 ? '...' : '') + '"' : '';
      status.innerHTML = '&#x265B; VICTORY! Darkness defeated. ' + winText;
      status.style.opacity = '1';
      status.style.fontSize = '14px';
    }
    if (A) { A.style.animation = 'battleVictory .6s ease 3'; A.classList.add('victory'); }
    if (P) { P.style.animation = 'battleVictory .6s ease 3'; P.classList.add('victory'); }
    if (E) { E.style.animation = 'battleVictory .6s ease 3'; E.classList.add('victory'); }
  }, 6500));

  // Cleanup after 10 seconds
  timers.push(setTimeout(function(){
    if (status) { status.style.opacity = '0'; }
  }, 10000));

  overlay.addEventListener('click', function(e) {
    if (e.target === overlay) { ct(); overlay.remove(); }
  });
}

function partyConfetti() {
  var overlay = document.querySelector('.overlay-content');
  if (!overlay) return;
  var canvas = document.createElement('div');
  canvas.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:10;overflow:hidden';
  overlay.style.position = 'relative';
  overlay.appendChild(canvas);
  var colors = ['#ff6b35','#f7931e','#34d399','#7ba05b','#4a8a63','#f472b6','#fbbf24','#ffd700'];
  for (var i=0;i<50;i++) {
    (function(){
      var c = document.createElement('div');
      c.style.cssText = 'position:absolute;width:'+(5+Math.random()*6)+'px;height:'+(5+Math.random()*6)+'px;background:'+colors[Math.floor(Math.random()*colors.length)]+';border-radius:'+(Math.random()>.5?'50%':'2px')+';left:'+(Math.random()*100)+'%;top:-10px;opacity:'+(.7+Math.random()*.3);
      canvas.appendChild(c);
      var x = parseFloat(c.style.left);
      var rot = Math.random()*720;
      var dur = 1200+Math.random()*1800;
      var start = Date.now();
      function anim() {
        var p = Math.min(1,(Date.now()-start)/dur);
        c.style.top = (p*120-10)+'px';
        c.style.left = (x + Math.sin(p*8)*12)+'px';
        c.style.transform = 'rotate('+(rot*p)+'deg)';
        c.style.opacity = Math.max(0,1-p*1.2);
        if (p<1) requestAnimationFrame(anim); else c.remove();
      }
      requestAnimationFrame(anim);
    })();
  }
}

function showMilestoneParty(days) {
  if (D.lastMilestoneShown === days) return;
  D.lastMilestoneShown = days;
  saveData();
  setTimeout(kingdomFlourish, 300);
  var existing = document.querySelector('.overlay');
  if (existing) existing.remove();
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.style.background = 'rgba(0,0,0,.65)';
  var teamMembers = [
    {id:'mp-heroguide',color:'#ffd700',svg:'<svg viewBox="0 0 30 54"><ellipse cx="15" cy="52" rx="9" ry="1.5" fill="rgba(0,0,0,.1)"/><line x1="15" y1="30" x2="11" y2="39" stroke="#e8b88a" stroke-width="3" stroke-linecap="round"/><line x1="11" y1="39" x2="8" y2="51" stroke="#e8b88a" stroke-width="2.5" stroke-linecap="round"/><path d="M6 49 L11 49 L12 52 L5 52 Z" fill="#6d28d9"/><line x1="15" y1="30" x2="20" y2="38" stroke="#e8b88a" stroke-width="3" stroke-linecap="round"/><line x1="20" y1="38" x2="23" y2="51" stroke="#e8b88a" stroke-width="2.5" stroke-linecap="round"/><path d="M19 49 L24 49 L25 52 L18 52 Z" fill="#6d28d9"/><path d="M10.5 12 Q9 20 8 28 L8 44 Q8 48 9 49 L9 51 L21 51 L21 49 Q22 48 22 44 L22 28 Q21 20 19.5 12 Z" fill="#6d28d9" class="tb-body"/><line x1="15" y1="12" x2="15" y2="48" stroke="#ffd700" stroke-width="0.8"/><rect x="9" y="26" width="12" height="2.5" rx="1" fill="#ffd700"/><circle cx="15" cy="27.25" r="1.5" fill="#e11d48"/><g class="tb-arm-g" style="transform-origin:15px 17px"><path d="M15 17 L19 14" stroke="#e8b88a" stroke-width="3" stroke-linecap="round" fill="none"/><g transform="translate(19,14)"><use href="#star4" transform="scale(1.5)" fill="#e8b88a"/></g><g style="transform-origin:19px 14px"><line x1="19" y1="14" x2="21" y2="10" stroke="#e8b88a" stroke-width="2.5" stroke-linecap="round"/><g transform="translate(22,10)"><use href="#star4" transform="scale(1.8)" fill="#ffd700"/></g></g></g><ellipse cx="15" cy="8" rx="5.5" ry="5.5" fill="#e8b88a"/><path d="M9.5 5 Q9.5 2 12 1.5 Q15 1 18 1.5 Q20.5 2 20.5 5 Q20.5 3.5 17 3 Q15 2.8 13 3 Q9.5 3.5 9.5 5" fill="#8B4513"/><path d="M11.5 10 Q11 12.5 12 15 Q13.5 17 15 17 Q16.5 17 18 15 Q19 12.5 18.5 10 Z" fill="#8B4513"/><path d="M12 11 Q12.5 13 15 13.5 Q17.5 13 18 11" fill="#6B3410" opacity=".5"/><path d="M10.5 3 L11 0.5 L12.5 2 L15 0 L17.5 2 L19 0.5 L19.5 3 Z" fill="#ffd700" stroke="#b8860b" stroke-width="0.4"/><rect x="10.5" y="3" width="9" height="2" rx="0.5" fill="#ffd700" stroke="#b8860b" stroke-width="0.3"/><g transform="translate(13,2)"><use href="#star4" transform="scale(0.6)" fill="#e11d48"/></g><circle cx="15" cy="1.2" r="0.7" fill="#3b82f6"/><g transform="translate(17,2)"><use href="#star4" transform="scale(0.6)" fill="#22c55e"/></g><circle cx="12.5" cy="6.5" r=".8" fill="#222"/><circle cx="17.5" cy="6.5" r=".8" fill="#222"/></svg>'},
    {id:'mp-seer',color:'#4338ca',svg:'<svg viewBox="0 0 30 54"><ellipse cx="15" cy="52" rx="9" ry="1.5" fill="rgba(0,0,0,.1)"/><line x1="15" y1="30" x2="10" y2="39" stroke="#4338ca" stroke-width="3" stroke-linecap="round"/><line x1="10" y1="39" x2="7" y2="51" stroke="#4338ca" stroke-width="2.5" stroke-linecap="round"/><path d="M5 49 L10 49 L11 52 L4 52 Z" fill="#1e1b4b"/><line x1="15" y1="30" x2="21" y2="38" stroke="#4338ca" stroke-width="3" stroke-linecap="round"/><line x1="21" y1="38" x2="24" y2="51" stroke="#4338ca" stroke-width="2.5" stroke-linecap="round"/><path d="M20 49 L25 49 L26 52 L19 52 Z" fill="#1e1b4b"/><path d="M10.5 12 Q10 15 10 28 L10 45 Q10 48 9 49 L9 51 L21 51 L21 49 Q20 48 20 45 L20 28 Q20 15 19.5 12 Z" fill="#4338ca" class="tb-body"/><rect x="10.5" y="26" width="9" height="2.5" rx="1" fill="#1e1b4b"/><rect x="14" y="26.3" width="2" height="1.9" rx=".3" fill="#fbbf24"/><g class="tb-arm-g" style="transform-origin:15px 17px"><path d="M15 17 L20 21" stroke="#4338ca" stroke-width="4.5" stroke-linecap="round" fill="none"/><g style="transform-origin:20px 21px"><ellipse cx="20.5" cy="21" rx="1.8" ry="1.5" fill="#f0d5b0"/><line x1="21.5" y1="21.5" x2="28" y2="12" stroke="#8B4513" stroke-width="2.5" stroke-linecap="round" class="tb-weapon"/><ellipse cx="28" cy="11" rx="2.5" ry="2" fill="#6366f1"/><ellipse cx="27.5" cy="10.5" rx="1" ry=".8" fill="#a5b4fc"/></g></g><ellipse cx="15" cy="7" rx="5.5" ry="5" fill="#f0d5b0"/><ellipse cx="15" cy="3.5" rx="7.5" ry="2" fill="#4338ca"/><path d="M9 3.5 L15 -2.5 L21 3.5 Z" fill="#4338ca"/><rect x="11" y="2.8" width="8" height="1.5" rx=".5" fill="#fbbf24"/><text x="15" y="1" font-size="2.5" fill="#fbbf24" text-anchor="middle">?</text><circle cx="12.5" cy="6" r=".8" fill="#333"/><circle cx="17.5" cy="6" r=".8" fill="#333"/><path d="M13 9 Q15 10.5 17 9" fill="none" stroke="#333" stroke-width=".6" stroke-linecap="round"/><path d="M12.5 9 L15 14 L17.5 9 Z" fill="#e0e0e0"/></svg>'},
    {id:'mp-guardian',color:'#be185d',svg:'<svg viewBox="0 0 30 54"><ellipse cx="15" cy="52" rx="9" ry="1.5" fill="rgba(0,0,0,.1)"/><path d="M11 12 Q10 15 10.5 27 L19.5 27 Q20 15 19 12 Z" fill="#94a3b8" class="tb-body"/><path d="M11.5 13 Q11 15 11.5 25 L18.5 25 Q19 15 18.5 13 Z" fill="#be185d"/><path d="M10.5 25 L19.5 25 L19 33 L11 33 Z" fill="#9d174d"/><rect x="10.5" y="26.5" width="9" height="2" rx=".5" fill="#78350f"/><rect x="14" y="26.8" width="2" height="1.4" rx=".3" fill="#fbbf24"/><g class="tb-arm-g" style="transform-origin:15px 17px"><path d="M15 17 L9 19" stroke="#94a3b8" stroke-width="4.5" stroke-linecap="round" fill="none"/><g style="transform-origin:9px 19px"><path d="M9 19 L7 13" stroke="#94a3b8" stroke-width="3.5" stroke-linecap="round" fill="none"/><g transform="translate(6,12)"><use href="#star4" transform="scale(1.5)" fill="#f0d5b0"/></g><path d="M1 7 Q-1 12 1 17 L6 17 Q7 12 6 7 Z" fill="#be185d" stroke="#fbbf24" stroke-width=".5"/></g></g><line x1="15" y1="30" x2="10" y2="39" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><line x1="10" y1="39" x2="7" y2="51" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><path d="M5 49 L10 49 L11 52 L4 52 Z" fill="#8B4513"/><line x1="15" y1="30" x2="21" y2="38" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><line x1="21" y1="38" x2="24" y2="51" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><path d="M20 49 L25 49 L26 52 L19 52 Z" fill="#8B4513"/><ellipse cx="15" cy="7" rx="5.5" ry="5" fill="#f0d5b0"/><path d="M9.5 5 Q9.5 1 15 1 Q20.5 1 20.5 5 Q20.5 3 17.5 2.2 Q15 1.8 12.5 2.2 Q9.5 3 9.5 5" fill="#be185d"/><path d="M10 3.5 Q12.5 1.5 15 3.5 Q17.5 1.5 20 3.5" fill="none" stroke="#fbbf24" stroke-width="1.2" stroke-linecap="round"/><circle cx="15" cy="2.5" r=".8" fill="#fbbf24"/><circle cx="12.5" cy="6" r=".8" fill="#333"/><circle cx="17.5" cy="6" r=".8" fill="#333"/><path d="M13 9.5 Q15 11 17 9.5" fill="none" stroke="#333" stroke-width=".6" stroke-linecap="round"/></svg>'}
  ];
  var label = days + ' Day' + (days !== 1 ? 's' : '') + ' Sober';
  var subtitle = days >= 365 ? 'ONE YEAR! Incredible!' : days >= 90 ? 'Quarter of a year - massive!' : days >= 30 ? 'One month strong!' : days >= 7 ? 'One week down!' : 'Amazing start!';
  var emojis = ['⭐','✨','🎉','🎊','🌟','🌈','🎈','✨','⭐','🎊'];
  overlay.innerHTML =
    '<div class="overlay-content" style="background:linear-gradient(135deg,#0f0f1a 0%,#1a0a2e 100%);border:2px solid rgba(255,215,0,.3);padding:14px;overflow:hidden;text-align:center;max-width:460px">' +
    '<div style="font-size:13px;font-weight:700;color:#ffd700;margin-bottom:2px;text-shadow:0 0 20px rgba(255,215,0,.4)">?? ' + label + '! ??</div>' +
    '<div style="font-size:11px;color:rgba(255,255,255,.5);margin-bottom:6px">' + subtitle + '</div>' +
    '<div class="mp-stage" style="position:relative;height:140px;background:radial-gradient(ellipse at center,rgba(30,20,60,.8) 0%,rgba(10,5,20,.9) 100%);border-radius:14px;overflow:hidden;margin:0 auto 6px">' +
      // Party emoji decorations
      '<div id="mp-decor" style="position:absolute;inset:0;z-index:1;pointer-events:none">';
  for (var ei=0;ei<12;ei++) {
    var em = emojis[ei % emojis.length];
    var xPos = 4 + Math.random() * 92;
    var delay = Math.random() * 3;
    overlay.innerHTML += '<div style="position:absolute;top:-20px;left:' + xPos + '%;font-size:' + (14 + Math.floor(Math.random() * 14)) + 'px;opacity:0;animation:partyFloat 3s ease ' + delay + 's infinite">' + em + '</div>';
  }
  overlay.innerHTML +=
      '</div>' +
      // Characters
      '<div id="mp-team" style="position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;gap:10px;align-items:flex-end;z-index:3">';
  for (var ti=0;ti<teamMembers.length;ti++) {
    var tm = teamMembers[ti];
    var bounceDelay = (ti * 0.15).toFixed(2);
    overlay.innerHTML += '<div id="'+tm.id+'" style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 0 8px '+tm.color.replace('#','')+'88);animation:partyBounce .5s ease ' + bounceDelay + 's infinite">' +
      tm.svg +
      '</div>';
  }
  overlay.innerHTML +=
      '</div>' +
      // Pulsing glow
      '<div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:180px;height:40px;background:radial-gradient(ellipse,rgba(255,215,0,.15) 0%,transparent 70%);z-index:1;pointer-events:none;animation:partyPulse 2s ease infinite"></div>' +
    '</div>' +
    '<div style="display:flex;flex-direction:column;gap:4px;align-items:center;margin-top:2px">' +
    '<div id="mp-quote" style="font-size:11px;color:rgba(255,255,255,.6);font-style:italic;max-width:360px;line-height:1.4">You are doing something incredibly hard, and you are doing it beautifully.</div>' +
    '<div style="display:flex;gap:6px;margin-top:2px">' +
    '<button class="btn btn-primary btn-sm" onclick="partyConfetti();this.style.display=\'none\'" style="font-size:11px">&#x269C; Confetti</button>' +
    '<button class="btn btn-outline btn-sm" onclick="this.closest(\'.overlay\').remove()" style="font-size:11px;color:#fff;border-color:rgba(255,255,255,.3)">Close</button>' +
    '</div></div></div>';
  document.body.appendChild(overlay);
  // Play celebrations
  setTimeout(function(){
    var A = document.getElementById('mp-heroguide');
    var P = document.getElementById('mp-seer');
    var E = document.getElementById('mp-guardian');
    if (A) { A.style.animation = 'partyHeroGuide .6s ease 3'; A.classList.add('celebrate'); setTimeout(function(){if(A)A.classList.remove('celebrate');},1800); }
    if (P) { P.style.animation = 'partySeer .6s ease 3'; P.classList.add('celebrate'); setTimeout(function(){if(P)P.classList.remove('celebrate');},1800); }
    if (E) { E.style.animation = 'partyErin .6s ease 3'; E.classList.add('celebrate'); setTimeout(function(){if(E)E.classList.remove('celebrate');},1800); }
  }, 300);
  setTimeout(function(){
    if (A) { A.style.animation = 'partyHeroGuide .5s ease infinite'; }
    if (P) { P.style.animation = 'partySeer .55s ease infinite'; }
    if (E) { E.style.animation = 'partyErin .5s ease infinite'; }
  }, 2400);
}

// ====== SERVICE WORKER - FORCE UNREGISTER ======
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(function(regs) {
    regs.forEach(function(reg) { reg.unregister(); });
  });
}

// ====== CLIENT-SIDE ENCRYPTION (AES-256-GCM) ======
var ENC_KEY = null;
var ENC_CACHE = {};
function isEncryptionEnabled() { return D.encryption && D.encryption.enabled && D.encryption.salt && D.encryption.keyCheck; }
function deriveEncryptionKey(passphrase, salt) {
  var enc = new TextEncoder();
  return crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']).then(function(key) {
    return crypto.subtle.deriveKey({name:'PBKDF2', salt:salt, iterations:600000, hash:'SHA-256'}, key, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
  });
}
function encryptText(plaintext, key) {
  var iv = crypto.getRandomValues(new Uint8Array(12));
  return crypto.subtle.encrypt({name:'AES-GCM', iv:iv}, key, new TextEncoder().encode(plaintext)).then(function(ciphertext) {
    var ct = new Uint8Array(ciphertext);
    var ivStr = '', ctStr = '';
    for (var i=0;i<iv.length;i++) ivStr += String.fromCharCode(iv[i]);
    for (var i=0;i<ct.length;i++) ctStr += String.fromCharCode(ct[i]);
    return {enc:true, iv:btoa(ivStr), data:btoa(ctStr)};
  });
}
function decryptText(encrypted, key) {
  if (!encrypted || !encrypted.enc) return Promise.resolve(encrypted);
  var iv = new Uint8Array(atob(encrypted.iv).split('').map(function(c){return c.charCodeAt(0)}));
  var ct = new Uint8Array(atob(encrypted.data).split('').map(function(c){return c.charCodeAt(0)}));
  return crypto.subtle.decrypt({name:'AES-GCM', iv:iv}, key, ct).then(function(plain) {
    return new TextDecoder().decode(plain);
  });
}
function encryptAllEntries(key) {
  var jobs = [];
  D.journal.forEach(function(entry, i) {
    var e = D.journal[i];
    if (e.text && typeof e.text === 'string') {
      jobs.push(encryptText(e.text, key).then(function(enc) { e.text = enc; }));
    }
    if (e.reflections && e.reflections.length > 0) {
      e.reflections.forEach(function(r) {
        if (r.a && typeof r.a === 'string') {
          jobs.push(encryptText(r.a, key).then(function(enc) { r.a = enc; }));
        }
      });
    }
  });
  return Promise.all(jobs);
}
function decryptAllEntries() {
  ENC_CACHE = {};
  if (!ENC_KEY || !isEncryptionEnabled()) return Promise.resolve();
  var jobs = [];
  D.journal.forEach(function(entry, i) {
    var e = D.journal[i];
    if (e.text && typeof e.text === 'object' && e.text.enc) {
      jobs.push(decryptText(e.text, ENC_KEY).then(function(text) { ENC_CACHE[e.text.data] = text; }));
    } else if (e.text && typeof e.text === 'string') {
      ENC_CACHE[i+'s'] = e.text;
    }
    if (e.reflections && e.reflections.length > 0) {
      e.reflections.forEach(function(r) {
        if (r.a && typeof r.a === 'object' && r.a.enc) {
          jobs.push(decryptText(r.a, ENC_KEY).then(function(text) { ENC_CACHE[r.a.data] = text; }));
        }
      });
    }
  });
  return Promise.all(jobs);
}
function transformJournalText(key, decrypt) {
  var jobs = [];
  (D.journal || []).forEach(function(entry) {
    if (!entry) return;
    if (decrypt && entry.text && typeof entry.text === 'object' && entry.text.enc) {
      jobs.push(decryptText(entry.text, key).then(function(value) { entry.text = value; }));
    } else if (!decrypt && typeof entry.text === 'string' && entry.text) {
      jobs.push(encryptText(entry.text, key).then(function(value) { entry.text = value; }));
    }
    (entry.reflections || []).forEach(function(reflection) {
      if (!reflection || !reflection.a) return;
      if (decrypt && typeof reflection.a === 'object' && reflection.a.enc) {
        jobs.push(decryptText(reflection.a, key).then(function(value) { reflection.a = value; }));
      } else if (!decrypt && typeof reflection.a === 'string') {
        jobs.push(encryptText(reflection.a, key).then(function(value) { reflection.a = value; }));
      }
    });
  });
  return Promise.all(jobs);
}
function restoreJournalEncryptionState(snapshot, key) {
  D.journal = snapshot.journal;
  D.encryption = snapshot.encryption;
  ENC_KEY = key;
  ENC_CACHE = {};
  saveData();
  return decryptAllEntries();
}
function getEntryText(entry) {
  if (!entry || !entry.text) return '';
  if (typeof entry.text === 'string') return entry.text;
  if (entry.text && entry.text.enc && ENC_CACHE[entry.text.data]) return ENC_CACHE[entry.text.data];
  if (entry.text && entry.text.enc) return '[Encrypted]';
  return entry.text;
}
function setupEncryption(passphrase) {
  if (!passphrase || passphrase.length < 4) { alert('Passphrase must be at least 4 characters.'); return Promise.reject(); }
  var salt = crypto.getRandomValues(new Uint8Array(16));
  return deriveEncryptionKey(passphrase, salt).then(function(key) {
    return encryptText('ENCRYPTION_KEY_CHECK_v1', key).then(function(enc) {
      D.encryption = { enabled: true, salt: btoa(String.fromCharCode.apply(null, salt)), keyCheck: enc };
      ENC_KEY = key;
      return encryptAllEntries(key);
    });
  }).then(function() { saveData(); if (typeof syncToFirestore === 'function') syncToFirestore(); return decryptAllEntries(); });
}
function verifyEncryptionPassphrase(passphrase) {
  if (!isEncryptionEnabled()) return Promise.reject('Encryption not enabled');
  var salt = new Uint8Array(atob(D.encryption.salt).split('').map(function(c){return c.charCodeAt(0)}));
  return deriveEncryptionKey(passphrase, salt).then(function(key) {
    return decryptText(D.encryption.keyCheck, key).then(function(text) {
      if (text === 'ENCRYPTION_KEY_CHECK_v1') { ENC_KEY = key; return decryptAllEntries(); }
      throw new Error('Wrong passphrase');
    });
  });
}
function unlockEncryption(passphrase) {
  return verifyEncryptionPassphrase(passphrase);
}
function changeEncryptionPassphrase(oldPass, newPass) {
  if (!isEncryptionEnabled() || !ENC_KEY) return Promise.reject('Not unlocked');
  var oldKey = ENC_KEY;
  var snapshot = JSON.parse(JSON.stringify({journal:D.journal, encryption:D.encryption}));
  return (oldPass ? verifyEncryptionPassphrase(oldPass) : Promise.resolve()).then(function() {
    return transformJournalText(oldKey, true);
  }).then(function() {
    D.encryption = { enabled: false, salt: null, keyCheck: null };
    ENC_KEY = null;
    return setupEncryption(newPass);
  }).catch(function(error) {
    return restoreJournalEncryptionState(snapshot, oldKey).then(function() { throw error; });
  });
}
function disableEncryption() {
  if (!isEncryptionEnabled()) return Promise.resolve();
  if (!ENC_KEY) { alert('Unlock encryption first.'); return Promise.reject(); }
  var oldKey = ENC_KEY;
  var snapshot = JSON.parse(JSON.stringify({journal:D.journal, encryption:D.encryption}));
  return transformJournalText(oldKey, true).then(function() {
    D.encryption = { enabled: false, salt: null, keyCheck: null };
    ENC_KEY = null; ENC_CACHE = {};
    saveData();
    if (typeof syncToFirestore === 'function') syncToFirestore();
  }).catch(function(error) {
    return restoreJournalEncryptionState(snapshot, oldKey).then(function() { throw error; });
  });
}

var ENC_UNLOCK_CALLBACK = null;
function promptEncryptionPassphrase(callback) {
  ENC_UNLOCK_CALLBACK = callback || null;
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = '<div class="overlay-content" style="text-align:center"><h3 style="font-size:18px;font-weight:700;margin-bottom:12px">&#128274; '+t('Unlock Encryption')+'</h3><p style="font-size:13px;color:var(--muted);margin-bottom:16px">'+t('Enter your encryption passphrase to access journal entries.')+'</p><input type="password" id="enc-unlock-input" placeholder="'+t('Encryption passphrase')+'" style="font-size:16px;text-align:center;margin-bottom:12px;letter-spacing:2px"><div style="color:var(--danger);font-size:12px;margin-bottom:8px;display:none" id="enc-unlock-error">'+t('Wrong passphrase. Try again.')+'</div><button class="btn btn-primary" id="enc-unlock-btn" onclick="doUnlockEncryption(this)">'+t('Unseal')+'</button><button class="btn btn-outline" onclick="this.closest(\'.overlay\').remove();ENC_UNLOCK_CALLBACK=null" style="margin-top:6px">'+t('Cancel')+'</button></div>';
  document.body.appendChild(overlay);
  setTimeout(function(){var inp=document.getElementById('enc-unlock-input');if(inp)inp.focus()},100);
}
function doUnlockEncryption(btn) {
  var p = document.getElementById('enc-unlock-input');
  var e = document.getElementById('enc-unlock-error');
  if (!p || !p.value.trim()) { alert('Enter your passphrase.'); return; }
  p.disabled = true; btn.disabled = true;
  unlockEncryption(p.value.trim()).then(function() {
    p.disabled = false; btn.disabled = false;
    var cb = ENC_UNLOCK_CALLBACK; ENC_UNLOCK_CALLBACK = null;
    btn.closest('.overlay').remove();
    render();
    if (typeof cb === 'function') cb();
  }).catch(function() {
    p.disabled = false; btn.disabled = false;
    e.style.display = 'block'; p.value = ''; p.focus();
  });
}

// Fresh device: the cloud copy is sealed, so resume decryption after the passphrase unlock.
function promptSealedCloudUnlock() {
  promptEncryptionPassphrase(function(){
    var resume = _sealedCloudResume; _sealedCloudResume = null;
    if (resume) resume();
  });
}

// ====== RENDER & NAV ======
var MORE_SUB_PAGES = ['journal','calendar','reports','buddy','coping','assessment','profile','reminders','meetings','timecapsule','achievements','insights','seer'];
var REFLECT_SUB_PAGES = [];
var CARE_SUB_PAGES = ['relapseplan','relapserescue'];

var MEETING_TYPES = [
  { id: 'aa', label: 'AA', icon: '&#10017;' },
  { id: 'na', label: 'NA', icon: '&#10018;' },
  { id: 'smart', label: 'SMART', icon: '&#9889;' },
  { id: 'ca', label: 'CA', icon: '&#10017;' },
  { id: 'dharma', label: 'Dharma', icon: '&#9786;' },
  { id: 'therapy', label: 'Therapy', icon: '&#128104;' },
  { id: 'other', label: 'Other', icon: '&#128204;' }
];
function meetingsHTML() {
  var log = D.meetingLog || [];
  var streak = calcMeetingStreak(log);
  var total = log.length;
  var h = '';
  h += '<h2 class="page-title">'+t('Meetings')+'</h2>';

  // Find Meetings Near You card
  h += '<div class="card" style="border-left:3px solid var(--primary);margin-bottom:8px">';
  h += '<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">';
  h += '<div style="font-size:28px">&#128205;</div>';
  h += '<div><div style="font-weight:700;font-size:14px">'+t('Find Meetings Near You')+'</div>';
  h += '<div style="font-size:11px;color:var(--muted)">'+t('Locate in-person meetings on Google Maps')+'</div></div></div>';
  h += '<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px">';
  h += '<select id="meeting-search-type" style="flex:1;padding:8px 10px;border:2px solid var(--border);border-radius:var(--radius-xl);font-size:13px;font-family:inherit;background:var(--card);color:var(--text)">';
  for (var ti=0;ti<MEETING_TYPES.length;ti++) { h += '<option value="'+MEETING_TYPES[ti].label+'">'+MEETING_TYPES[ti].icon+' '+MEETING_TYPES[ti].label+'</option>'; }
  h += '</select>';
  h += '<button class="btn btn-primary btn-sm" onclick="findNearbyMeetings()" style="white-space:nowrap;width:auto;padding:8px 14px">&#128269; '+t('Find Nearby')+'</button>';
  h += '</div>';
  h += '<div id="meeting-search-status" style="font-size:11px;color:var(--muted);min-height:16px"></div>';
  h += '</div>';

  // Stats bar
  h += '<div class="stat-grid" style="margin-bottom:8px">';
  h += '<div class="stat-card"><div class="num">' + total + '</div><div class="label">'+t('Total')+'</div></div>';
  h += '<div class="stat-card"><div class="num">' + streak + '</div><div class="label">'+t('Week Streak')+'</div></div>';
  var typesUsed = {};
  for (var si=0;si<log.length;si++) { var tid = log[si].type || 'other'; typesUsed[tid] = (typesUsed[tid]||0) + 1; }
  var topType = Object.keys(typesUsed).sort(function(a,b){return typesUsed[b]-typesUsed[a]})[0];
  var topLabel = topType ? MEETING_TYPES.reduce(function(r,t){return t.id===topType?t.label:r},'') : '-';
  h += '<div class="stat-card"><div class="num">' + topLabel + '</div><div class="label">'+t('Favorite')+'</div></div>';
  h += '</div>';

  // Log a Meeting button + list
  h += '<div class="card" style="border-left:3px solid var(--primary)">';
  h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">';
  h += '<h3 style="margin:0;font-size:14px">&#128220; '+t('My Meeting Log')+'</h3>';
  h += '<div style="display:flex;gap:4px">';
  if (log.length) h += '<button class="btn btn-sm btn-danger" onclick="deleteAllMeetings()" style="font-size:10px;padding:4px 8px;width:auto">'+t('Clear All')+'</button>';
  h += '<button class="btn btn-sm btn-primary" onclick="showLogMeeting()" style="font-size:11px;padding:6px 12px;width:auto">+ '+t('Log Meeting')+'</button>';
  h += '</div></div>';
  if (!log.length) {
    h += '<div class="empty-state" style="font-size:12px">'+t('No meetings logged yet. Tap "Log Meeting" to record one.')+'</div>';
  } else {
    var sorted = log.slice().reverse();
    for (var mi=0;mi<sorted.length;mi++) {
      var m = sorted[mi];
      var mtype = MEETING_TYPES.reduce(function(r,t){return t.id===(m.type||'other')?t:r}, MEETING_TYPES[MEETING_TYPES.length-1]);
      var mdate = m.date ? (m.date.split('-').length===3 ? (function(d){var months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];return months[parseInt(d[1])-1]+' '+parseInt(d[2])+', '+d[0];})(m.date.split('-')) : m.date) : '';
      h += '<div class="music-item" style="padding:8px 0;border-bottom:1px solid var(--border)">';
      h += '<div class="info"><div class="mood">' + mtype.icon + ' ' + mtype.label + (m.online!==undefined?(m.online?' &#127760; '+t('Online'):' &#128205; '+t('In Person')):'') + '</div>';
      h += '<div class="desc">' + mdate + (m.topic?' &middot; '+safe(m.topic):'') + '</div>';
      if (m.notes) h += '<div style="font-size:11px;color:var(--muted);margin-top:2px;line-height:1.4">' + safe(m.notes).substring(0,80) + (m.notes.length>80?'...':'') + '</div>';
      h += '</div>';
      var realIdx = log.indexOf(m);
      h += '<div style="display:flex;gap:4px;flex-shrink:0;margin-left:8px">';
      h += '<button class="btn btn-sm btn-outline" onclick="showLogMeeting('+realIdx+')" title="Edit" style="font-size:11px;padding:4px 8px;width:auto">&#9998;</button>';
      h += '<button class="btn btn-sm btn-danger" onclick="deleteMeeting('+realIdx+')" title="Delete" style="font-size:11px;padding:4px 8px;width:auto">&#10005;</button>';
      h += '</div></div>';
    }
  }
  h += '</div>';

  // External directories (collapsible)
  h += '<details style="margin-top:8px"><summary style="font-weight:600;font-size:13px;color:var(--primary);cursor:pointer;padding:8px 0">&#128279; '+t('Meeting Directories &amp; Resources')+'</summary>';
  h += '<div class="card" style="border-left:3px solid var(--primary);padding:14px">';
  h += '<div style="font-weight:700;font-size:14px;margin-bottom:8px">'+t('Online Meetings')+'</div>';
  h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">';
  h += '<a href="https://aa-intergroup.org/" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">AA Online</a>';
  h += '<a href="https://virtual-na.org/" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">NA Online</a>';
  h += '<a href="https://meetings.smartrecovery.org/" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">SMART Recovery</a>';
  h += '<a href="https://www.ca-online.org/" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">CA Online</a>';
  h += '<a href="https://www.intherooms.com/" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">In The Rooms</a>';
  h += '<a href="https://recoverydharma.online/" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">Dharma</a>';
  h += '</div>';
  h += '<a href="https://www.google.com/maps/search/AA+meetings+near+me" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" style="margin-top:10px;text-decoration:none;display:block">'+t('Find Meetings Near Me')+'</a>';
  h += '</div>';
  h += '<div class="card" style="border-left:3px solid var(--rose);padding:14px;text-align:center">';
  h += '<div style="font-size:24px;margin-bottom:4px">&#128663;</div>';
  h += '<div style="font-weight:700;font-size:14px;margin-bottom:4px">'+t('Need immediate help?')+'</div>';
  h += '<p style="font-size:12px;color:var(--muted);margin-bottom:8px">988 - Suicide and Crisis Lifeline. Call or text 24/7.</p>';
  h += '<button class="btn btn-danger btn-sm" onclick="showSOS()" style="width:100%">'+t('Crisis Helplines')+'</button>';
  h += '</div>';
  h += '<div class="card" style="border-left:3px solid var(--accent);padding:14px;background:var(--primary-light)">';
  h += '<div style="font-weight:700;font-size:14px;margin-bottom:6px">&#128104;&#8205;&#127979; '+t('Licensed Therapist Near Me')+'</div>';
  h += '<p style="font-size:12px;color:var(--muted);margin-bottom:8px">'+t('Find a licensed therapist who specializes in addiction and mental health.')+'</p>';
  h += '<a href="https://www.google.com/maps/search/licensed+therapist+addiction+near+me" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" style="text-decoration:none;display:block;text-align:center">&#128205; '+t('Find Licensed Therapists Near Me')+'</a>';
  h += '</div>';
  h += '<div class="card" style="border-left:3px solid var(--primary);padding:14px">';
  h += '<div style="font-weight:700;font-size:14px;margin-bottom:8px">'+t('Mental Health Resources')+'</div>';
  h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">';
  h += '<a href="https://www.samhsa.gov/find-help/national-helpline" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">SAMHSA Helpline</a>';
  h += '<a href="https://www.nami.org/help" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">NAMI Helpline</a>';
  h += '<a href="https://mhanational.org/get-involved/find-help" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">'+t('Mental Health America')+'</a>';
  h += '<a href="https://www.psychologytoday.com/us/therapists" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">'+t('Therapist Finder')+'</a>';
  h += '<a href="https://openpathcollective.org/" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">Open Path (low-cost)</a>';
  h += '<a href="https://www.7cups.com/" target="_blank" class="btn btn-sm btn-outline" style="text-decoration:none">7 Cups (free support)</a>';
  h += '</div>';
  h += '<a href="https://www.google.com/maps/search/mental+health+services+near+me" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" style="margin-top:10px;text-decoration:none;display:block">&#128205; '+t('Find Facilities Near Me')+'</a>';
  h += '</div>';
  h += '</details>';
  return h;
}
function calcMeetingStreak(log) {
  if (!log || !log.length) return 0;
  var weeks = {};
  for (var i=0;i<log.length;i++) {
    if (!log[i].date) continue;
    var d = new Date(log[i].date);
    if (isNaN(d.getTime())) continue;
    var y = d.getFullYear();
    // Get ISO week number
    var jan1 = new Date(y,0,1);
    var days = Math.floor((d - jan1) / 86400000);
    var week = Math.ceil((days + jan1.getDay() + 1) / 7);
    var key = y + '-W' + String(week).padStart(2,'0');
    weeks[key] = true;
  }
  var sorted = Object.keys(weeks).sort();
  var streak = 1;
  var maxStreak = 1;
  for (var w=1;w<sorted.length;w++) {
    var prev = sorted[w-1];
    var curr = sorted[w];
    var pYear = parseInt(prev.split('-W')[0]);
    var pWeek = parseInt(prev.split('-W')[1]);
    var cYear = parseInt(curr.split('-W')[0]);
    var cWeek = parseInt(curr.split('-W')[1]);
    var diff = (cYear - pYear) * 52 + (cWeek - pWeek);
    if (diff === 1) { streak++; maxStreak = Math.max(maxStreak, streak); }
    else { streak = 1; }
  }
  return maxStreak;
}
function showLogMeeting(editIdx, datePrefill) {
  var m = (editIdx!==undefined && D.meetingLog && D.meetingLog[editIdx]) ? D.meetingLog[editIdx] : null;
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  var localToday = new Date();
  var dateVal = m ? m.date : (datePrefill || localToday.getFullYear()+'-'+String(localToday.getMonth()+1).padStart(2,'0')+'-'+String(localToday.getDate()).padStart(2,'0'));
  var typeOpts = '';
  for (var i=0;i<MEETING_TYPES.length;i++) {
    var sel = m && m.type === MEETING_TYPES[i].id ? ' selected' : '';
    typeOpts += '<option value="'+MEETING_TYPES[i].id+'"'+sel+'>'+MEETING_TYPES[i].label+'</option>';
  }
  var onlineChecked = m ? (m.online?' checked':'') : ' checked';
  var topicVal = m ? safe(m.topic||'') : '';
  var notesVal = m ? safe(m.notes||'') : '';
  var locationVal = m ? safe(m.location||'') : '';
  overlay.innerHTML = '<div class="overlay-content" style="max-width:420px"><div style="text-align:center;margin-bottom:10px"><div style="font-size:36px">&#128220;</div><h3 style="font-size:18px;font-weight:700;margin:4px 0">'+(m?t('Edit Meeting'):t('Log Meeting'))+'</h3></div>' +
    '<label style="font-size:12px;font-weight:600;display:block;margin:2px 0">'+t('Date')+'</label><input type="date" id="mtg-date" value="'+dateVal+'">' +
    '<label style="font-size:12px;font-weight:600;display:block;margin:6px 0 2px">'+t('Meeting Type')+'</label><select id="mtg-type">'+typeOpts+'</select>' +
    '<label style="font-size:12px;font-weight:600;display:block;margin:6px 0 2px">'+t('Format')+'</label><div style="display:flex;gap:8px;margin-bottom:6px"><label style="font-size:12px"><input type="radio" name="mtg-format" value="1"'+onlineChecked+'> &#127760; '+t('Online')+'</label><label style="font-size:12px"><input type="radio" name="mtg-format" value="0"'+(m&&!m.online?' checked':'')+'> &#128205; '+t('In Person')+'</label></div>' +
    '<label style="font-size:12px;font-weight:600;display:block;margin:2px 0">'+t('Topic')+'</label><input type="text" id="mtg-topic" placeholder="e.g. Step 1, Gratitude, Recovery" value="'+topicVal+'">' +
    '<label style="font-size:12px;font-weight:600;display:block;margin:6px 0 2px">'+t('Location')+'</label><input type="text" id="mtg-location" placeholder="e.g. St. Mary\'s Church, Zoom link" value="'+locationVal+'">' +
    '<label style="font-size:12px;font-weight:600;display:block;margin:6px 0 2px">'+t('Notes')+'</label><textarea id="mtg-notes" placeholder="How did it go? What stood out?" style="min-height:60px">'+notesVal+'</textarea>' +
    '<button class="btn btn-primary" onclick="saveMeeting(this'+(editIdx!==undefined?','+editIdx:'')+')">'+(m?t('Save'):t('Log Meeting'))+'</button>' +
    '<button class="btn btn-outline" onclick="this.closest(\'.overlay\').remove()" style="margin-top:6px">'+t('Cancel')+'</button></div>';
  document.body.appendChild(overlay);
}
function saveMeeting(btn, editIdx) {
  var date = document.getElementById('mtg-date');
  var type = document.getElementById('mtg-type');
  var formatRadios = document.getElementsByName('mtg-format');
  var topic = document.getElementById('mtg-topic');
  var location = document.getElementById('mtg-location');
  var notes = document.getElementById('mtg-notes');
  if (!date||!date.value) { alert(t('Please select a date.')); return; }
  var onlineVal = '1';
  for (var i=0;i<formatRadios.length;i++) { if (formatRadios[i].checked) { onlineVal = formatRadios[i].value; break; } }
  if (!D.meetingLog) D.meetingLog = [];
  var obj = {
    date: date.value,
    type: type ? type.value : 'other',
    online: onlineVal === '1',
    topic: topic ? topic.value.trim() : '',
    location: location ? location.value.trim() : '',
    notes: notes ? notes.value.trim() : ''
  };
  if (editIdx !== undefined && editIdx >= 0 && editIdx < D.meetingLog.length) {
    D.meetingLog[editIdx] = obj;
    showToast(t('Meeting updated'), 'info');
  } else {
    D.meetingLog.push(obj);
    showToast(t('Meeting logged!'), 'success');
  }
  saveData();
  btn.closest('.overlay').remove();
}
function deleteMeeting(idx) {
  if (!D.meetingLog || idx < 0 || idx >= D.meetingLog.length) return;
  if (!confirm(t('Delete this meeting log?'))) return;
  D.meetingLog.splice(idx, 1);
  saveData();
}
function deleteAllMeetings() {
  if (!D.meetingLog || !D.meetingLog.length) return;
  if (!confirm(t('Delete all meeting logs?'))) return;
  D.meetingLog = [];
  saveData();
}
function findNearbyMeetings() {
  var status = document.getElementById('meeting-search-status');
  var typeSelect = document.getElementById('meeting-search-type');
  var query = (typeSelect ? typeSelect.value : 'AA') + ' meetings near me';
  if (!navigator.geolocation) {
    if (status) status.textContent = t('Geolocation not supported. Opening Google Maps...');
    window.open('https://www.google.com/maps/search/' + encodeURIComponent(query), '_blank');
    return;
  }
  if (status) status.textContent = t('Getting your location...');
  navigator.geolocation.getCurrentPosition(
    function(pos) {
      var lat = pos.coords.latitude;
      var lng = pos.coords.longitude;
      var url = 'https://www.google.com/maps/search/' + encodeURIComponent(query) + '/@' + lat + ',' + lng + ',13z';
      if (status) status.textContent = t('Opening Google Maps...');
      window.open(url, '_blank');
      setTimeout(function(){ if (status) status.textContent = ''; }, 2000);
    },
    function(err) {
      if (status) status.textContent = t('Location access denied. Opening Google Maps without location...');
      window.open('https://www.google.com/maps/search/' + encodeURIComponent(query), '_blank');
      setTimeout(function(){ if (status) status.textContent = ''; }, 2000);
    },
    { timeout: 8000, enableHighAccuracy: false }
  );
}
function relapsePlanHTML() {
  var h = '';
  var rp = D.relapsePlan;
  h += '<h2 class="page-title">Relapse Plan</h2>';
  h += '<div class="card" style="border-left:3px solid var(--primary);padding:8px 12px;margin-bottom:8px;background:linear-gradient(135deg,rgba(67,56,202,.06),var(--card))"><div style="display:flex;align-items:center;gap:8px"><div style="width:36px;height:36px;border-radius:18px;background:var(--avatar-seer);display:flex;align-items:center;justify-content:center;flex-shrink:0"><svg viewBox="0 0 16 16" width="16" height="16" fill="#fff"><path d="M8 1L4 5v3c0 3 1.5 5 4 6 2.5-1 4-3 4-6V5z"/><g transform="translate(8,8)"><use href="#star4" transform="scale(2)" fill="rgba(255,255,255,.6)"/></g></svg></div><div style="font-size:12px;color:var(--muted)">You\u2019re building your plan. This is your compass \u2014 forged through preparation, ready when called upon.</div></div></div>';
  h += '<p style="font-size:13px;color:var(--muted);margin-bottom:12px">Your relapse prevention plan, built step by step.</p>';
  if (rp && rp.triggers && rp.triggers.length) {
    h += '<div class="card" style="border-left:3px solid var(--accent)">';
    h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span style="font-size:20px">&#128170;</span><span style="font-weight:700;font-size:14px">Your Plan</span></div>';
    h += '<div style="font-size:12px;margin-bottom:4px;color:var(--muted)">Triggers:</div><div style="font-size:13px;margin-bottom:8px">' + rp.triggers.join(', ') + '</div>';
    if (rp.warningSigns) { h += '<div style="font-size:12px;margin-bottom:4px;color:var(--muted)">Warning Signs:</div><div style="font-size:13px;margin-bottom:8px">' + rp.warningSigns + '</div>'; }
    if (rp.interruptActions && rp.interruptActions.length) { h += '<div style="font-size:12px;margin-bottom:4px;color:var(--muted)">Interrupt Actions:</div><div style="font-size:13px;margin-bottom:8px">' + rp.interruptActions.join(', ') + '</div>'; }
    if (rp.contacts && rp.contacts.length) {
      h += '<div style="font-size:12px;margin-bottom:4px;color:var(--muted)">Emergency Contacts:</div>';
      for (var c=0;c<rp.contacts.length;c++) {
        if (rp.contacts[c].name) h += '<div style="font-size:13px;margin-bottom:2px">' + rp.contacts[c].name + ' - ' + rp.contacts[c].phone + '</div>';
      }
    }
    if (rp.commitment) { h += '<div style="font-size:12px;margin-bottom:4px;margin-top:6px;color:var(--muted)">My Commitment:</div><div class="quote" style="font-size:13px;margin:0">' + rp.commitment + '</div>'; }
    h += '</div>';
    h += '<button class="btn btn-outline btn-sm" onclick="startSeerWizard()" style="margin-top:8px">Revise Plan</button>';
  } else {
    h += '<div class="card" style="text-align:center;padding:24px">';
    h += '<div style="font-size:48px;margin-bottom:8px">&#129497;</div>';
    h += '<div style="font-weight:700;font-size:16px;margin-bottom:4px">Build Your Plan</div>';
    h += '<p style="font-size:13px;color:var(--muted);margin-bottom:12px">A step-by-step guide to build a personalized relapse prevention plan.</p>';
    h += '<button class="btn btn-primary" onclick="startSeerWizard()">Start Building</button>';
    h += '</div>';
  }
  return h;
}

// ====== FRESH START (granted on timer reset) ======
function showFreshStartOverlay() {
  var lastRelapseDate = D.sobriety && D.sobriety.relapseDates && D.sobriety.relapseDates.length ? new Date(D.sobriety.relapseDates[D.sobriety.relapseDates.length-1]).toISOString().split('T')[0] : '';
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.style.background = 'rgba(0,0,0,.45)';
  var h = '<div class="overlay-content" style="text-align:center;max-width:400px;padding:20px;border-radius:20px">';
  h += '<div style="font-size:40px;margin-bottom:4px">&#127793;</div>';
  h += '<h3 style="font-size:19px;font-weight:700;color:var(--primary-dark);margin-bottom:2px">'+t('A Fresh Start')+'</h3>';
  h += '<p style="font-size:13px;color:var(--muted);margin-bottom:12px;line-height:1.5">'+t('A relapse is not a verdict. Grant yourself a fresh start \u2014 not to erase what happened, but to honor your new beginning.')+'</p>';
  h += '<label style="font-size:11px;color:var(--muted);display:block;text-align:left;margin-bottom:2px">'+t('Date of relapse')+'</label>';
  h += '<input type="date" id="pardon-date" value="' + lastRelapseDate + '" style="margin-bottom:6px">';
  h += '<label style="font-size:11px;color:var(--muted);display:block;text-align:left;margin-bottom:2px">'+t('What do you forgive yourself for?')+'</label>';
  h += '<textarea id="pardon-forgive" placeholder="'+t('e.g. I forgive myself for giving in to the craving. I forgive myself for the shame I carried after.')+'" style="min-height:50px;margin-bottom:6px"></textarea>';
  h += '<label style="font-size:11px;color:var(--muted);display:block;text-align:left;margin-bottom:2px">'+t('What do you commit to going forward?')+'</label>';
  h += '<textarea id="pardon-commit" placeholder="'+t('e.g. I commit to reaching out before the urge wins. I commit to showing up for myself tomorrow.')+'" style="min-height:50px;margin-bottom:6px"></textarea>';
  h += '<button class="btn btn-primary btn-sm" onclick="grantFreshStart(this)" style="width:100%">&#127793; '+t('Accept Fresh Start')+'</button>';
  h += '<button class="btn btn-sm" onclick="closeOverlay(this)" style="background:transparent;color:var(--muted);border:none;font-size:12px;margin-top:4px">'+t('Not now')+'</button>';
  h += '</div>';
  overlay.innerHTML = h;
  document.body.appendChild(overlay);
}

function grantFreshStart(btn) {
  var dateEl = document.getElementById('pardon-date');
  var forgiveEl = document.getElementById('pardon-forgive');
  var commitEl = document.getElementById('pardon-commit');
  if (!dateEl || !dateEl.value) { showToast(t('Please select a date.'), 'error'); return; }
  if (!forgiveEl || !forgiveEl.value.trim()) { showToast(t('What do you forgive yourself for?'), 'error'); return; }
  if (!D.royalPardons) D.royalPardons = [];
  D.royalPardons.push({ date: dateEl.value, forgive: forgiveEl.value.trim(), commit: (commitEl ? commitEl.value.trim() : ''), grantedAt: Date.now() });
  saveData();
  var overlay = btn.closest('.overlay');
  if (overlay) overlay.remove();
  showPardonCeremony();
}

function showPardonCeremony() {
  // ===== FRESH START CEREMONY - Seal Scene =====
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.id = 'pardon-ceremony';
  overlay.style.background = '#0d0a06';
  overlay.style.zIndex = '1000';

  var sceneW = 280, sceneH = 240;
  var h = '<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(139,119,60,.12),transparent 70%);animation:pardonAmbient 3s ease-in-out infinite"></div>';
  h += '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px">';

  // ---- Phase 1: Throne + HeroGuide scene ----
  h += '<div id="pardon-scene" style="position:relative;width:' + sceneW + 'px;height:' + sceneH + 'px;animation:pardonThroneIn 1s cubic-bezier(.34,1.56,.64,1) both">';

  // Throne SVG
  h += '<svg viewBox="0 0 ' + sceneW + ' ' + sceneH + '" style="position:absolute;inset:0;width:100%;height:100%">';
  // Ambient glow behind throne
  h += '<ellipse cx="140" cy="130" rx="80" ry="40" fill="rgba(255,215,0,.08)" filter="url(#throneGlow)"/>';
  // Throne back
  h += '<path d="M100 40 L100 170 L180 170 L180 40 Q140 20 100 40 Z" fill="#4a3728" stroke="#8a7a5a" stroke-width="2"/>';
  h += '<path d="M104 44 L104 166 L176 166 L176 44 Q140 26 104 44 Z" fill="#5c4834"/>';
  // Throne armrests
  h += '<rect x="88" y="120" width="18" height="50" rx="4" fill="#4a3728" stroke="#8a7a5a" stroke-width="1.5"/>';
  h += '<rect x="174" y="120" width="18" height="50" rx="4" fill="#4a3728" stroke="#8a7a5a" stroke-width="1.5"/>';
  // Throne top ornament
  h += '<path d="M120 28 L130 10 L140 24 L150 10 L160 28" fill="none" stroke="#ffd700" stroke-width="2" stroke-linecap="round"/>';
  h += '<circle cx="140" cy="12" r="5" fill="#ffd700"/>';
  // Throne cushion
  h += '<ellipse cx="140" cy="160" rx="32" ry="8" fill="#6d28d9"/>';
  // Step
  h += '<rect x="108" y="170" width="64" height="6" rx="2" fill="#3d2b1f" stroke="#8a7a5a" stroke-width=".5"/>';
  h += '<rect x="100" y="176" width="80" height="8" rx="2" fill="#2a1f15" stroke="#6a5a3a" stroke-width=".5"/>';

  // HeroGuide seated - scaled down standing figure positioned on throne
  h += '<g transform="translate(140,148) scale(1.8) translate(-15,-26)"><g id="pardon-heroguide" style="animation:pardonHeroGuideIn .8s ease .3s both">';
  // Body (robe)
  h += '<path d="M10.5 12 Q9 20 8 28 L8 38 Q8 40 9 41 L9 42 L21 42 L21 41 Q22 40 22 38 L22 28 Q21 20 19.5 12 Z" fill="#6d28d9"/>';
  // Belt
  h += '<rect x="9" y="26" width="12" height="2.5" rx="1" fill="#ffd700"/>';
  h += '<circle cx="15" cy="27.25" r="1.5" fill="#e11d48"/>';
  // Legs (seated, short)
  h += '<path d="M11 38 L8 46 L11 46 L13 42 Z" fill="#4a1d96"/>';
  h += '<path d="M19 38 L22 46 L19 46 L17 42 Z" fill="#4a1d96"/>';
  // Boots
  h += '<rect x="7" y="44" width="5" height="3" rx="1" fill="#3d2b1f"/>';
  h += '<rect x="18" y="44" width="5" height="3" rx="1" fill="#3d2b1f"/>';
  // Head
  h += '<ellipse cx="15" cy="8" rx="5.5" ry="5.5" fill="#e8b88a"/>';
  // Hair
  h += '<path d="M9.5 5 Q9.5 2 12 1.5 Q15 1 18 1.5 Q20.5 2 20.5 5 Q20.5 3.5 17 3 Q15 2.8 13 3 Q9.5 3.5 9.5 5" fill="#8B4513"/>';
  // Beard
  h += '<path d="M11.5 10 Q11 12.5 12 15 Q13.5 17 15 17 Q16.5 17 18 15 Q19 12.5 18.5 10 Z" fill="#8B4513"/>';
  // Crown
  h += '<path d="M10.5 3 L11 0.5 L12.5 2 L15 0 L17.5 2 L19 0.5 L19.5 3 Z" fill="#ffd700" stroke="#b8860b" stroke-width="0.4"/>';
  h += '<rect x="10.5" y="3" width="9" height="2" rx="0.5" fill="#ffd700" stroke="#b8860b" stroke-width="0.3" id="pardon-crown"/>';
  // Eyes
  h += '<circle cx="12.5" cy="6.5" r=".8" fill="#222"/>';
  h += '<circle cx="17.5" cy="6.5" r=".8" fill="#222"/>';
  // Nose
  h += '<path d="M14.5 8 L15 10 L15.5 8" fill="none" stroke="#c4916a" stroke-width=".5"/>';
  // Writing ARM (left arm, holding quill)
  h += '<g id="pardon-write-arm" style="transform-origin:15px 17px;animation:pardonWriteArm 1.4s ease-in-out .8s 2 both">';
  h += '<path d="M15 17 L11 20" stroke="#e8b88a" stroke-width="2.5" stroke-linecap="round" fill="none"/>';
  // Quill
  h += '<g id="pardon-quill" style="transform-origin:11px 20px;animation:pardonQuill 1.4s ease-in-out .8s 2 both">';
  h += '<path d="M11 20 L9 16" stroke="#e8b88a" stroke-width="1.5" stroke-linecap="round" fill="none"/>';
  h += '<path d="M9 16 L7 12 L9 10 L10 14 Z" fill="#d4c8a0" stroke="#8a7a5a" stroke-width=".3"/>';
  h += '<path d="M7 12 L5 11" stroke="#444" stroke-width=".4"/>';
  h += '</g></g>';
  // Scroll on lap (stationary)
  h += '<g id="pardon-lap-scroll">';
  h += '<rect x="10" y="30" width="10" height="7" rx="1" fill="#f5e6c8" stroke="#8a7a5a" stroke-width=".3" opacity=".7"/>';
  h += '<line x1="12" y1="31" x2="12" y2="36" stroke="#666" stroke-width=".2" opacity=".3"/>';
  h += '<line x1="14" y1="31" x2="14" y2="36" stroke="#666" stroke-width=".2" opacity=".3"/>';
  h += '<line x1="16" y1="31" x2="16" y2="36" stroke="#666" stroke-width=".2" opacity=".3"/>';
  h += '<line x1="18" y1="31" x2="18" y2="36" stroke="#666" stroke-width=".2" opacity=".3"/>';
  h += '</g>';
  // Right arm (resting on armrest)
  h += '<path d="M15 17 L19 20 L22 22" stroke="#e8b88a" stroke-width="2.5" stroke-linecap="round" fill="none"/>';
  h += '</g></g>';

  // ---- Phase 2: Floating scroll that HeroGuide hands over ----
  h += '<g id="pardon-floating-scroll" style="transform-origin:140px 120px;opacity:0">';
  h += '<rect x="100" y="64" width="80" height="50" rx="4" fill="#fef9e7" stroke="#8a7a5a" stroke-width="1" id="pardon-scroll-body"/>';
  // Scroll roll top
  h += '<ellipse cx="100" cy="64" rx="6" ry="5" fill="#f0d8a0" stroke="#8a7a5a" stroke-width=".8"/>';
  h += '<ellipse cx="180" cy="64" rx="6" ry="5" fill="#f0d8a0" stroke="#8a7a5a" stroke-width=".8"/>';
  // Scroll roll bottom
  h += '<ellipse cx="100" cy="114" rx="6" ry="5" fill="#f0d8a0" stroke="#8a7a5a" stroke-width=".8"/>';
  h += '<ellipse cx="180" cy="114" rx="6" ry="5" fill="#f0d8a0" stroke="#8a7a5a" stroke-width=".8"/>';
  // Text on scroll
  h += '<g id="pardon-scroll-text" style="opacity:0;transform-origin:140px 89px">';
  h += '<text x="140" y="78" font-size="5" fill="#4a3728" font-weight="700" text-anchor="middle" font-family="serif">FRESH START</text>';
  h += '<text x="140" y="86" font-size="3" fill="#6a5a3a" text-anchor="middle" font-family="serif" font-style="italic">Know all who read these words...</text>';
  h += '<text x="140" y="94" font-size="3.5" fill="#4a3728" text-anchor="middle" font-family="serif">Grant this fresh start to</text>';
  h += '<text x="140" y="100" font-size="4" fill="#6d28d9" font-weight="700" text-anchor="middle" font-family="serif">' + (D.name || 'Faithful One') + '</text>';
  h += '</g>';
  // Seal
  h += '<circle cx="140" cy="110" r="4" fill="#6d28d9" stroke="#ffd700" stroke-width=".5" id="pardon-seal-icon" style="opacity:0"/>';
  h += '<text x="140" y="112" font-size="3.5" fill="#fff" text-anchor="middle" font-weight="700" id="pardon-seal-text" style="opacity:0">A</text>';
  h += '</g>';

  h += '</div></div>'; // close scene + centering container

  // ---- Phase 3: Button (appears after animation) ----
  h += '<div id="pardon-accept-btn" style="opacity:0;margin-top:8px">';
  h += '<button class="btn btn-primary" onclick="document.getElementById(\'pardon-ceremony\').remove();render()">&#128081; '+t('I Accept This Fresh Start')+'</button>';
  h += '</div>';

  overlay.innerHTML = h;
  document.body.appendChild(overlay);

  // ---- Animation sequence via JS timers ----
  var timers = [];

  // Phase 1: Throne already animating via CSS

  // Phase 2: Writing stops, arm extends forward with scroll (3000ms)
  timers.push(setTimeout(function(){
    var lapScroll = document.querySelector('#pardon-lap-scroll');
    if (lapScroll) { lapScroll.style.transition = 'opacity .3s'; lapScroll.style.opacity = '0'; }
    var writeArm = document.getElementById('pardon-write-arm');
    if (writeArm) {
      writeArm.style.animation = 'none';
      writeArm.style.transition = 'transform .7s cubic-bezier(.34,1.2,.64,1)';
      void writeArm.offsetHeight;
      writeArm.style.transform = 'rotate(-40deg) translateX(20px)';
    }
    var floatingScroll = document.getElementById('pardon-floating-scroll');
    if (floatingScroll) {
      floatingScroll.style.opacity = '1';
      floatingScroll.style.transition = 'opacity .5s, transform .9s cubic-bezier(.34,1.2,.64,1)';
      void floatingScroll.offsetHeight;
      floatingScroll.style.transform = 'translateY(-8px)';
    }
  }, 3000));

  // Phase 4: Scroll glows + text appears (4000ms)
  timers.push(setTimeout(function(){
    var scrollBody = document.getElementById('pardon-scroll-body');
    if (scrollBody) { scrollBody.style.animation = 'pardonScrollGlow 2s ease-in-out infinite'; }
    var scrollText = document.getElementById('pardon-scroll-text');
    if (scrollText) { scrollText.style.transition = 'opacity .8s ease'; scrollText.style.opacity = '1'; }
  }, 4000));

  // Phase 5: Seal appears (4800ms)
  timers.push(setTimeout(function(){
    var sealIcon = document.getElementById('pardon-seal-icon');
    if (sealIcon) { sealIcon.style.transition = 'opacity .6s ease, transform .6s cubic-bezier(.34,1.56,.64,1)'; sealIcon.style.opacity = '1'; sealIcon.style.transform = 'scale(1.3)'; }
    var sealText = document.getElementById('pardon-seal-text');
    if (sealText) { sealText.style.transition = 'opacity .6s ease .1s'; sealText.style.opacity = '1'; }
    var crown = document.getElementById('pardon-crown');
    if (crown) { crown.style.transformOrigin = '15px 3px'; crown.style.animation = 'pardonCrownBob .5s ease 2'; }
  }, 4800));

  // Phase 6: Scroll floats up (5500ms)
  timers.push(setTimeout(function(){
    var floatingScroll = document.getElementById('pardon-floating-scroll');
    if (floatingScroll) { floatingScroll.style.transition = 'transform 1.2s cubic-bezier(.34,1.2,.64,1), opacity .8s ease'; floatingScroll.style.transform = 'translateY(-40px) scale(1.15)'; }
  }, 5500));

  // Phase 7: Show button (6500ms)
  timers.push(setTimeout(function(){
    var btnEl = document.getElementById('pardon-accept-btn');
    if (btnEl) { btnEl.style.transition = 'opacity .6s ease'; btnEl.style.opacity = '1'; }
  }, 6500));

  // Cleanup timers on dismiss
  overlay._pardonTimers = timers;
  overlay.addEventListener('remove', function(){
    timers.forEach(function(t){ clearTimeout(t); });
  });
}

var SEER_STEP = 0;
var SEER_DATA = {};
var TRIGGER_OPTIONS = ['Stress','Loneliness','Boredom','Anger','Social pressure','Celebration','Financial trouble','Relationship conflict','Insomnia','Physical pain','Certain places','Certain people','Alcohol/drug cues','Anniversary dates','Holidays'];
var INTERRUPT_OPTIONS = ['Call my sponsor','Go for a walk','Journal','Go to a meeting','Text a friend','Exercise','Meditate/Breathe','Read my commitment','Leave the situation','Listen to music','Take a nap','Drink water'];
function startSeerWizard() {
  SEER_DATA = {};
  var rp = D.relapsePlan;
  if (rp) {
    SEER_DATA.triggers = rp.triggers ? rp.triggers.slice() : [];
    SEER_DATA.warningSigns = rp.warningSigns || '';
    SEER_DATA.interruptActions = rp.interruptActions ? rp.interruptActions.slice() : [];
    SEER_DATA.contacts = rp.contacts ? JSON.parse(JSON.stringify(rp.contacts)) : [{name:'',phone:''},{name:'',phone:''}];
    SEER_DATA.commitment = rp.commitment || '';
  } else {
    SEER_DATA.triggers = [];
    SEER_DATA.warningSigns = '';
    SEER_DATA.interruptActions = [];
    SEER_DATA.contacts = [{name:'',phone:''},{name:'',phone:''}];
    SEER_DATA.commitment = '';
  }
  SEER_STEP = 0;
  renderSeerStep();
}
function renderSeerStep() {
  var steps = ['Triggers','Warning Signs','Interrupt Actions','Emergency Contacts','Commitment','Review'];
  var step = SEER_STEP;
  if (step >= steps.length) { SEER_STEP = 0; return; }
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.id = 'seer-ov';
  overlay.style.background = 'rgba(0,0,0,0.6)';
  if (step === 0) playSound('magic');
  var body = '';
  var icon = ['&#128064;','&#128533;','&#128299;','&#128222;','&#128221;','&#9989;'][step] || '&#129497;';
  var seerSays = ['Let\'s identify what might trigger a relapse. Check all that apply to you.','Good. Now what early warning signs do you usually feel before a craving hits?','Smart. What actions can you take to interrupt a craving when it starts?','Who can you call in an emergency? Add at least one person.','Write a short commitment statement. Read this when you need strength.','Here\'s your plan. Does everything look right?'][step] || '';
  body += '<div style="font-size:40px;margin-bottom:4px">' + icon + '</div>';
  body += '<div style="font-size:13px;font-weight:700;color:var(--primary);margin-bottom:2px">Let\'s build your plan:</div>';
  body += '<div style="font-size:14px;color:var(--text);margin-bottom:14px;line-height:1.5">' + seerSays + '</div>';
  if (step === 0) {
    body += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:10px">';
    for (var i=0;i<TRIGGER_OPTIONS.length;i++) {
      var sel = SEER_DATA.triggers.indexOf(TRIGGER_OPTIONS[i]) !== -1;
      body += '<button class="btn btn-sm ' + (sel ? 'btn-primary' : 'btn-outline') + '" onclick="toggleSeerTrigger('+i+')" style="font-size:11px">' + TRIGGER_OPTIONS[i] + '</button>';
    }
    body += '</div>';
  } else if (step === 1) {
    body += '<textarea id="seer-warning" placeholder="e.g. racing thoughts, irritability, isolating myself..." style="min-height:80px">' + SEER_DATA.warningSigns + '</textarea>';
  } else if (step === 2) {
    body += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:10px">';
    for (var i=0;i<INTERRUPT_OPTIONS.length;i++) {
      var sel = SEER_DATA.interruptActions.indexOf(INTERRUPT_OPTIONS[i]) !== -1;
      body += '<button class="btn btn-sm ' + (sel ? 'btn-primary' : 'btn-outline') + '" onclick="toggleSeerInterrupt('+i+')" style="font-size:11px">' + INTERRUPT_OPTIONS[i] + '</button>';
    }
    body += '</div>';
  } else if (step === 3) {
    body += '<div style="font-size:12px;font-weight:600;margin-bottom:6px;color:var(--muted)">Contact 1</div>';
    body += '<input id="seer-contact1-name" placeholder="Name" value="' + (SEER_DATA.contacts[0]?SEER_DATA.contacts[0].name:'') + '" style="margin-bottom:4px">';
    body += '<input id="seer-contact1-phone" placeholder="Phone number" value="' + (SEER_DATA.contacts[0]?SEER_DATA.contacts[0].phone:'') + '" style="margin-bottom:10px">';
    body += '<div style="font-size:12px;font-weight:600;margin-bottom:6px;color:var(--muted)">Contact 2</div>';
    body += '<input id="seer-contact2-name" placeholder="Name" value="' + (SEER_DATA.contacts[1]?SEER_DATA.contacts[1].name:'') + '" style="margin-bottom:4px">';
    body += '<input id="seer-contact2-phone" placeholder="Phone number" value="' + (SEER_DATA.contacts[1]?SEER_DATA.contacts[1].phone:'') + '">';
  } else if (step === 4) {
    body += '<textarea id="seer-commitment" placeholder="e.g. I deserve a better life. I will pause, breathe, and reach out before using." style="min-height:80px">' + SEER_DATA.commitment + '</textarea>';
  } else if (step === 5) {
    var t = SEER_DATA.triggers || [];
    var w = SEER_DATA.warningSigns || '';
    var ia = SEER_DATA.interruptActions || [];
    var co = SEER_DATA.contacts || [];
    var cm = SEER_DATA.commitment || '';
    body += '<div style="text-align:left;background:var(--primary-light);padding:12px;border-radius:10px;font-size:12px;line-height:1.6">';
    body += '<div style="font-weight:700;margin-bottom:4px;color:var(--primary)">Triggers:</div><div style="margin-bottom:8px">' + (t.length ? t.join(', ') : 'None selected') + '</div>';
    body += '<div style="font-weight:700;margin-bottom:4px;color:var(--primary)">Warning Signs:</div><div style="margin-bottom:8px">' + (w || 'None') + '</div>';
    body += '<div style="font-weight:700;margin-bottom:4px;color:var(--primary)">Interrupt Actions:</div><div style="margin-bottom:8px">' + (ia.length ? ia.join(', ') : 'None selected') + '</div>';
    body += '<div style="font-weight:700;margin-bottom:4px;color:var(--primary)">Contacts:</div><div style="margin-bottom:8px">';
    for (var ci=0;ci<co.length;ci++) { if (co[ci].name) body += co[ci].name + ' - ' + co[ci].phone + '<br>'; }
    body += '</div>';
    body += '<div style="font-weight:700;margin-bottom:4px;color:var(--primary)">My Commitment:</div><div>' + (cm || 'None') + '</div>';
    body += '</div>';
  }
  overlay.innerHTML =
    '<div style="background:var(--card);max-width:380px;width:90%;margin:0 auto;border-radius:20px;padding:28px 20px 20px;text-align:center;animation:siFade .3s ease;position:relative;max-height:85vh;overflow-y:auto">' +
    body +
    '<div style="display:flex;gap:6px;justify-content:center;margin:14px 0 10px">' +
    steps.map(function(_,i){ return '<div style="width:7px;height:7px;border-radius:4px;background:'+(i===step?'var(--primary)':'var(--border)')+';transition:.2s"></div>'; }).join('') +
    '</div>' +
    '<div style="display:flex;gap:8px">' +
    (step > 0 ? '<button class="btn btn-sm btn-outline" onclick="saveSeerStep();SEER_STEP--;renderSeerStep()" style="flex:1">Back</button>' : '') +
    '<button class="btn btn-sm btn-primary" onclick="saveSeerStep();SEER_STEP++;renderSeerStep()" style="flex:1">' + (step < steps.length-1 ? 'Next' : 'Save Plan') + '</button>' +
    '</div>' +
    '<button onclick="document.getElementById(\'seer-ov\').remove()" style="position:absolute;top:12px;right:16px;background:none;border:none;font-size:20px;cursor:pointer;color:var(--muted)">?</button>' +
    '</div>';
  var existing = document.getElementById('seer-ov');
  if (existing) existing.remove();
  document.body.appendChild(overlay);
}
function toggleSeerTrigger(i) {
  var idx = SEER_DATA.triggers.indexOf(TRIGGER_OPTIONS[i]);
  if (idx === -1) SEER_DATA.triggers.push(TRIGGER_OPTIONS[i]);
  else SEER_DATA.triggers.splice(idx,1);
  renderSeerStep();
}
function toggleSeerInterrupt(i) {
  var idx = SEER_DATA.interruptActions.indexOf(INTERRUPT_OPTIONS[i]);
  if (idx === -1) SEER_DATA.interruptActions.push(INTERRUPT_OPTIONS[i]);
  else SEER_DATA.interruptActions.splice(idx,1);
  renderSeerStep();
}
function saveSeerStep() {
  var el;
  el = document.getElementById('seer-warning');
  if (el) SEER_DATA.warningSigns = el.value;
  el = document.getElementById('seer-commitment');
  if (el) SEER_DATA.commitment = el.value;
  el = document.getElementById('seer-contact1-name');
  if (el && SEER_DATA.contacts[0]) SEER_DATA.contacts[0].name = el.value;
  el = document.getElementById('seer-contact1-phone');
  if (el && SEER_DATA.contacts[0]) SEER_DATA.contacts[0].phone = el.value;
  el = document.getElementById('seer-contact2-name');
  if (el && SEER_DATA.contacts[1]) SEER_DATA.contacts[1].name = el.value;
  el = document.getElementById('seer-contact2-phone');
  if (el && SEER_DATA.contacts[1]) SEER_DATA.contacts[1].phone = el.value;
  if (SEER_STEP === 5) {
    SEER_DATA.contacts = SEER_DATA.contacts.filter(function(c){ return c.name || c.phone; });
    D.relapsePlan = SEER_DATA;
    saveData();
    document.getElementById('seer-ov').remove();
    setTimeout(showRelapseCutscene, 300);
    return;
  }
  renderSeerStep();
}

function showRelapseCutscene() {
  var plan = D.relapsePlan;
  if (!plan || !plan.triggers || !plan.triggers.length) { render(); return; }
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.style.background = 'rgba(0,0,0,.65)';
  overlay.style.alignItems = 'center';
  var h = '<div class="journal-letter" id="rc-scroll" style="animation:scrollUnroll 1s cubic-bezier(.22,1,.36,1) both">';
  h += '<div style="text-align:center;opacity:0" id="rc-char">'+_npcStandalone()+'</div>';
  h += '<div class="scroll-header" id="rc-title" style="opacity:0">';
  h += '<div class="scroll-date">YOUR RELAPSE PLAN</div>';
  h += '<div class="scroll-title">Your Relapse Plan</div>';
  h += '</div>';
  h += '<div id="rc-details" style="opacity:0">';
  if (plan.triggers && plan.triggers.length) h += '<div class="letter-section"><div class="letter-section-label">&#9888; Triggers</div><div class="letter-section-text">'+safe(plan.triggers.join(' &middot; '))+'</div></div>';
  if (plan.warningSigns) h += '<div class="letter-section"><div class="letter-section-label">&#128196; Warning Signs</div><div class="letter-section-text">'+safe(plan.warningSigns)+'</div></div>';
  if (plan.interruptActions && plan.interruptActions.length) h += '<div class="letter-section"><div class="letter-section-label">&#128170; Interrupt Actions</div><div class="letter-section-text">'+safe(plan.interruptActions.join(' &middot; '))+'</div></div>';
  if (plan.contacts && plan.contacts.length) h += '<div class="letter-section"><div class="letter-section-label">&#128222; Emergency Contacts</div><div class="letter-section-text">'+safe(plan.contacts.filter(function(c){return c.name}).map(function(c){return c.name+' - '+c.phone}).join(' &middot; '))+'</div></div>';
  if (plan.commitment) h += '<div class="letter-section"><div class="letter-section-label">My Commitment</div><div class="letter-section-text" style="font-style:italic">"'+safe(plan.commitment)+'"</div></div>';
  h += '</div>';
  h += '<div class="scroll-closing" id="rc-closing" style="display:none">';
  h += '<div class="scroll-signoff">Signed,</div>';
  h += '<div class="scroll-signature">You</div>';
  h += '<div class="scroll-time">' + new Date().toLocaleDateString() + '</div>';
  h += '</div>';
  h += '<button class="btn btn-outline btn-sm" onclick="this.closest(\'.overlay\').remove();render()" id="rc-close" style="display:none;margin-top:10px">&#10003; Close Scroll</button>';
  h += '</div>';
  overlay.innerHTML = h;
  document.body.appendChild(overlay);
  setTimeout(function(){var e=overlay.querySelector('#rc-char');if(e)e.style.animation='jcZoomIn .7s cubic-bezier(.34,1.56,.64,1) forwards'},200);
  setTimeout(function(){playSound('drum');var e=overlay.querySelector('#rc-title');if(e)e.style.animation='letterAppear .6s ease both'},700);
  setTimeout(function(){var e=overlay.querySelector('#rc-details');if(e)e.style.animation='letterAppear .5s ease both'},1200);
  setTimeout(function(){var e=overlay.querySelector('#rc-closing');if(e)e.style.display='block';if(e)e.style.animation='letterAppear .5s ease both'},2000);
  setTimeout(function(){var e=overlay.querySelector('#rc-close');if(e)e.style.display='inline-block';if(e)e.style.animation='letterAppear .4s ease both'},2600);
}
function showRelapsePlan() {
  startSeerWizard();
}

// ====== TIME CAPSULE ======
function timeCapsuleHTML() {
  if (!D.timeCapsules) D.timeCapsules = [];
  var readyCount = D.timeCapsules.filter(function(c){return Date.now() >= c.unlockAt && !c.unlocked}).length;
  var h = '';
  h += '<h2 class="page-title">&#128230; Time Capsule</h2>';
  h += '<div class="card" style="text-align:center;padding:16px;background:linear-gradient(135deg,var(--primary-light),var(--card))">';
  h += '<div style="font-size:36px;margin-bottom:6px">&#128230;</div>';
  h += '<p style="font-size:14px;line-height:1.6;color:var(--text)">Write a letter to your <strong>future self</strong>. It will be sealed away and returned to you when the time is right. A message from your past  exactly when you need it most.</p>';
  if (readyCount > 0) {
    h += '<div style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;padding:10px 14px;border-radius:10px;margin:10px 0;font-weight:700;font-size:16px">?? ' + readyCount + ' capsule' + (readyCount>1?'s are':' is') + ' ready to open!</div>';
  }
  h += '<button class="btn btn-primary" onclick="showNewCapsule()" style="margin-top:6px">&#128230; Seal a New Letter</button></div>';
  if (!D.timeCapsules.length) {
    h += '<div class="card"><div class="empty-state">No time capsules yet. Write a letter to your future self  you\'ll thank yourself later.</div></div>';
  } else {
    var sealed = D.timeCapsules.filter(function(c){return Date.now() < c.unlockAt || !c.unlocked});
    var opened = D.timeCapsules.filter(function(c){return c.unlocked});
    if (sealed.length) {
      h += '<h3 style="font-size:14px;font-weight:700;color:var(--muted);margin:12px 0 4px">?? Sealed (' + sealed.length + ')</h3>';
      for (var i=0;i<D.timeCapsules.length;i++) {
        var c = D.timeCapsules[i];
        var isReady = Date.now() >= c.unlockAt && !c.unlocked;
        var isSealed = !c.unlocked;
        if (!isSealed) continue;
        var daysLeft = Math.ceil((c.unlockAt - Date.now()) / 86400000);
        h += '<div class="card capsule-card' + (isReady?' ready':'') + '" onclick="' + (isReady ? 'openCapsuleAnimation('+i+')' : '') + '">';
        h += '<div style="display:flex;align-items:center;gap:10px">';
        h += '<div style="font-size:28px">' + (isReady ? '&#128236;' : '&#128274;') + '</div>';
        h += '<div style="flex:1"><div style="font-weight:600;font-size:14px">' + c.title.replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</div>';
        h += '<div style="font-size:11px;color:var(--muted)">' + (isReady ? '<span style="color:var(--accent);font-weight:600">Ready to open!</span>' : 'Opens ' + new Date(c.unlockAt).toLocaleDateString() + ' (' + daysLeft + ' days)') + '</div></div>';
        h += '<button class="btn btn-sm btn-danger" onclick="event.stopPropagation();if(confirm(\'Delete this capsule?\')){D.timeCapsules.splice('+i+',1);saveData()}" style="padding:2px 6px;font-size:10px;width:auto">&#10005;</button>';
        h += '</div></div>';
      }
    }
    if (opened.length) {
      h += '<h3 style="font-size:14px;font-weight:700;color:var(--muted);margin:12px 0 4px">&#128220; Opened (' + opened.length + ')</h3>';
      for (var i=0;i<D.timeCapsules.length;i++) {
        var c = D.timeCapsules[i];
        if (!c.unlocked) continue;
        h += '<div class="card capsule-card" onclick="showOpenedCapsule('+i+')">';
        h += '<div style="display:flex;align-items:center;gap:10px">';
        h += '<div style="font-size:28px">&#128220;</div>';
        h += '<div style="flex:1"><div style="font-weight:600;font-size:14px">' + c.title.replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</div>';
        h += '<div style="font-size:11px;color:var(--muted)">Opened ' + (c.openedAt ? new Date(c.openedAt).toLocaleDateString() : '') + ' &middot; Sealed ' + new Date(c.createdAt).toLocaleDateString() + '</div></div></div></div>';
      }
    }
  }
  return h;
}
function showNewCapsule() {
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  var now = new Date();
  var durations = [
    {label:'1 Month', val:1},
    {label:'3 Months', val:3},
    {label:'6 Months', val:6},
    {label:'1 Year', val:12}
  ];
  var durOpts = '';
  for (var i=0;i<durations.length;i++) {
    durOpts += '<button class="btn btn-sm btn-outline" data-months="'+durations[i].val+'" onclick="[].forEach.call(this.parentNode.children,function(b){b.className=\'btn btn-sm btn-outline\'});this.className=\'btn btn-sm btn-primary\';document.getElementById(\'capsule-dur\').value='+durations[i].val+'" style="flex:1;font-size:11px">'+durations[i].label+'</button>';
  }
  overlay.innerHTML = '<div class="overlay-content" style="max-width:420px"><div style="text-align:center;margin-bottom:10px"><div style="font-size:40px">&#128230;</div><h3 style="font-size:18px;font-weight:700;margin:4px 0">Seal a Letter to Your Future Self</h3><p style="font-size:12px;color:var(--muted)">This will be kept locked away until the time is right.</p></div><input type="text" id="capsule-title" placeholder="Give your letter a title..." style="margin-bottom:6px"><textarea id="capsule-message" placeholder="Write your message..." style="min-height:100px;margin-bottom:6px"></textarea><div style="font-size:12px;font-weight:600;color:var(--muted);margin-bottom:4px">When should this be returned?</div><div style="display:flex;gap:4px;margin-bottom:10px" id="dur-options">'+durOpts+'</div><input type="hidden" id="capsule-dur" value="1"><button class="btn btn-primary" onclick="saveNewCapsule()" style="width:100%">&#128230; Seal It</button><button class="btn btn-outline btn-sm" onclick="this.closest(\'.overlay\').remove()" style="margin-top:6px;width:100%">Cancel</button></div>';
  document.body.appendChild(overlay);
  setTimeout(function(){
    var first = overlay.querySelector('#dur-options .btn');
    if (first) first.className = 'btn btn-sm btn-primary';
  }, 50);
}
function saveNewCapsule() {
  var title = document.getElementById('capsule-title');
  var msg = document.getElementById('capsule-message');
  var dur = document.getElementById('capsule-dur');
  if (!title || !title.value.trim()) { alert('Give your letter a title.'); return; }
  if (!msg || !msg.value.trim()) { alert('Write something to your future self.'); return; }
  var months = parseInt(dur ? dur.value : 1);
  var unlock = new Date();
  unlock.setMonth(unlock.getMonth() + months);
  D.timeCapsules.push({
    id: Date.now(),
    title: title.value.trim(),
    message: msg.value.trim(),
    createdAt: Date.now(),
    unlockAt: unlock.getTime(),
    unlocked: false,
    openedAt: null
  });
  saveData();
  var overlay = title.closest('.overlay');
  if (overlay) overlay.remove();
}
function showOpenedCapsule(idx) {
  var c = D.timeCapsules[idx];
  if (!c) return;
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = '<div class="overlay-content" style="max-width:420px;text-align:center"><div style="font-size:36px">&#128220;</div><h3 style="font-size:18px;font-weight:700;margin:4px 0">' + c.title.replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</h3><div style="font-size:11px;color:var(--muted);margin-bottom:8px">Sealed ' + new Date(c.createdAt).toLocaleDateString() + ' &middot; Opened ' + (c.openedAt ? new Date(c.openedAt).toLocaleDateString() : '') + '</div><div class="card" style="text-align:left;font-size:14px;line-height:1.7;white-space:pre-wrap">' + c.message.replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>') + '</div><button class="btn btn-outline" onclick="this.closest(\'.overlay\').remove()" style="margin-top:10px">Close</button></div>';
  document.body.appendChild(overlay);
}
function openCapsuleAnimation(idx) {
  var c = D.timeCapsules[idx];
  if (!c) return;
  c.unlocked = true;
  c.openedAt = Date.now();
  saveData();
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = '<div class="overlay-content" style="max-width:440px;text-align:center;padding:24px"><div style="font-size:60px;animation:chestShake 1.5s ease forwards">&#128230;</div><div style="font-size:16px;font-weight:700;color:var(--accent);margin:6px 0">Your Time Capsule Has Arrived!</div><div style="font-size:13px;color:var(--muted);margin-bottom:10px">This message was kept safe for you. Here\'s a letter from your past.</div><div style="font-size:40px;animation:letterReveal .8s ease .6s both">&#128140;</div><div style="font-weight:700;font-size:18px;margin:6px 0;animation:letterReveal .8s ease .8s both">' + c.title.replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</div><div class="card" style="text-align:left;font-size:14px;line-height:1.7;white-space:pre-wrap;animation:letterReveal .8s ease 1s both">' + c.message.replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>') + '</div><div style="display:flex;gap:6px;margin-top:12px;animation:letterReveal .6s ease 1.4s both"><div style="flex:1;font-size:12px;color:var(--muted)">Sealed ' + new Date(c.createdAt).toLocaleDateString() + '</div><button class="btn btn-primary btn-sm" onclick="this.closest(\'.overlay\').remove();render()" style="width:auto">&#10003; Received</button></div></div>';
  document.body.appendChild(overlay);
}


// ====== ONBOARDING TUTORIAL ======
var ONBOARDING_STEPS = [
  {icon:'\u2694',kicker:'Your challenge',title:'What would you like to change?',
   desc:'Choose the challenge you\u2019re ready to take on. You can adjust this anytime.',
   kind:'chips',key:'addictionType',req:true},
  {icon:'\U0001F5D3',kicker:'Your start date',title:'When did you decide to begin?',
   desc:'Pick today if you\u2019re starting now — or backdate to the day you last quit. Your streak starts here.',
   kind:'quitdate',req:true},
  {icon:'\U0001F3AF',kicker:'Your goals',title:'What are you working toward?',
   desc:'Select a few goals so you can watch them come to life. You can add more later.',
   kind:'goals',key:'goals'},
  {icon:'\U0001F30A',kicker:'Your triggers',title:'What makes it hardest?',
   desc:'Naming the situations that shake you gives you the footing to meet them.',
   kind:'textarea',key:'triggers'},
  {icon:'\u2693',kicker:'Your strongholds',title:'What keeps you steady on track?',
   desc:'Share the tools and people that hold you up. These become your coping kit.',
   kind:'textarea',key:'track'},
  {icon:'\u2764',kicker:'Your reasons',title:'What are you fighting for?',
   desc:'Your reasons are your anchor when the road gets dark.',
   kind:'textarea',key:'why'},
  {icon:'\U0001F4CB',kicker:'Know where you stand',title:'A quick, honest check-in',
   desc:'A 12-question assessment (about 2 minutes) helps you see where you are. Skip anytime.',
   kind:'assessment'},
  {icon:'\U0001F514',kicker:'Gentle check-ins',title:'Small nudges, big momentum',
   desc:'Optional daily reminders to check in with yourself. You can change these in Settings anytime.',
   kind:'notifications'},
  {icon:'\U0001F319',kicker:'Almost there',title:'Set the mood',
   desc:'Woodland is a bright, airy look. Nightfall is a calm, darker theme.',
   kind:'theme'},
];
var ONBOARDING_STEP = 0;
var ONB_QUIT_DATE = null;
var ONB_APPEARANCE = 'woodland';
function showOnboarding() {
  ONBOARDING_STEP = (D._onboardingStep || 0) < ONBOARDING_STEPS.length ? (D._onboardingStep || 0) : 0;
  ONB_QUIT_DATE = D._onbQuitDate || null;
  ONB_APPEARANCE = 'woodland';
  renderOnboardingStep();
}
function selectOnbChip(btn, key) {
  var all = btn.parentElement.querySelectorAll('.onb-chip');
  for (var i=0;i<all.length;i++) all[i].classList.remove('selected');
  btn.classList.add('selected');
  D[key] = btn.getAttribute('data-v');
  var er = document.getElementById('onb-err');
  if (er) er.textContent = '';
}
function pickOnbTheme(name, el) {
  ONB_APPEARANCE = name;
  var opts = el.parentElement.querySelectorAll('.onb-opt');
  for (var i=0;i<opts.length;i++) opts[i].classList.remove('selectable-selected');
  el.classList.add('selectable-selected');
}

function renderOnboardingStep() {
  var existing = document.getElementById('onboarding-ov');
  if (existing) existing.remove();
  var s = ONBOARDING_STEPS[ONBOARDING_STEP];
  if (!s) {
    finalizeOnboarding();
    return;
  }
  var isLast = ONBOARDING_STEP >= ONBOARDING_STEPS.length - 1;
  var pct = Math.round(((ONBOARDING_STEP + 1) / ONBOARDING_STEPS.length) * 100);
  var body = '';
  function esc(x) { return ('' + x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  if (s.kind === 'chips') {
    body = '<div class="onb-chips">' + ADDICTION_TYPES.map(function(at){
      return '<button data-v="'+at+'" class="onb-chip'+(D.addictionType===at?' selected':'')+'" onclick="selectOnbChip(this,\'addictionType\')">'+at+'</button>';
    }).join('') + '</div>';
  } else if (s.kind === 'quitdate') {
    function ymd(x) { var d = new Date(); if (x) d = new Date(x); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
    body = '<div style="text-align:center">' +
      '<input type="date" id="onb-quitdate" class="onb-date" value="'+ymd(ONB_QUIT_DATE)+'" max="'+ymd(null)+'">' +
      '<div style="font-size:11.5px;color:var(--muted);margin-top:8px;line-height:1.5">'+t('Choose today to start fresh, or select an earlier date if you already quit.')+'</div></div>';
  } else if (s.kind === 'goals') {
    if (!D.recoveryGoals) D.recoveryGoals = [];
    body = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0">' + GOAL_PRESETS.map(function(gp,gi){
      var has = D.recoveryGoals.some(function(g){return g.text === gp.text});
      return '<div class="onb-chip'+(has?' selected':'')+'" style="border-radius:12px;padding:12px 10px;display:flex;align-items:center;gap:8px;text-align:left" data-gi="'+gi+'" onclick="toggleOnbGoal(this,'+gi+')">' +
        '<span style="font-size:16px">'+gp.icon+'</span><span style="font-size:12px;line-height:1.3">'+t(gp.text)+'</span></div>';
    }).join('') + '</div>' +
    '<input type="text" id="onb-goal-custom" placeholder="'+t('Add a custom goal...')+'" style="width:100%;padding:10px 12px;border:1.5px solid var(--border);border-radius:12px;font-size:13px;font-family:inherit;background:var(--card);color:var(--text);outline:none">';
  } else if (s.kind === 'textarea') {
    var placeholders = {
      triggers: t('e.g. Friday nights out, stress at work, arguments, old friends who still drink...'),
      track: t('e.g. Morning walks, journaling, my partner, a phone call when urges hit...'),
      why: t('e.g. My kids, my health, my peace of mind, a future I can be proud of...')
    };
    var cur = D[s.key] ? esc(D[s.key]) : '';
    body = '<textarea id="onb-txt" placeholder="'+(placeholders[s.key]||'')+'" style="width:100%;padding:12px;border:1.5px solid var(--border);border-radius:12px;font-size:13px;min-height:90px;margin:8px 0;font-family:inherit;background:var(--card);color:var(--text);outline:none">'+cur+'</textarea>';
  } else if (s.kind === 'assessment') {
    body = '<div class="onb-opt" onclick="launchOnbAssessment()"><div class="ic">&#128203;</div><div class="tx"><b>'+t('Take the assessment')+'</b><span>'+t('12 quick questions, about 2 minutes, for a snapshot of where you are.')+'</span></div></div>' +
      '<div class="onb-opt" onclick="advanceOnboarding()"><div class="ic">&#128075;</div><div class="tx"><b>'+t('Skip for now')+'</b><span>'+t('You can take it anytime from the Tools menu.')+'</span></div></div>';
  } else if (s.kind === 'notifications') {
    body = '<label class="onb-toggle-row"><span class="tx"><b>'+t('Morning & evening check-ins')+'</b><small>'+t('A gentle nudge to start and end your day reflecting.')+'</small></span><input type="checkbox" id="onb-notif-daily" checked></label>' +
      '<label class="onb-toggle-row"><span class="tx"><b>'+t('Craving support')+'</b><small>'+t('An afternoon note with quick grounding tools.')+'</small></span><input type="checkbox" id="onb-notif-craving" checked></label>';
  } else if (s.kind === 'theme') {
    body = '<div onclick="pickOnbTheme(\'woodland\',this)" class="onb-opt'+(ONB_APPEARANCE==='woodland'?' selectable-selected':'')+'"><div class="ic">\u2600</div><div class="tx"><b>'+t('Woodland')+'</b><span>'+t('Bright and airy, forest light.')+'</span></div></div>' +
      '<div onclick="pickOnbTheme(\'dark\',this)" class="onb-opt'+(ONB_APPEARANCE==='dark'?' selectable-selected':'')+'"><div class="ic">\u2726</div><div class="tx"><b>'+t('Nightfall')+'</b><span>'+t('Calm, deep night colors.')+'</span></div></div>';
  }
  var overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.id = 'onboarding-ov';
  overlay.style.background = 'rgba(0,0,0,0.6)';
  overlay.innerHTML =
    '<div class="onb-card">' +
    '<div class="onb-kicker">'+t(s.kicker)+' &middot; '+(ONBOARDING_STEP+1)+' / '+ONBOARDING_STEPS.length+'</div>' +
    '<div class="onb-icon">'+s.icon+'</div>' +
    '<div class="onb-title">'+t(s.title)+'</div>' +
    '<div style="font-size:13px;color:var(--text);line-height:1.6;margin-bottom:10px;padding:0 2px">'+t(s.desc)+'</div>' +
    body +
    (ONBOARDING_STEP >= 2 ? '<button class="btn btn-outline btn-sm" onclick="finishOnboardingEarly()" style="width:100%;margin-top:6px">'+t('Start now; finish setup later')+'</button>' : '') +
    '<div class="onb-progress"><div class="fill" style="width:'+pct+'%"></div></div>' +
    '<div id="onb-err" class="onb-err"></div>' +
    '<div class="onb-nav">' +
      (ONBOARDING_STEP > 0 ? '<button class="btn btn-sm btn-outline" onclick="ONBOARDING_STEP--;renderOnboardingStep()" style="flex:1">\u2190 '+t('Back')+'</button>' : '') +
      '<button class="btn btn-sm btn-primary" onclick="advanceOnboarding()" style="flex:1;min-height:44px">' + (isLast ? '\u2727 '+t('Begin your journey') : t('Continue')+' \u2192') + '</button>' +
    '</div>' +
    '<button class="onb-close" onclick="closeOnboarding()" aria-label="'+t('Close')+'">\u2715</button>' +
    '</div>';
  document.body.appendChild(overlay);
  var focusEl = overlay.querySelector('textarea, input[type=date], input[type=text]');
  if (focusEl) setTimeout(function(){ focusEl.focus(); }, 120);
}

var ONB_GOALS = {};
function toggleOnbGoal(el, gi) {
  ONB_GOALS[gi] = !ONB_GOALS[gi];
  if (ONB_GOALS[gi]) el.classList.add('selected');
  else el.classList.remove('selected');
}
function launchOnbAssessment() {
  if (D.assessmentTaken) { advanceOnboarding(); return; }
  var ov = document.getElementById('onboarding-ov');
  if (ov) ov.remove();
  D._onboardingStep = ONBOARDING_STEP;
  saveDataSilent();
  window._afterOnbGate = function() {
    window._afterOnbGate = null;
    if (!D._onboardingDone) renderOnboardingStep();
  };
  showAssessmentAfterSignIn();
}

function closeOnboarding() {
  var el = document.getElementById('onboarding-ov');
  if (el) el.remove();
  window._afterOnbGate = null;
  D._onboardingStep = ONBOARDING_STEP;
  D._onbQuitDate = ONB_QUIT_DATE;
  saveDataSilent();
  if (!D.sobriety.startDate) { pg = 'home'; _pageCache = {}; render(); }
}

function finishOnboardingEarly() {
  var dateInput = document.getElementById('onb-quitdate');
  if (dateInput && dateInput.value) ONB_QUIT_DATE = new Date(dateInput.value + 'T00:00:00').getTime();
  if (!D.addictionType) { showToast(t('Choose your challenge first.'), 'warning'); ONBOARDING_STEP = 0; renderOnboardingStep(); return; }
  if (!ONB_QUIT_DATE || !isFinite(ONB_QUIT_DATE)) ONB_QUIT_DATE = D.sobriety.startDate || Date.now();
  var step = ONBOARDING_STEPS[ONBOARDING_STEP];
  if (step && step.kind === 'goals') {
    if (!D.recoveryGoals) D.recoveryGoals = [];
    document.querySelectorAll('#onboarding-ov [data-gi].selected').forEach(function(el){
      var goal = GOAL_PRESETS[parseInt(el.getAttribute('data-gi'),10)];
      if (goal && !D.recoveryGoals.some(function(g){return g.text === goal.text;})) D.recoveryGoals.push({text:goal.text,logs:[]});
    });
    var custom = document.getElementById('onb-goal-custom');
    if (custom && custom.value.trim()) custom.value.split(/[,;]+/).map(function(x){return x.trim()}).filter(Boolean).forEach(function(value){if(!D.recoveryGoals.some(function(g){return g.text===value;}))D.recoveryGoals.push({text:value,logs:[]});});
  } else if (step && step.kind === 'textarea') {
    var textarea = document.getElementById('onb-txt');
    if (textarea) D[step.key] = textarea.value.trim();
  } else if (step && step.kind === 'notifications') {
    var daily = document.getElementById('onb-notif-daily'), craving = document.getElementById('onb-notif-craving');
    if (daily) { D.notifications.morning = daily.checked; D.notifications.evening = daily.checked; }
    if (craving) D.notifications.craving = craving.checked;
  } else if (step && step.kind === 'theme') {
    D.theme = ONB_APPEARANCE === 'dark' ? 'gothic' : 'woodland';
    D.darkMode = ONB_APPEARANCE === 'dark'; applyTheme();
  }
  finalizeOnboarding();
}

function advanceOnboarding() {
  var s = ONBOARDING_STEPS[ONBOARDING_STEP];
  var errEl = document.getElementById('onb-err');
  var er = function(m) { if (errEl) errEl.textContent = m; };
  if (!s) { finalizeOnboarding(); return; }
  if (s.kind === 'chips') {
    if (!D.addictionType) { er(t('Please pick a challenge to start.')); return; }
  } else if (s.kind === 'quitdate') {
    var d = document.getElementById('onb-quitdate');
    var v = d && d.value;
    if (!v) { er(t('Please choose a date.')); return; }
    var t0 = new Date(v + 'T00:00:00').getTime();
    if (isNaN(t0)) { er(t('Please choose a valid date.')); return; }
    if (t0 > Date.now()) { er(t('Your start date can\u2019t be in the future.')); return; }
    ONB_QUIT_DATE = t0;
    D._onbQuitDate = t0;
    saveDataSilent();
  } else if (s.kind === 'goals') {
    if (!D.recoveryGoals) D.recoveryGoals = [];
    var added = 0;
    for (var gi in ONB_GOALS) {
      if (ONB_GOALS[gi]) {
        var tx = GOAL_PRESETS[parseInt(gi)].text;
        if (!D.recoveryGoals.some(function(g){ return g.text === tx; })) { D.recoveryGoals.push({ text: tx, logs: [] }); added++; }
      }
    }
    var cust = document.getElementById('onb-goal-custom');
    if (cust && cust.value.trim()) {
      var cgs = cust.value.split(/[,;]+/).map(function(x){return x.trim()}).filter(Boolean);
      for (var j=0;j<cgs.length;j++) {
        if (!D.recoveryGoals.some(function(g){ return g.text === cgs[j]; })) { D.recoveryGoals.push({ text: cgs[j], logs: [] }); added++; }
      }
    }
    ONB_GOALS = {};
    if (added) saveDataSilent();
  } else if (s.kind === 'textarea') {
    var ta = document.getElementById('onb-txt');
    var val = ta ? ta.value.trim() : '';
    if (s.req && !val) { er(t('This matters \u2014 take a moment to write it down.')); if (ta) ta.focus(); return; }
    D[s.key] = val;
    saveDataSilent();
  } else if (s.kind === 'notifications') {
    var daily = document.getElementById('onb-notif-daily');
    var craving = document.getElementById('onb-notif-craving');
    if (daily) { D.notifications.morning = daily.checked; D.notifications.evening = daily.checked; }
    if (craving) D.notifications.craving = craving.checked;
    saveDataSilent();
    if ((daily && daily.checked) || (craving && craving.checked)) requestNotif();
  } else if (s.kind === 'theme') {
    D.theme = ONB_APPEARANCE === 'dark' ? 'gothic' : 'woodland';
    D.darkMode = ONB_APPEARANCE === 'dark';
    applyTheme();
    saveDataSilent();
  }
  if (ONBOARDING_STEP >= ONBOARDING_STEPS.length - 1) {
    finalizeOnboarding();
    return;
  }
  ONBOARDING_STEP++;
  D._onboardingStep = ONBOARDING_STEP;
  renderOnboardingStep();
}
function finalizeOnboarding() {
  seedOnboardingAnswers();
  D._onboardingDone = true;
  D._onboardingStep = null;
  D._onbQuitDate = null;
  D.sobriety.addictionType = D.addictionType || 'Other';
  D.sobriety.startDate = ONB_QUIT_DATE || Date.now();
  D.theme = D.theme || 'woodland';
  window._afterOnbGate = null;
  pg = 'home'; _pageCache = {};
  saveData(); render();
  setTimeout(function(){ startSoberTimer(); showToast(t('Welcome. Your journey begins today.'), 'success'); }, 300);
}
function seedOnboardingAnswers() {
  if (!D.myWhy) D.myWhy = { reasons: [], createdAt: null };
  if (!D.myWhy.reasons) D.myWhy.reasons = [];
  if (!D.myWhy.createdAt) D.myWhy.createdAt = Date.now();
  if (!D.myWhy.reasons.length) {
    var whyText = D.why || D.fightingFor;
    if (whyText) D.myWhy.reasons.push({ text: whyText, icon: '\u2764', createdAt: Date.now() });
    if (D.hopes) D.myWhy.reasons.push({ text: 'Hope: ' + D.hopes, icon: '\uD83C\uDF3F', createdAt: Date.now() });
  }
  if (D.relapsePlan) {
    function list(v) {
      if (!v) return [];
      return v.split(/[\n,;]+/).map(function(x){return x.trim()}).filter(Boolean);
    }
    var trigs = list(D.triggers || D.triggerSituations);
    var cope = list(D.track || D.stayOnTrack);
    if (!(D.relapsePlan.triggers && D.relapsePlan.triggers.length) && trigs.length) D.relapsePlan.triggers = trigs.slice(0, 10);
    if (!(D.relapsePlan.coping && D.relapsePlan.coping.length) && cope.length) D.relapsePlan.coping = cope.slice(0, 10);
  }
}
function render() {
  if (LOCK_ENABLED) return;
  // Stop live timer when navigating
  if (SOBER_TIMER_ID) { clearInterval(SOBER_TIMER_ID); SOBER_TIMER_ID = null; }
  var app = document.getElementById('app');
  if (!app) return;
  var pages = {
    home: homeHTML, track: trackHTML, care: careHTML, reflect: reflectHTML,
    more: moreHTML, journal: journalHTML,
    reports: reportsHTML, buddy: buddyHTML, coping: copingHTML,
    assessment: assessmentHTML, profile: profileHTML,
    calendar: calendarHTML, seer: seerTowerHTML,
    reminders: remindersHTML, meetings: meetingsHTML,
    insights: insightsHTML, accountability: accountabilityHTML, relapseplan: relapsePlanHTML, relapserescue: relapseRescueHTML, timecapsule: timeCapsuleHTML, achievements: achievementsHTML, mywhy: myWhyHTML,
  };
  if (!_pageCache[pg]) {
    var fn = pages[pg];
    try { _pageCache[pg] = fn ? fn() : (pg = 'home', homeHTML()); } catch(e) { captureRuntimeError('page-render', e && e.message, '', 0, 0, e); _pageCache[pg] = runtimeErrorFallbackHTML(); }
  }
  var curPg = pg;
  var pageChanged = pg !== _lastRenderedPg;
  var motionGroup = {home:0,reflect:1,journal:1,care:2,coping:2,assessment:2,relapseplan:2,relapserescue:2,track:3,calendar:3,reports:3,insights:3,more:4,profile:4,buddy:4,reminders:4,meetings:4,accountability:4,timecapsule:4,achievements:4,mywhy:4,seer:4};
  var previousGroup = motionGroup[_lastRenderedPg];
  var currentGroup = motionGroup[curPg];
  var pageMotion = !pageChanged || previousGroup === undefined || currentGroup === undefined || previousGroup === currentGroup ? 'forward' : (currentGroup > previousGroup ? 'forward' : 'back');
  var pageFamilyMap = {home:'atlas',reflect:'journal',journal:'journal',care:'wellness',coping:'wellness',assessment:'wellness',relapseplan:'wellness',relapserescue:'wellness',track:'history',calendar:'history',reports:'history',insights:'history',more:'tools',profile:'tools',buddy:'tools',reminders:'tools',meetings:'tools',accountability:'tools',timecapsule:'tools',achievements:'tools',mywhy:'tools',seer:'tools'};
  var pageFamily = pageFamilyMap[curPg] || 'atlas';
  function doRender() {
    if (pg !== curPg) return;
    window.scrollTo(0, 0);
    app.classList.toggle('suppress-anim', !pageChanged);
    _lastRenderedPg = curPg;
    app.setAttribute('data-page-motion', pageMotion);
    app.setAttribute('data-current-page', curPg);
    app.setAttribute('data-page-family', pageFamily);
    app.innerHTML = _pageCache[curPg];
    var announcer = document.getElementById('page-announcer');
    var heading = app.querySelector('h1,h2,.page-title');
    if (announcer && pageChanged) announcer.textContent = heading ? heading.textContent.trim() : curPg;
    if (curPg === 'assessment') { var qq = document.getElementById('quiz'); if (qq) renderQuizQuestion(0); }
    if (curPg === 'buddy' && typeof checkPartnerReportAdmin === 'function') checkPartnerReportAdmin();
    if (curPg === 'buddy' && typeof restoreRandomPartnerSearch === 'function') restoreRandomPartnerSearch();
    [].forEach.call(document.querySelectorAll('.tab'),function(t){
      var tp = t.getAttribute('data-page');
      t.classList.toggle('active', tp === curPg || (tp === 'more' && MORE_SUB_PAGES.indexOf(curPg) !== -1) || (tp === 'reflect' && REFLECT_SUB_PAGES.indexOf(curPg) !== -1) || (tp === 'care' && CARE_SUB_PAGES.indexOf(curPg) !== -1));
    });
    document.getElementById('tabs').style.display = 'flex';
    var tb = document.querySelector('.top-bar');
    if (tb) tb.style.display = 'flex';
    applyTheme();
    updateTabLabels();
    // Update date in header
    var rh = document.getElementById('journey-header');
    if (rh) {
      if (D.sobriety.startDate) {
        var _jtStage = plantStageInfo()[plantStage()] || {name:'Growing'};
        rh.textContent = t('Day') + ' ' + soberDays() + ' \u00b7 ' + _jtStage.name;
      } else {
        rh.textContent = t('Begin your journey');
      }
    }
    var tbEl = document.getElementById('tools-badge');
    if (tbEl && D.timeCapsules) {
      var ready = D.timeCapsules.filter(function(c){return Date.now() >= c.unlockAt && !c.unlocked}).length;
      tbEl.textContent = ready;
      tbEl.style.display = ready ? 'block' : 'none';
    }
    if (curPg === 'home') { setTimeout(function(){ checkAchievements(); checkPostCrisis(); if (D.sobriety.startDate) startSoberTimer(); }, 500); }
    app.style.opacity = '1';
    app.style.transform = 'translateY(0) scale(1)';
    app._renderTO = null;
  }
  if (app._renderTO) { clearTimeout(app._renderTO); app._renderTO = null; }
  if (app.innerHTML === '') {
    doRender();
  } else {
    app.style.opacity = '0';
    app.style.transform = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'translateY(7px) scale(.997)';
    app._renderTO = setTimeout(doRender, window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 95);
  }
}

function animateCloseOverlay(el) {
  if (!el || el.classList.contains('fade-out')) return;
  el.classList.add('fade-out');
  setTimeout(function(){ if (el.parentNode) el.remove(); }, 150);
}

// ====== SWIPE DOWN TO DISMISS OVERLAYS (iOS sheet feel) ======
var _ovDrag = null;
document.addEventListener('touchstart', function(e) {
  var target = e.target && e.target.closest ? e.target.closest('.overlay-content') : null;
  if (!target) return;
  var t = e.changedTouches[0];
  _ovDrag = { el: target, startY: t.clientY, dy: 0, dragging: false };
}, { passive: true });
document.addEventListener('touchmove', function(e) {
  if (!_ovDrag) return;
  var t = e.changedTouches[0];
  var dy = t.clientY - _ovDrag.startY;
  if (!_ovDrag.dragging) {
    if (dy < 8) return;
    if (_ovDrag.el.scrollTop > 0) return;
    _ovDrag.dragging = true;
    _ovDrag.el.style.transition = 'none';
  }
  dy = Math.max(0, dy);
  _ovDrag.dy = dy;
  _ovDrag.el.style.transform = 'translateY(' + dy + 'px)';
  var ov = _ovDrag.el.closest('.overlay');
  if (ov) ov.style.backgroundColor = 'rgba(0,0,0,' + Math.max(.1, .35 - dy / 900) + ')';
  e.preventDefault();
}, { passive: false });
function _ovDragEnd() {
  if (!_ovDrag) return;
  var d = _ovDrag;
  _ovDrag = null;
  var ov = d.el.closest('.overlay');
  if (d.dy > 80) {
    haptic('light');
    animateCloseOverlay(ov);
    return;
  }
  d.el.style.transition = 'transform .3s cubic-bezier(.22,1,.36,1)';
  d.el.style.transform = 'translateY(0)';
  if (ov) ov.style.backgroundColor = '';
}
document.addEventListener('touchend', _ovDragEnd);
document.addEventListener('touchcancel', _ovDragEnd);

function goTo(p) {
  [].forEach.call(document.querySelectorAll('[id$="-ov"],.overlay'),function(el){animateCloseOverlay(el)});
  if (p !== pg) haptic('light');
  pg = p;
  render();
}

document.getElementById('tabs').addEventListener('click', function(e) {
  var tab = e.target.closest('.tab');
  if (tab) {
    haptic('light');
    [].forEach.call(document.querySelectorAll('.overlay'),function(el){animateCloseOverlay(el)});
    var tp = tab.getAttribute('data-page');
    subPg = '';
    if (tp === 'more' && MORE_SUB_PAGES.indexOf(pg) !== -1) { pg = 'more'; render(); return; }
    if (tp === 'reflect' && REFLECT_SUB_PAGES.indexOf(pg) !== -1) { pg = 'reflect'; render(); return; }
    if (tp === 'care' && CARE_SUB_PAGES.indexOf(pg) !== -1) { pg = 'care'; render(); return; }
    pg = tp;
    render();
  }
});

// ====== OVERLAY ACCESSIBILITY ======
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    var ov = document.querySelector('.overlay:not(.fade-out)');
    if (ov) { animateCloseOverlay(ov); e.preventDefault(); }
  }
});
// Auto-add ARIA attributes to new overlays
var _ovObs = new MutationObserver(function(muts) {
  for (var mi = 0; mi < muts.length; mi++) {
    for (var ni = 0; ni < (muts[mi].addedNodes || []).length; ni++) {
      var n = muts[mi].addedNodes[ni];
      if (n.nodeType === 1 && n.classList && n.classList.contains('overlay')) {
        n.setAttribute('role', 'dialog');
        n.setAttribute('aria-modal', 'true');
        if (!n.hasAttribute('aria-label') && !n.hasAttribute('aria-labelledby')) {
          var title = n.querySelector('h1,h2,h3,[role="heading"]');
          if (title) { if (!title.id) title.id = 'dialog-title-' + Date.now() + '-' + ni; n.setAttribute('aria-labelledby',title.id); }
          else n.setAttribute('aria-label','Dialog');
        }
      }
    }
  }
});
setTimeout(function() {
  var appEl = document.getElementById('app');
  if (appEl) { _ovObs.observe(appEl.parentNode || document.body, { childList: true, subtree: true }); }
}, 1000);

// ====== PWA INSTALL ======
var _installPrompt = null;
window.addEventListener('beforeinstallprompt', function(e) { e.preventDefault(); _installPrompt = e; });
function promptInstall() {
  if (_installPrompt) { _installPrompt.prompt(); _installPrompt.userChoice.then(function(){ _installPrompt = null; }); return; }
  var isSafari = /iphone|ipad|ipod/i.test(navigator.userAgent) && /safari/i.test(navigator.userAgent);
  if (isSafari) {
    alert(t('On iPhone: Tap the Share button (square with arrow) at the bottom of Safari, then scroll down and tap "Add to Home Screen".\n\nName it "Re.Claim" and tap "Add" in the top right.'));
  } else {
    alert(t('Open this page in your browser menu and select "Add to Home Screen" or "Install App".'));
  }
}
function installCardHTML() {
  if (_appInstalled) return '';
  var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (typeof navigator !== 'undefined' && navigator.standalone) || false;
  if (isStandalone) return '';
  if (localStorage.getItem('rc_install_dismissed')) return '';
  return '<div id="install-card" class="card" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px dashed var(--primary);background:linear-gradient(135deg,rgba(58,122,46,.08),var(--card))">'
    + '<div style="font-size:26px;line-height:1">&#128242;</div>'
    + '<div style="flex:1;cursor:pointer" onclick="promptInstall()"><div style="font-weight:800;font-size:14px">' + t('Add Re.Claim to your Home Screen') + '</div><div style="font-size:12px;color:var(--muted)">' + t('Works offline and opens like an app') + '</div></div>'
    + '<span style="font-size:20px;color:var(--muted);cursor:pointer" onclick="promptInstall()">&#8250;</span>'
    + '<button class="btn btn-sm" onclick="dismissInstallCard()" style="width:auto;padding:4px 8px;font-size:14px;line-height:1;background:none;border:none;color:var(--muted);cursor:pointer;margin:0">&times;</button>'
    + '</div>';
}
function dismissInstallCard() {
  localStorage.setItem('rc_install_dismissed', '1');
  var card = document.getElementById('install-card');
  if (card) card.remove();
}
function consentCardHTML() {
  if (D._consentAcked || D._consentDismissed) return '';
  return '<div id="consent-card" class="card" style="border-left:4px solid var(--accent);padding:14px;margin-bottom:8px">' +
    '<div style="font-weight:800;font-size:14px;margin-bottom:6px">'+t('Welcome to Re.Claim')+'</div>' +
    '<p style="font-size:12px;color:var(--muted);line-height:1.6;margin-bottom:10px">'+t('By continuing you confirm you are 18 or older and agree to our')+' <a href="terms.html" target="_blank" rel="noopener" style="color:var(--primary)">'+t('Terms')+'</a> '+t('and')+' <a href="privacy.html" target="_blank" rel="noopener" style="color:var(--primary)">'+t('Privacy Policy')+'</a>. '+t('Re.Claim is a support tool, not a substitute for professional medical care. If you are experiencing a crisis, use SOS or call 988.')+'</p>' +
    '<button class="btn btn-primary btn-sm" onclick="acceptConsent()" style="width:100%">'+t('I\u2019m 18+ and I agree')+'</button>' +
    '<button class="btn btn-outline btn-sm" onclick="declineConsent()" style="width:100%;margin-top:6px">'+t('Remind me later')+'</button>' +
    '</div>';
}
function acceptConsent() {
  D._consentAcked = true;
  saveData();
  delete _pageCache['home'];
  render();
}
function declineConsent() {
  D._consentDismissed = true;
  saveData();
  delete _pageCache['home'];
  render();
}
function backupCardHTML() {
  if (AUTH_USER) return '';
  if (D._backupPromptDismissed) return '';
  var days = soberDays();
  if (!days || days < 14) return '';
  var last = D._lastBackupPrompt || 0;
  if (D._backupPromptSeenAt && (Date.now() - D._backupPromptSeenAt < 3 * 86400000)) return '';
  return '<div id="backup-card" class="card" style="border-left:4px solid #8a7a6a;padding:14px;margin-bottom:8px">' +
    '<div style="font-weight:800;font-size:14px;margin-bottom:4px">'+t('Back up your journey')+'</div>' +
    '<p style="font-size:12px;color:var(--muted);line-height:1.6;margin-bottom:10px">'+t('Day')+' '+days+' '+t('in \u2014 nice work. So far your data lives only on this device. Export a copy, or sign in for automatic cloud sync, so your streak and journal are never lost.')+'</p>' +
    '<button class="btn btn-primary btn-sm" onclick="backupCTA(\'export\')" style="width:100%">'+t('Export my data')+'</button>' +
    '<button class="btn btn-outline btn-sm" onclick="backupCTA(\'sync\')" style="width:100%;margin-top:6px">'+t('Sign in for cloud sync')+'</button>' +
    '<button class="btn btn-outline btn-sm" onclick="backupCTA(\'later\')" style="width:100%;margin-top:6px">'+t('Not now')+'</button>' +
    '</div>';
}
function backupCTA(kind) {
  D._lastBackupPrompt = Date.now();
  D._backupPromptSeenAt = Date.now();
  saveData();
  if (kind === 'export') { exportData(); delete _pageCache['home']; render(); }
  else if (kind === 'sync') { showSignIn(); }
  else { delete _pageCache['home']; render(); }
}
// ====== INIT ======
applyTheme();
var connEl = document.getElementById('conn-status');
function updateConnStatus() {
  if (!connEl) return;
  if (!navigator.onLine) { connEl.style.display = 'block'; return; }
  if (typeof DB !== 'undefined' && DB) {
    try { DB.enableNetwork().then(function(){ if (navigator.onLine) connEl.style.display = 'none'; }).catch(function(){ if (navigator.onLine) connEl.style.display = 'block'; }); } catch(e) { connEl.style.display = 'block'; console.warn('enableNetwork threw:', e); }
  } else {
    connEl.style.display = 'block';
    connEl.querySelector('span').textContent = '\u26A0 ' + t('No database connection');
  }
}
window.addEventListener('online', function() {
  updateConnStatus();
  if (AUTH_EMAIL && firebase && firebase.auth().currentUser) {
    showToast('Connection restored. Syncing...', 'info');
    syncToFirestore();
  }
});
window.addEventListener('offline', function(){ if (connEl) { connEl.style.display = 'block'; connEl.querySelector('span').textContent = '\u26A0 ' + t('No connection — changes saved locally'); } });
if (!navigator.onLine && connEl) connEl.style.display = 'block';
if (AUTH_USER && !isLockSet()) {
  document.body.classList.add('logged-in');
  try { render(); } catch(e) { captureRuntimeError('startup-render', e && e.message, '', 0, 0, e); document.getElementById('app').innerHTML = runtimeErrorFallbackHTML(); }
  loadFromFirestore(function(cloudData) {
    if (cloudData && cloudData.joinDate) { D = cloudData; saveData(); }
  });
} else {
  showSignIn();
}
