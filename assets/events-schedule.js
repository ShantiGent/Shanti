(function (global, factory) {
  var api = factory(global);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else global.ShantiEvents = api;
})(typeof window !== 'undefined' ? window : this, function (global) {
  'use strict';

  var EMPTY_MESSAGE = 'No upcoming dances have been announced yet. New dates will appear here soon.';

  function brusselsParts(value) {
    var date = new Date(value == null ? Date.now() : value);
    var parts = {};
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(date).forEach(function (p) { parts[p.type] = p.value; });
    parts.hour = String(Number(parts.hour) % 24).padStart(2, '0');
    return parts;
  }

  function brusselsToday(now) {
    var p = brusselsParts(now);
    return p.year + '-' + p.month + '-' + p.day;
  }

  // Events remain upcoming throughout their day and become past at the next
  // midnight in Brussels, including on daylight-saving transition days.
  function endOfDay(day) {
    var noon = new Date(day + 'T12:00:00Z');
    var p = brusselsParts(noon.getTime());
    var local = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
    var offset = Math.round((local - noon.getTime()) / 60000);
    var abs = Math.abs(offset);
    return day + 'T23:59:59' + (offset < 0 ? '-' : '+') +
      String(Math.floor(abs / 60)).padStart(2, '0') + ':' + String(abs % 60).padStart(2, '0');
  }

  function dayOf(value) {
    var m = /^(\d{4}-\d{2}-\d{2})/.exec(value || '');
    return m ? m[1] : '';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function attr(tag, name) {
    var m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag);
    return m ? m[1] : '';
  }

  function emptyHtml() {
    return '<p class="events-empty" style="grid-column:1/-1;text-align:center;margin:1.5rem 0;font-family:Georgia,serif;font-size:1rem;color:#6b5a48">' + EMPTY_MESSAGE + '</p>';
  }

  function sortCards(cards, descending) {
    return cards.map(function (card, index) { return { card: card, index: index }; })
      .sort(function (a, b) {
        var ad = a.card.day, bd = b.card.day;
        if (ad && bd && ad !== bd) return (ad < bd ? -1 : 1) * (descending ? -1 : 1);
        if (ad && !bd) return -1;
        if (!ad && bd) return 1;
        return a.index - b.index;
      }).map(function (x) { return x.card; });
  }

  function partition(cards, now) {
    var today = brusselsToday(now);
    var future = [], past = [];
    cards.forEach(function (card) {
      if (!card.day) {
        (card.original === 'past' ? past : future).push(card);
      } else if (card.day < today) {
        past.push(card);
      } else {
        future.push(card);
      }
    });
    return { future: sortCards(future, false), past: sortCards(past, true) };
  }

  function findPanel(html, id) {
    var re = /<div\b[^>]*>/g, m, start = null;
    while ((m = re.exec(html))) {
      if (attr(m[0], 'id') === id) { start = m; break; }
    }
    if (!start) return null;
    var depth = 1, tags = /<\/?div\b[^>]*>/gi;
    tags.lastIndex = re.lastIndex;
    var contentStart = re.lastIndex;
    while ((m = tags.exec(html))) {
      if (/^<\/div/i.test(m[0])) depth--; else depth++;
      if (depth === 0) return { start: contentStart, end: m.index };
    }
    return null;
  }

  function renderSomatic(html, now) {
    var f = findPanel(html, 'future-events'), p = findPanel(html, 'past-events');
    if (!f || !p) return html;
    var cards = [], valid = true;
    [['future', f], ['past', p]].forEach(function (entry) {
      var content = html.slice(entry[1].start, entry[1].end);
      var rest = content.replace(/<figure\b[^>]*>[\s\S]*?<\/figure>/g, function (figure) {
        var opening = /^<figure\b[^>]*>/.exec(figure)[0];
        var end = attr(opening, 'data-event-end');
        var day = dayOf(end);
        if (!day) {
          day = dayOf(attr(figure, 'data-name'));
          if (day) figure = figure.replace(opening, opening.slice(0, -1) + ' data-event-end="' + endOfDay(day) + '">');
        }
        cards.push({ html: figure, day: day, original: entry[0] });
        return '';
      }).replace(/<p class="events-empty"[^>]*>[\s\S]*?<\/p>/g, '');
      if (rest.trim()) valid = false;
    });
    // Preserve unexpected content rather than dropping it.
    if (!valid) return html;
    var groups = partition(cards, now);
    function contents(list, empty) {
      var body = list.map(function (c) { return '    ' + c.html; });
      if (empty && !list.length) body.push('    ' + emptyHtml());
      return '\n' + (body.length ? body.join('\n') + '\n' : '') + '  ';
    }
    var replacements = [
      { panel: f, value: contents(groups.future, true) },
      { panel: p, value: contents(groups.past, false) }
    ].sort(function (a, b) { return b.panel.start - a.panel.start; });
    replacements.forEach(function (r) {
      html = html.slice(0, r.panel.start) + r.value + html.slice(r.panel.end);
    });
    return html;
  }

  function aboutState(events, now) {
    var today = brusselsToday(now);
    var first = -1;
    for (var i = 0; i < events.length; i++) {
      if (events[i].date >= today) { first = i; break; }
    }
    var max = Math.max(0, events.length - 2);
    // If only one dance remains, start with that dance rather than a past one.
    if (first >= 0 && first > max) max = first;
    var start = first < 0 ? events.length : first;
    return {
      today: today,
      none: first < 0,
      start: start,
      max: max,
      initial: first < 0 ? max : first
    };
  }

  function aboutCard(ev, idx, initial) {
    return '<a class="flyer-card" data-event-end="' + escapeHtml(endOfDay(ev.date)) + '" href="../somatic-tribal-ecstatic-dance/?flyer=' + encodeURIComponent(ev.date) + '" title="' +
      escapeHtml(ev.label + ' — ' + ev.dj + ' (Open Somatic Tribal Ecstatic Dance)') + '">' +
      '<span class="flyer-img-wrap"><img src="' + escapeHtml(ev.img) + '" alt="' + escapeHtml(ev.dj + ' — ' + ev.label) + '"' +
      (Math.abs(idx - initial) <= 3 ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"></span>' +
      '<span class="flyer-meta"><span class="flyer-date">' + escapeHtml(ev.label) + '</span>' +
      '<span class="flyer-dj">' + escapeHtml(ev.dj) + '</span></span></a>';
  }

  function renderAbout(html, now) {
    var match = /var EVENTS = (\[[\s\S]*?\]);/.exec(html);
    if (!match || html.indexOf('<div class="flyer-track" id="flyer-track"></div>') < 0) return html;
    var events = [];
    // Read the page's existing literal event list without executing page scripts.
    var re = /\{\s*date:\s*'(\d{4}-\d{2}-\d{2})',\s*label:\s*'((?:\\.|[^'\\])*)',\s*dj:\s*'((?:\\.|[^'\\])*)',\s*img:\s*'((?:\\.|[^'\\])*)'\s*\}/g;
    var m;
    function unquote(v) { return v.replace(/\\(['\\])/g, '$1'); }
    while ((m = re.exec(match[1]))) {
      events.push({ date: m[1], label: unquote(m[2]), dj: unquote(m[3]), img: unquote(m[4]) });
    }
    // Fall back to the existing client rendering if a future entry uses another format.
    var count = (match[1].match(/\bdate\s*:/g) || []).length;
    if (!events.length || events.length !== count) return html;
    events.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var state = aboutState(events, now);
    var cards = events.map(function (ev, idx) { return aboutCard(ev, idx, state.initial); }).join('');
    var transform = 'translate3d(calc(' + (-state.initial * 50) + '% - ' + (state.initial * 6) + 'px), 0, 0)';
    html = html.replace('<div class="flyer-track" id="flyer-track"></div>', function () {
      return '<div class="flyer-track" id="flyer-track" style="transition:none;transform:' + transform + '">' + cards + '</div>';
    });
    if (state.none) {
      html = html.replace('<h2 id="events-heading" class="events-heading">Upcoming Events</h2>', '<h2 id="events-heading" class="events-heading is-past">Past Events</h2>');
      html = html.replace('<div class="flyer-stage">', function () {
        return '<div class="about-events-empty">' + emptyHtml() + '</div>\n    <div class="flyer-stage">';
      });
    }
    return html;
  }

  var api = {
    brusselsToday: brusselsToday,
    endOfDay: endOfDay,
    renderSomatic: renderSomatic,
    renderAbout: renderAbout,
    aboutState: aboutState,
    emptyHtml: emptyHtml
  };

  if (typeof document === 'undefined') return api;

  function updateSomatic() {
    var future = document.getElementById('future-events');
    var past = document.getElementById('past-events');
    if (!future || !past) return;
    var cards = [];
    [['future', future], ['past', past]].forEach(function (entry) {
      Array.prototype.forEach.call(entry[1].querySelectorAll(':scope > figure'), function (figure) {
        var day = dayOf(figure.getAttribute('data-event-end'));
        if (!day) {
          var button = figure.querySelector('[data-name]');
          day = button ? dayOf(button.getAttribute('data-name')) : '';
          if (day) figure.setAttribute('data-event-end', endOfDay(day));
        }
        cards.push({ node: figure, day: day, original: entry[0] });
      });
    });
    var groups = partition(cards, Date.now());

    function place(panel, list, empty) {
      var desired = list.map(function (c) { return c.node; });
      var message = panel.querySelector(':scope > .events-empty');
      if (empty && !list.length) {
        if (!message) {
          var holder = document.createElement('div');
          holder.innerHTML = emptyHtml();
          message = holder.firstChild;
        }
        desired.push(message);
      } else if (message) {
        message.remove();
      }
      desired.forEach(function (node, index) {
        var current = panel.children[index];
        if (current !== node) panel.insertBefore(node, current || null);
      });
    }
    place(future, groups.future, true);
    place(past, groups.past, false);
  }

  var lastDay = '';
  // Keep callbacks across SPA navigations, which reload this shared script.
  api.onAbout = function (callback) { global.__shantiAboutEvents = callback; };

  function update() {
    var today = brusselsToday();
    updateSomatic();
    var aboutCallback = global.__shantiAboutEvents;
    if (aboutCallback && aboutCallback.day !== today) {
      var root = document.getElementById('about-events-showcase');
      if (root && root === aboutCallback.root) aboutCallback.refresh();
      else global.__shantiAboutEvents = null;
    }
    lastDay = today;
  }
  api.update = update;

  updateSomatic();

  var about = document.getElementById('about-events-showcase');
  if (about) about.dispatchEvent(new Event('shanti:events-ready'));

  if (!global.__shantiEventsWatching) {
    global.__shantiEventsWatching = true;
    lastDay = brusselsToday();
    setInterval(function () {
      if (brusselsToday() !== lastDay) global.ShantiEvents.update();
    }, 15000);
  }

  function resume() { global.ShantiEvents.update(); }
  global.addEventListener('pageshow', resume);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) resume();
  });
  // The page's SPA navigation re-executes this script; this also handles cached pages.
  global.addEventListener('shanti:after-page-swap', function () {
    global.ShantiEvents.update();
  });

  return api;
});
