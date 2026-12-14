/* ==========================================================================
   main.js — renders the page from assets/content.js.
   You should not need to touch this file to change wording or ordering.
   ========================================================================== */
(function () {
  "use strict";

  /* --------------------------------------------------------- link options
     Everything a guest link can carry. Read once, at boot, from the query
     string, so different groups can be sent different versions of the same
     page without a second copy of it existing anywhere.

       ?lang=it     open in Italian (also ?lang=en). Beats whatever a
                    previous visit chose, and is written through to the
                    toggle's memory so it sticks. With no parameter and no
                    previous visit the site opens in English.
       ?f=11        show the Friday pre-drinks card: the 11th, the date of
                    the drinks. Any other value of f takes it away again.
                    An override on top of the password, which is the real
                    mechanism; see the Friday block further down.
       ?k=<word>    skip the password gate, with whichever entitlement that
                    password carries (handled further down).                */
  var PARAMS = (function () {
    try { return new URLSearchParams(location.search); } catch (e) { return null; }
  })();
  function param(name) { return PARAMS ? PARAMS.get(name) : null; }

  /* ------------------------------------------------------------ language */
  /* English unless something says otherwise. The browser's own language is
     deliberately not consulted: an Italian speaker sent the English link
     should get the English link, and the toggle is right there. */
  var LANGS = ["en", "it"];
  var lang = (function () {
    var q = (param("lang") || param("l") || "").toLowerCase().slice(0, 2);
    if (LANGS.indexOf(q) > -1) {
      try { localStorage.setItem("os-lang", q); } catch (e) {}
      return q;
    }
    try { var s = localStorage.getItem("os-lang"); if (LANGS.indexOf(s) > -1) return s; } catch (e) {}
    return "en";
  })();

  /* -------------------------------------------------------------- Friday
     The Friday pre-drinks card is hidden unless a guest has been given it.
     Two ways to give it, in order of authority:

       the password   whoever comes in on gate.fridayPassword has it, this
                      visit and every later one, because the gate already
                      remembers which password opened it. One word to send,
                      and it survives a bookmark, a retyped address, or a
                      messaging app that eats the query string.
       ?f=11          the date of the drinks. Remembered too. Any other
                      value of f takes the parameter grant away; it cannot
                      take the password grant away, because the password is
                      the stronger statement of the two.

     Neither is a secret. Both words live in content.js, which is public, and
     anyone can type ?f=11. This decides what a guest is shown, not what a
     guest could find out. See the README.                                  */
  var FRIDAY_KEY  = "os-friday";
  var fridayParam = false;   /* this tab, even if localStorage is unavailable */

  function grantFriday(on) {
    fridayParam = !!on;
    try {
      if (on) localStorage.setItem(FRIDAY_KEY, "1");
      else    localStorage.removeItem(FRIDAY_KEY);
    } catch (e) {}
  }
  (function () {
    var f = param("f");
    if (f != null) grantFriday(String(f).trim() === "11");
  })();

  function showFriday() {
    if (fridayParam) return true;
    try {
      if (localStorage.getItem(FRIDAY_KEY) === "1") return true;
      var fp = normalise(SITE.gate && SITE.gate.fridayPassword);
      if (fp && localStorage.getItem(GATE_KEY) === fp) return true;
    } catch (e) {}
    return false;
  }

  /* t() takes either a plain string or {en,it} and returns the right one,
     falling back to English when a translation is missing. */
  function t(v) {
    if (v == null) return "";
    if (typeof v === "string") return v;
    return v[lang] || v.en || "";
  }
  function tList(v) {
    var out = t(v);
    return Array.isArray(out) ? out : (Array.isArray(v) ? v : [out]).filter(Boolean);
  }
  /* Returns the Italian variant only when we are showing English, so bilingual
     blocks can optionally show both. Currently unused but kept for later. */

  /* ----------------------------------------------------------- utilities */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else n.setAttribute(k, v);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  /* Paragraphs. A [text](url) in a string becomes a link that opens in a
     new tab; everything else is plain text, never parsed as HTML. */
  function paras(list, cls) {
    return tList(list).map(function (s) {
      var parts = String(s).split(/\[([^\]]+)\]\((https?:[^)\s]+)\)/);
      if (parts.length === 1) return el("p", { class: cls, text: s });
      var kids = [];
      for (var i = 0; i < parts.length; i++) {
        if (i % 3 === 0) { if (parts[i]) kids.push(document.createTextNode(parts[i])); }
        else if (i % 3 === 1) kids.push(el("a", { class: "inline-link", href: parts[i + 1],
                                                  target: "_blank", rel: "noopener", text: parts[i] }));
      }
      return el("p", { class: cls }, kids);
    });
  }
  /* An <img> from images/ that quietly removes itself if the file is
     missing, so a typo or a not-yet-uploaded file never shows a broken icon. */
  function art(file, cls, alt) {
    if (!file) return null;
    /* Deliberately not lazy. These images carry no width/height attributes,
       so they lay out at zero height until decoded, and a lazy image with no
       reserved space never enters the viewport to trigger its own load. It
       also means a missing file fires error immediately and removes itself
       instead of flashing a broken icon halfway down the page. */
    var img = el("img", { class: cls, src: "images/" + file, alt: alt || "",
                          loading: "eager", decoding: "async" });
    if (!alt) img.setAttribute("aria-hidden", "true");
    img.addEventListener("error", function () {
      if (img.parentNode) img.parentNode.removeChild(img);
    });
    return img;
  }

  /* The nav wordmark and the hero, and nowhere else. Every other ampersand
     on the page is left as the plain character its surrounding face draws.
     These two are the lockup, so they get the italic Fraunces "et" set once
     in .amp, at the nav's optical size, and cannot drift apart. */
  function coupleMark(a, b) {
    return [
      document.createTextNode(a),
      el("span", { class: "amp", text: "&" }),
      document.createTextNode(b)
    ];
  }

  /* Motifs cycle through SITE.motifs and alternate sides down the page. */
  var motifTurn = 0;
  function nextMotif() {
    var list = SITE.motifs || [];
    if (!list.length) return null;
    var side = motifTurn % 2 ? "right" : "left";
    var file = list[motifTurn % list.length];
    motifTurn++;
    return art(file, "motif motif-" + side);
  }

  function mapsUrl(q) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
  }

  /* Builds an .ics file in the browser and hands it to the visitor. */
  function icsHref(title, startLocal, endLocal, location, description) {
    function stamp(s) { return s.replace(/[-:]/g, ""); }
    var body = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//orlando-and-sofia//EN",
      "BEGIN:VEVENT",
      "UID:" + stamp(startLocal) + "@orlando-and-sofia",
      "DTSTAMP:" + stamp(new Date().toISOString().slice(0, 19)) + "Z",
      "DTSTART;TZID=Europe/Rome:" + stamp(startLocal),
      "DTEND;TZID=Europe/Rome:" + stamp(endLocal),
      "SUMMARY:" + title,
      "LOCATION:" + (location || "").replace(/,/g, "\\,"),
      "DESCRIPTION:" + (description || "").replace(/,/g, "\\,"),
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
  }

  /* noMotif skips the decoration where it would not read, rather than
     hiding it in CSS, which would still burn a slot in the cycle. */
  function sectionHead(title, sub, noMotif) {
    return el("div", { class: "sec-head" }, [
      noMotif ? null : nextMotif(),
      el("h2", { text: t(title) }),
      sub ? el("p", { class: "sec-sub", text: t(sub) }) : null,
      el("div", { class: "rule" })
    ]);
  }
  function section(id, kids, cls) {
    var inner = el("div", { class: "wrap" }, kids);
    return el("section", { id: id, class: "reveal" + (cls ? " " + cls : "") }, [inner]);
  }

  /* ================================================================ header */
  /* ------------------------------------------------------- language toggle
     A teacup for English, a moka pot for Italian. Drawn inline rather than
     set as emoji: there is no moka pot emoji, and these inherit the page
     colour so they invert correctly on the active pill.                     */
  var LANG_ICON = {
    en:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M5.2 9.4h11.1v3.1a5.55 5.55 0 0 1-11.1 0z"/>' +      /* cup */
      '<path d="M16.3 10.4h1.4a2.1 2.1 0 0 1 0 4.2h-1.4"/>' +        /* handle */
      '<path d="M3.4 19.2h14.7"/>' +                                 /* saucer */
      '<path d="M9 6.6c0-.9 1-1.1 1-2s-1-1.1-1-2"/>' +               /* steam */
      '<path d="M12.5 6.6c0-.9 1-1.1 1-2s-1-1.1-1-2"/>' +
      '</svg>',
    it:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      /* A Bialetti is an hourglass: both chambers widen away from the waist.
         Drawn chunky, because at 17px a thin outline reads as nothing. */
      '<path d="M6.6 21.3 9.4 13.1h5.2l2.8 8.2z"/>' +      /* boiler, widens down */
      '<path d="M9.4 13.1 8.1 6.7h7.8l-1.3 6.4z"/>' +      /* top, widens up */
      '<path d="M9.1 13.1h5.8"/>' +                        /* waist band */
      '<path d="M8.1 6.7h7.8"/>' +                         /* lid */
      '<circle cx="12" cy="5" r="1.05"/>' +                /* knob */
      '<path d="M15.9 8.1c2.9.5 3.3 3.3-.7 4.3"/>' +       /* handle */
      '<path d="M8.1 7.6 5.9 6.4"/>' +                     /* pour lip */
      '</svg>'
  };
  var LANG_NAME = { en: "English", it: "Italiano" };

  function langToggle() {
    return el("div", { class: "lang", role: "group", "aria-label": "Language" },
      LANGS.map(function (code) {
        var b = el("button", {
          type: "button",
          "aria-pressed": String(code === lang),
          "aria-label": LANG_NAME[code],
          title: LANG_NAME[code]
        });
        b.innerHTML = LANG_ICON[code];
        /* The two-letter code stays: a teacup does not obviously read as
           "English" to someone who has not been told. */
        b.appendChild(el("span", { class: "lang-code", text: code.toUpperCase() }));
        b.addEventListener("click", function () {
          if (code === lang) return;
          try { localStorage.setItem("os-lang", code); } catch (e) {}
          lang = code;
          render();
        });
        return b;
      })
    );
  }

  function buildHeader() {
    var nav = el("nav", { class: "nav", "aria-label": "Sections" },
      SITE.nav.map(function (n) {
        return el("a", { href: "#" + n.id, text: t(n.label) });
      })
    );
    var rsvpLink = el("a", { class: "nav-rsvp", href: "#rsvp", text: t(SITE.ui.rsvpNow) });

    var toggle = langToggle();

    /* The bride and groom stand next to the names, not in place of them:
       at 30px the crop is a silhouette, so it needs the words beside it. */
    var brand = el("a", { class: "brand", href: "#top" }, [
      art(SITE.brandMark, "brand-mark"),
      el("span", { class: "wordmark" }, coupleMark(SITE.names.first, SITE.names.second))
    ]);

    return el("header", { class: "topbar" }, [
      el("div", { class: "wrap topbar-inner" }, [
        brand, nav, rsvpLink, toggle
      ])
    ]);
  }

  /* ================================================================== hero */
  function buildHero() {
    var mode  = SITE.heroImage ? (SITE.heroMode || "plate") : "none";
    var cover = mode === "cover";
    var plate = mode === "plate";
    var over  = mode === "overlay";
    var hero = el("div", {
      class: "hero" + (cover ? "" : " no-photo") + (plate ? " has-plate" : "") + (over ? " is-overlay" : "")
    }, [
      cover ? el("div", { class: "hero-photo",
                          style: "background-image:url('images/" + SITE.heroImage + "')" }) : null,
      el("div", { class: "hero-veil" }),
      el("div", {}, [
        /* The dancing couple above the names, asked for November 2026. */
        art("dancing-bride-groom.png", "hero-couple"),
        el("h1", { class: "hero-names" },
           coupleMark(SITE.names.first, SITE.names.second)),
        el("p", { class: "hero-meta" }, [
          el("span", { text: lang === "it" ? SITE.date.displayIt : SITE.date.display }),
          el("span", { text: t(SITE.place) })
        ]),
        el("div", { class: "hero-cta" }, [
          el("a", { class: "btn", href: "#rsvp", text: t(SITE.ui.rsvpNow) })
        ])
      ])
    ]);

    /* overlay: the whole painting, with the names sitting on it */
    if (over) {
      var oimg = art(SITE.heroImage, "hero-over-img", SITE.couple + ", " + t(SITE.place));
      return el("div", { class: "hero-wrap", id: "top" }, [
        el("div", { class: "hero-over" }, [oimg, hero]),
        /* The RSVP button moves below the painting: over it, it lands on
           the villa's front door. */
        el("div", { class: "hero-under-cta" }, [
          el("a", { class: "btn", href: "#rsvp", text: t(SITE.ui.rsvpNow) })
        ])
      ]);
    }

    if (!plate) { hero.id = "top"; return hero; }

    /* The painting is full of detail and labels itself, so it is shown whole
       rather than cropped behind the names. */
    var img = art(SITE.heroImage, "hero-plate-img", SITE.couple + ", " + t(SITE.place));
    var figure = el("figure", { class: "hero-plate" }, [
      img,
      t(SITE.heroCaption) ? el("figcaption", { text: t(SITE.heroCaption) }) : null
    ]);

    /* heroTextBelow: the painting holds the first screen on its own and the
       names arrive as you scroll to them, on the same reveal every other
       section uses. No pinning and no scroll hijacking: the page scrolls at
       the speed the guest scrolls it, and a guest who has turned animation
       off just finds the names already there. */
    if (SITE.heroTextBelow) {
      hero.classList.add("hero-below", "reveal");
      return el("div", { class: "hero-wrap hero-wrap-below", id: "top" }, [figure, hero]);
    }
    return el("div", { class: "hero-wrap", id: "top" }, [hero, figure]);
  }

  /* ========================================================= when and where */
  function buildWhen() {
    var friday = showFriday();
    var events = SITE.when.events.filter(function (ev) {
      return friday || ev.id !== "friday";
    });
    var cards = events.map(function (ev) {
      var venue = t(ev.venue);
      var where = venue ? venue + ", " + t(ev.address) : t(ev.address);
      /* A venue still to be confirmed gets no Directions link: it would send
         guests to a map search for "Location to be confirmed". */
      var acts = el("div", { class: "event-acts" }, [
        el("a", { class: "btn ghost small", href: icsHref(t(ev.name), ev.cal.start, ev.cal.end, where, t(ev.note)),
                  download: "orlando-sofia-" + ev.cal.start.slice(0, 10) + ".ics",
                  text: t(SITE.ui.addToCal) }),
        ev.tbc ? null :
        el("a", { class: "btn ghost small", href: ev.map || mapsUrl(where),
                  target: "_blank", rel: "noopener", text: t(SITE.ui.directions) })
      ]);
      /* Every detail is a label over a value, in the same two styles, so the
         two cards read as the same form filled in twice. */
      function fact(label, kids) {
        return el("div", { class: "event-fact" }, [
          el("dt", { text: t(label) }), el("dd", {}, kids)
        ]);
      }
      /* Each event stands in a bay of the portico: a drawn arch, open at the
         foot. The date is inscribed in the head, above the impost, where a
         keystone inscription goes, and it is the headline: the one fact a
         guest has to remember. The event name stands under it.

         Note and links share one foot block, so a card without a note has no
         empty row and no doubled gap above its links. */
      return el("article", { class: "event" + (ev.dress ? "" : " no-dress") }, [
        el("div", { class: "event-arch" }, [
          el("p", { class: "event-weekday", text: t(ev.weekday) }),
          el("p", { class: "event-date", text: t(ev.date) })
        ]),
        el("div", { class: "event-bay" }, [
          el("h3", { text: t(ev.name) }),
          el("dl", { class: "event-facts" }, [
            fact(SITE.ui.timeLabel, [document.createTextNode(t(ev.time))]),
            fact(SITE.ui.whereLabel, [
              venue ? el("strong", { text: venue }) : null,
              el("span", { text: t(ev.address) })
            ]),
            ev.dress ? fact(SITE.ui.dressLabel, [document.createTextNode(t(ev.dress))]) : null
          ]),
          el("div", { class: "event-foot" }, [
            t(ev.note) ? el("p", { class: "event-note", text: t(ev.note) }) : null,
            acts
          ])
        ])
      ]);
    });
    return section("when", [
      sectionHead(SITE.when.title),
      el("div", { class: "events" + (cards.length < 2 ? " events-solo" : "") }, cards),
      /* The dancer row closes the section. It used to close the Order of
         Events, which was removed on request; the row was kept. */
      art(SITE.dancerStrip, "dancer-strip dancer-strip-inline")
    ]);
  }

  /* ============================================================ dress code */
  function buildDress() {
    return section("dress", [
      sectionHead(SITE.dress.title, SITE.dress.lead),
      el("div", { class: "narrow", style: "margin:0 auto" }, paras(SITE.dress.body))
    ]);
  }

  /* ============================================================= transport */
  function buildTransport() {
    var blocks = SITE.transport.blocks.map(function (b) {
      var kids = [el("h3", { text: t(b.heading) })].concat(paras(b.body));
      if (b.phones) {
        kids.push(el("ul", { class: "phones" }, b.phones.map(function (p) {
          return el("li", {}, [
            el("a", { href: "tel:" + p.number.replace(/\s/g, "") }, [
              el("span", { text: p.name }),
              el("span", { class: "num", text: p.number })
            ])
          ]);
        })));
      }
      if (b.apps) {
        kids.push(el("p", { class: "chips-label", text: t(SITE.ui.appsLabel) }));
        kids.push(el("ul", { class: "chips" }, b.apps.map(function (a) {
          return el("li", {}, [
            el("a", { href: a.url, target: "_blank", rel: "noopener", text: a.name })
          ]);
        })));
      }
      return el("div", {}, kids);
    });
    return section("transport", [
      sectionHead(SITE.transport.title),
      el("div", { class: "cols" }, blocks)
    ]);
  }

  /* ======================================================== places to stay */
  function buildStay() {
    var list = el("ul", { class: "hotels" }, SITE.stay.hotels.map(function (h) {
      /* Prefer the Joy page: that is where the group rate and the
         ORLANDO-SOFIA code live. Maps is only the fallback. */
      return el("li", {}, [
        el("a", { href: h.url || mapsUrl(h.name + ", Bologna, Italy"),
                  target: "_blank", rel: "noopener" }, [
          /* A perk is one quiet line under the name, in its usual place. */
          h.perk ? el("span", { class: "hotel-main" }, [
            el("span", { text: h.name }),
            el("span", { class: "perk", text: t(h.perk) })
          ]) : el("span", { text: h.name }),
          el("span", { class: "km", text: h.km + " km" })
        ])
      ]);
    }));
    var kids = [
      sectionHead(SITE.stay.title),
      SITE.stay.intro ? el("div", { class: "narrow", style: "margin:0 auto 32px" }, paras(SITE.stay.intro)) : null,
      list
    ];
    if (SITE.stay.more && SITE.stay.more.length) {
      kids.push(el("div", { class: "stay-more" }, SITE.stay.more.map(function (m) {
        return el("a", { class: "btn ghost small", href: m.url,
                         target: "_blank", rel: "noopener", text: t(m.label) });
      })));
    }
    return section("stay", kids);
  }

  /* =================================================================== faq */
  function buildFaq() {
    var items = SITE.faq.items.map(function (f) {
      var body = paras(f.a);
      /* A small dancer after the answer's last sentence ("Dancing is
         indoors"). Inline, so it sits on the text line and wraps with it. */
      if (f.icon && body.length) {
        var last = body[body.length - 1];
        last.appendChild(document.createTextNode("\u00a0"));
        last.appendChild(art(f.icon, "inline-dancer"));
      }
      if (f.link) {
        body.push(el("p", {}, [
          el("a", { class: "inline-link", href: SITE.rsvp.joyUrl,
                    target: "_blank", rel: "noopener", text: t(f.link) })
        ]));
      }
      return el("details", {}, [
        el("summary", { text: t(f.q) }),
        el("div", { class: "answer" }, body)
      ]);
    });
    return section("faq", [
      sectionHead(SITE.faq.title),
      el("div", { class: "faq" }, items)
    ]);
  }

  /* ============================================================= gift list */
  function buildGifts() {
    var rows = SITE.gifts.bank.filter(function (r) { return r.value; });
    var kids = [
      sectionHead(SITE.gifts.title),
      el("div", { class: "narrow", style: "margin:0 auto" }, paras(SITE.gifts.body))
    ];
    if (rows.length) {
      var dl = el("dl", {});
      rows.forEach(function (r) {
        dl.appendChild(el("dt", { text: t(r.label) }));
        dl.appendChild(el("dd", { text: r.value }));
      });
      var card = SITE.gifts.bankTitle ? [el("h3", { text: t(SITE.gifts.bankTitle) }), dl] : [dl];
      kids.push(el("div", { class: "bank" }, card));
    }
    return section("gifts", kids);
  }

  /* =============================================================== bologna */
  function buildBologna() {
    var places = el("ul", { class: "places" }, SITE.bologna.places.map(function (p) {
      var body = [
        el("p", { class: "nm", text: t(p.name) }),
        el("p", { class: "tx", text: t(p.text) })
      ];
      /* The proposal line is the only sentence on this page that is about
         them rather than about Bologna, so it is pulled out of the
         paragraph and given its own rule and its own ring. */
      if (p.flourish) {
        var line = t(p.flourish);
        var cut  = line.indexOf("\uD83D\uDC8D");          /* 💍 */
        var node = el("p", { class: "flourish" });
        if (cut > -1) {
          node.appendChild(document.createTextNode(line.slice(0, cut)));
          node.appendChild(el("span", { class: "ring", "aria-hidden": "true",
                                        text: line.slice(cut, cut + 2) }));
          node.appendChild(document.createTextNode(line.slice(cut + 2)));
        } else {
          node.textContent = line;
        }
        body.push(node);
      }
      return el("li", { class: "place" + (p.feature ? " place-feature" : "") }, [
        el("span", { class: "ic", "aria-hidden": "true", text: p.icon }),
        el("div", {}, body)
      ]);
    }));

    /* Joy rendered these as buttons with the URL attached in script, so all
       but three links were lost when the page was saved. A Maps search for
       the name stands in: it is what a guest wants from a restaurant name
       anyway, and it cannot rot. */
    var food = el("ul", { class: "food" }, SITE.bologna.food.map(function (f) {
      return el("li", {}, [
        el("a", { href: f.url || mapsUrl(t(f.name) + ", Bologna, Italy"),
                  target: "_blank", rel: "noopener",
                  class: f.url ? "has-own-link" : null }, [
          el("span", { class: "nm", text: t(f.name) }),
          el("span", { class: "nt", text: t(f.note) })
        ])
      ]);
    }));

    var head = sectionHead(SITE.bologna.title, SITE.bologna.kicker);
    var intro = el("div", { class: "narrow", style: "margin:0 auto" },
                   paras(SITE.bologna.intro));

    /* Painting beside the opening, not above it: the section is long and a
       full-width plate here would push the list another screen down. */
    var plate = art(SITE.bologna.image, "bol-img", t(SITE.bologna.imageCaption));
    /* The two long lists fold away, closed on arrival, so the section is the
       painting, the intro and two headings until a guest asks for more. Same
       look and behaviour as the Q&A. */
    var lists = el("div", { class: "bol-accs" }, [
      fold(SITE.bologna.placesTitle, places),
      fold(SITE.bologna.foodTitle, food)
    ]);
    if (!plate) return section("bologna", [head, soloIntro(intro), lists]);

    var fig = el("figure", { class: "bol-fig" }, [
      plate,
      t(SITE.bologna.imageCaption)
        ? el("figcaption", { text: t(SITE.bologna.imageCaption) }) : null
    ]);
    var opener = el("div", { class: "bol-open" }, [fig, intro]);
    /* art() takes the broken <img> out, but the empty <figure> would keep
       holding its grid column open. Drop the whole caption block and let
       the text run full width. */
    plate.addEventListener("error", function () {
      if (fig.parentNode) fig.parentNode.removeChild(fig);
      opener.classList.add("bol-open-solo");
    });

    return section("bologna", [head, opener, lists]);

    function fold(title, list) {
      return el("details", { class: "bol-acc" }, [
        el("summary", { text: t(title) }),
        el("div", { class: "bol-acc-body" }, [list])
      ]);
    }

    function soloIntro(node) {
      return el("div", { class: "bol-open bol-open-solo" }, [node]);
    }
  }

  /* ========================================================= photo strip */
  /* A row of squares that drifts leftwards on its own and can be dragged
     or swiped. The list is rendered twice and the animation travels
     exactly half the track, so the seam between the copies never shows.
     Nothing here is a link: the images are decoration, not navigation.
     Touching it stops the drift, and prefers-reduced-motion never starts
     it (see styles.css). */
  function buildStrip(c) {
    if (!c || !c.images || !c.images.length) return null;
    var alt = t(c.alt);
    var track = el("div", { class: "strip-track" });
    var live = 0;
    [0, 1].forEach(function (pass) {
      c.images.forEach(function (file, i) {
        var img = art(file, "strip-img", pass ? "" : alt);
        if (!img) return;
        if (pass) img.setAttribute("aria-hidden", "true");   /* the copy */
        img.setAttribute("draggable", "false");
        if (!pass) live++;
        var cap = c.captions && c.captions[file];
        /* Keyed off i, the index in the ORIGINAL list, so the copy is laid
           out identically to what it copies. The animation travels exactly
           one list, so cell i lands where cell i was and the seam is
           invisible however many photos there are. Never Math.random here:
           the two passes would disagree and the loop would visibly jump. */
        /* Two faces on a card that turns: the print, and its back with the
           caption. Only a captioned print gets a back and can be turned. */
        var cell = el("div", { class: "strip-cell" + (cap ? " has-back" : "") +
                                        ((c.big || []).indexOf(file) > -1 ? " big" : ""),
                               style: cellStyle(i, (c.onTop || []).indexOf(file) > -1) }, [
          el("div", { class: "strip-card" }, [
            el("div", { class: "strip-front" }, [img]),
            cap ? el("div", { class: "strip-back", "aria-hidden": "true" }, [
              el("p", { text: t(cap) })
            ]) : null
          ])
        ]);
        if (cap && !pass) {
          cell.setAttribute("tabindex", "0");
          cell.setAttribute("role", "button");
          cell.setAttribute("aria-pressed", "false");
          cell.setAttribute("aria-label", t(cap));
        }
        track.appendChild(cell);
      });
    });
    if (!live) return null;
    var strip = el("div", { class: "strip", role: "group",
                            "aria-label": alt }, [track]);
    if (c.captions) {
      strip.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var cell = e.target.closest && e.target.closest(".has-back");
        if (cell) { e.preventDefault(); flipCell(cell); }
      });
    }
    /* Every file could still 404. Then the row is empty and should go. */
    window.setTimeout(function () {
      if (!track.querySelector("img") && strip.parentNode) {
        strip.parentNode.removeChild(strip);
      }
    }, 4000);
    loopStrip(strip, track);
    /* The hint is for touch screens only; with a mouse the pointer cursor
       and the hover enlargement already invite a click. */
    var mouse = window.matchMedia && window.matchMedia("(hover:hover)").matches;
    if (!c.captions || !c.hint || mouse) return strip;
    return el("div", { class: "strip-wrap" }, [
      strip, el("p", { class: "strip-hint", text: t(c.hint) })
    ]);
  }
  function flipCell(cell) {
    var on = cell.classList.toggle("flipped");
    if (cell.hasAttribute("aria-pressed")) cell.setAttribute("aria-pressed", on ? "true" : "false");
  }

  /* Scattered like prints dropped on a table: each one turned a little,
     nudged up or down, and lapping over the one before it. The cycles are
     coprime-ish and of different lengths, so the pattern does not read as a
     repeat until well past the number of photos anyone will use. */
  /* top: listed in carousel.onTop, so it sits above both neighbours
     instead of being lapped by the next print. */
  function cellStyle(i, top) {
    var turn = [-3.4, 2.2, -1.4, 3.1, -2.3, 1.5, -2.9, 2.7];
    var lift = [4, -3, 6, -5, 2, -6, 5];
    var lap  = [26, 18, 30, 20, 24];
    return "transform:rotate(" + turn[i % turn.length] + "deg)" +
           " translateY(" + lift[i % lift.length] + "px);" +
           "margin-left:-" + lap[i % lap.length] + "px;" +
           "z-index:" + (top ? 20 : 10 + (i % 3));
  }

  /* An endless row, in both directions. The track holds the list twice and
     its offset x is wrapped into one list's width, so whatever moves it, the
     drift, a mouse drag or a finger swipe, the row never reaches an end:
     at -period the copy sits exactly where the original started.

     Native scrolling cannot do this (it stops at the edges), so the row is
     moved by transform alone and the strip itself does not scroll.
     touch-action:pan-y in the CSS leaves vertical swipes to the page.

     The drift pauses while a mouse is over the row, so the photo being
     looked at (and enlarged) does not slide away, and while dragging. A
     released swipe coasts and slows. Under prefers-reduced-motion there is
     no drift, but dragging still loops. */
  function loopStrip(box, track) {
    var SPEED = 28;                  /* drift, px per second */
    var still = window.matchMedia &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var x = 0, v = 0, period = 0, last = 0;
    var down = false, hover = false, seen = true, lastX = 0, lastT = 0;
    var startX = 0, startY = 0, startT = 0;

    function measure() {
      var cells = track.children, n = cells.length / 2;
      period = n >= 1 && cells[n] ? cells[n].offsetLeft - cells[0].offsetLeft : 0;
    }
    function draw() {
      if (period > 0) { x = x % period; if (x > 0) x -= period; }
      track.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)";
    }
    function frame(t) {
      var dt = last ? Math.min(t - last, 64) : 0;
      last = t;
      if (!down && seen) {
        if (Math.abs(v) > 0.005) { x += v * dt; v *= Math.pow(0.004, dt / 1000); }
        /* No drift while a print is turned over, so its caption stays
           put while it is read. */
        else if (!hover && !still && !track.querySelector(".flipped")) {
          v = 0; x -= SPEED * dt / 1000;
        }
        draw();
      }
      window.requestAnimationFrame(frame);
    }

    box.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      down = true; v = 0; lastX = e.clientX; lastT = e.timeStamp;
      startX = e.clientX; startY = e.clientY; startT = e.timeStamp;
      box.classList.add("dragging");
      try { box.setPointerCapture(e.pointerId); } catch (err) {}
    });
    box.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - lastX, dt = Math.max(e.timeStamp - lastT, 1);
      x += dx; v = dx / dt;           /* px per ms, for the coast */
      /* A real drag turns every print face up again, so the row cannot be
         left paused by a turned print that has been dragged out of sight. */
      if (Math.abs(e.clientX - startX) >= 8) {
        [].forEach.call(track.querySelectorAll(".flipped"), flipCell);
      }
      lastX = e.clientX; lastT = e.timeStamp;
      draw();
    });
    ["pointerup", "pointercancel"].forEach(function (ev) {
      box.addEventListener(ev, function (e) {
        if (!down) return;
        down = false; box.classList.remove("dragging");
        if (ev === "pointercancel" || e.timeStamp - lastT > 80) v = 0;
        /* A tap, not a drag: barely moved and quickly released. Turns the
           print under the finger. The pointer is captured by the row, so
           find the print by position, not by e.target. */
        if (ev === "pointerup" && e.timeStamp - startT < 500 &&
            Math.abs(e.clientX - startX) < 8 && Math.abs(e.clientY - startY) < 8) {
          v = 0;
          var hit = document.elementFromPoint(e.clientX, e.clientY);
          var cell = hit && hit.closest && hit.closest(".has-back");
          if (cell) flipCell(cell);
        }
      });
    });
    box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
    box.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hover = false; });

    /* Nothing to do while the row is off screen. */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        seen = es[0].isIntersecting; last = 0;
        /* Scrolled away: every print goes back to its photo side, so the
           row is face up (and drifting) when the guest comes back. */
        if (!seen) [].forEach.call(track.querySelectorAll(".flipped"), flipCell);
      }).observe(box);
    }
    /* Widths change as photos load and as the window resizes. */
    track.addEventListener("load", measure, true);
    window.addEventListener("resize", measure);
    window.requestAnimationFrame(function () { measure(); window.requestAnimationFrame(frame); });
  }

  /* ================================================================== rsvp */
  function buildRsvp() {
    var cfg = SITE.rsvp;
    /* No motif beside the heading: the dancer row above it is the decoration
       for this section, and two would be a crowd. */
    var inner = [art(SITE.dancerStrip, "dancer-strip dancer-strip-rsvp"),
                 sectionHead(SITE.ui.rsvpNow, cfg.deadline, true)];

    if (cfg.mode === "form") {
      inner.push(buildRsvpForm(cfg));
    } else {
      inner.push(el("div", { class: "rsvp-inner" }, [
        el("a", { class: "btn", href: cfg.joyUrl, target: "_blank", rel: "noopener",
                  text: t(SITE.ui.rsvpNow) })
      ]));
    }
    inner.push(buildStrip(SITE.carousel));
    return section("rsvp", inner, "rsvp");
  }

  function buildRsvpForm(cfg) {
    var ui = SITE.ui;
    var status = el("p", { class: "form-status", role: "status", "aria-live": "polite" });

    function field(name, label, node) {
      return el("div", { class: "field" }, [
        el("label", { for: name, text: t(label) }), node
      ]);
    }
    var name   = el("input",  { id: "f-name", name: "name", type: "text", required: "required", autocomplete: "name" });
    var email  = el("input",  { id: "f-email", name: "email", type: "email", autocomplete: "email" });
    var attend = el("select", { id: "f-attend", name: "attending", required: "required" });
    [["yes", ui.formYes], ["no", ui.formNo]].forEach(function (o) {
      attend.appendChild(el("option", { value: o[0], text: t(o[1]) }));
    });
    var guests = el("input", { id: "f-guests", name: "guests", type: "number", min: "1", max: "10", value: "1" });
    var diet   = el("input", { id: "f-diet", name: "dietary", type: "text" });
    var msg    = el("textarea", { id: "f-message", name: "message", rows: "3" });

    var form = el("form", { class: "rsvp-form", novalidate: "novalidate" }, [
      field("f-name", ui.formName, name),
      field("f-email", ui.formEmail, email),
      el("div", { class: "row" }, [
        field("f-attend", ui.formAttend, attend),
        field("f-guests", ui.formGuests, guests)
      ]),
      field("f-diet", ui.formDiet, diet),
      field("f-message", ui.formMessage, msg),
      el("button", { class: "btn", type: "submit", text: t(ui.formSend) }),
      status
    ]);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      /* Guard: never pretend to send when there is nowhere to send to. */
      if (!cfg.endpoint) { status.textContent = t(ui.formOff); return; }
      if (!name.value.trim()) { status.textContent = t(ui.formName); name.focus(); return; }

      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      status.textContent = t(ui.formSending) + "...";

      var payload = new URLSearchParams({
        name: name.value.trim(), email: email.value.trim(),
        attending: attend.value, guests: guests.value,
        dietary: diet.value.trim(), message: msg.value.trim(),
        submittedAt: new Date().toISOString()
      });

      fetch(cfg.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: payload.toString()
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        form.querySelectorAll("input,select,textarea,button").forEach(function (n) { n.disabled = true; });
        status.textContent = t(ui.formThanks);
      }).catch(function () {
        btn.disabled = false;
        status.textContent = t(ui.formError);
      });
    });

    return form;
  }

  /* ================================================================ footer */
  function buildFooter() {
    /* Full-bleed, so it is placed outside .wrap. Missing file removes
       itself, same as every other image on the page. */
    return el("footer", {}, [
      art(SITE.bannerImage, "footer-banner", t(SITE.bannerAlt)),
      el("div", { class: "wrap" }, [
        el("p", { class: "mono",
                  text: SITE.names.first.charAt(0) + " & " + SITE.names.second.charAt(0) }),
        el("p", { text: (lang === "it" ? SITE.date.displayIt : SITE.date.display) + " · " + t(SITE.place) })
      ])
    ]);
  }

  /* ================================================================== gate
     Soft only. The password is in content.js and readable via View Source.
     It keeps strangers and crawlers out, not anyone determined.             */
  var GATE_KEY = "os-gate";
  var gateOpen = false;   /* this tab, even if localStorage is unavailable */

  function normalise(v) {
    return String(v || "").trim().toLowerCase().replace(/\s+/g, "");
  }

  /* Two passwords, both opening the same site. gate.password is the one most
     guests get; gate.fridayPassword additionally shows the Friday drinks. */
  function gateKeys() {
    var g = SITE.gate || {};
    return { day: normalise(g.password), friday: normalise(g.fridayPassword) };
  }
  /* "friday", "day", or "" for no match. */
  function matchPassword(v) {
    var k = gateKeys(), n = normalise(v);
    if (!n) return "";
    if (k.friday && n === k.friday) return "friday";
    if (k.day    && n === k.day)    return "day";
    return "";
  }
  /* The password that opened the gate is what gets stored, so the Friday
     entitlement is read back off it on every later visit. */
  function openGate(which) {
    gateOpen = true;
    var k = gateKeys();
    try { localStorage.setItem(GATE_KEY, which === "friday" ? k.friday : k.day); } catch (e) {}
    if (which === "friday") grantFriday(true);
    markSeen();
  }

  /* ------------------------------------------------------ idle timeout
     The password is asked again once the site has been off screen for
     gate.idleMinutes. "On screen" means a tab showing it is visible, so a
     guest reading slowly is never thrown out; one who closes the tab, or
     switches away, for longer than that has to type it again.

     The last moment it was on screen is SEEN_KEY in localStorage, shared by
     every tab. It is written when the gate opens, every minute while a tab
     is visible, and as a tab is hidden or closed. On load, and whenever a
     tab comes back into view, it is compared with now.

     The stored password itself is kept when the timeout fires, so the
     Friday entitlement is not lost; it just stops opening the gate until
     someone types a password again. A visitor with a stored password and
     no SEEN_KEY (everyone from before this change) counts as expired.     */
  var SEEN_KEY = "os-gate-seen";

  function idleMs() {
    var m = Number(SITE.gate && SITE.gate.idleMinutes);
    return m > 0 ? m * 60000 : 0;
  }
  function markSeen() {
    try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch (e) {}
  }
  function idleExpired() {
    var ms = idleMs();
    if (!ms) return false;
    try {
      var seen = Number(localStorage.getItem(SEEN_KEY));
      return !seen || Date.now() - seen > ms;
    } catch (e) { return false; }
  }
  /* Called when a tab comes back into view. If the site has been off screen
     too long, close the gate in place; otherwise just note it is seen. */
  function checkIdle() {
    if (document.visibilityState === "hidden") return;
    var g = SITE.gate;
    if (gateOpen && g && g.enabled && g.password && idleExpired()) {
      gateOpen = false;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (gateOpen) markSeen();
  }
  if (idleMs()) {
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") { if (gateOpen) markSeen(); }
      else checkIdle();
    });
    window.addEventListener("pagehide", function () { if (gateOpen) markSeen(); });
    window.addEventListener("pageshow", function (e) { if (e.persisted) checkIdle(); });
    setInterval(function () {
      if (gateOpen && document.visibilityState === "visible") markSeen();
    }, 60000);
  }

  function gatePassed() {
    var g = SITE.gate;
    if (!g || !g.enabled || !g.password) return true;
    if (gateOpen) return true;
    /* A link ending ?k=<password> lets guests in without typing anything,
       and carries whatever that password carries. The query string is then
       wiped from the address bar, which is why everything it said has
       already been read and stored by this point. */
    var hit = matchPassword(param("k"));
    if (hit) {
      openGate(hit);
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
      return true;
    }
    try {
      var stored = localStorage.getItem(GATE_KEY), k = gateKeys();
      var ok = !!stored && (stored === k.day || (!!k.friday && stored === k.friday));
      if (!ok || idleExpired()) return false;
      gateOpen = true;
      markSeen();
      return true;
    } catch (e) { return false; }
  }

  function buildGate(onPass) {
    var g = SITE.gate;
    var input = el("input", { id: "gate-pw", type: "password", autocomplete: "off",
                              autocapitalize: "off", spellcheck: "false" });
    var error = el("p", { class: "gate-error", role: "alert" });

    var form = el("form", { class: "gate-form" }, [
      el("div", { class: "field" }, [
        el("label", { for: "gate-pw", text: t(g.label) }), input
      ]),
      /* An arrow, not a word. t(g.button) survives as the accessible name,
         so a screen reader still hears "Enter" rather than "button". */
      el("button", { class: "btn gate-go", type: "submit",
                     "aria-label": t(g.button),
                     html: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" ' +
                           'stroke="currentColor" stroke-width="1.6" ' +
                           'stroke-linecap="round" stroke-linejoin="round">' +
                           '<path d="M5 12h13"/><path d="M12.5 5.8 18.7 12l-6.2 6.2"/>' +
                           '</svg>' }),
      t(g.hint) ? el("p", { class: "gate-hint", text: t(g.hint) }) : null,
      error
    ]);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var hit = matchPassword(input.value);
      if (!hit) {
        error.textContent = t(g.wrong);
        form.classList.remove("shake");
        void form.offsetWidth;
        form.classList.add("shake");
        input.select();
        return;
      }
      openGate(hit);
      onPass();
    });

    var toggle = langToggle();

    return el("div", { class: "gate" }, [
      el("div", { class: "gate-card" }, [
        el("p", { class: "gate-kicker", text: SITE.couple }),
        el("p", { class: "gate-date",
                  text: (lang === "it" ? SITE.date.displayIt : SITE.date.display)
                        + " · " + t(SITE.place) }),
        el("div", { class: "gate-arches", "aria-hidden": "true" }),
        t(g.title) ? el("h1", { class: "gate-title", text: t(g.title) }) : null,
        t(g.blurb) ? el("p", { class: "gate-blurb", text: t(g.blurb) }) : null,
        form,
        toggle
      ])
    ]);
  }

  /* ================================================================ render */
  function render() {
    document.documentElement.lang = lang;
    document.title = SITE.couple + " · " + (lang === "it" ? SITE.date.displayIt : SITE.date.display);

    var root = document.getElementById("app");
    root.textContent = "";
    motifTurn = 0;

    if (!gatePassed()) {
      root.appendChild(buildGate(function () { render(); window.scrollTo(0, 0); }));
      document.getElementById("gate-pw").focus();
      return;
    }

    var builders = {
      when: buildWhen, dress: buildDress, transport: buildTransport,
      stay: buildStay, faq: buildFaq, gifts: buildGifts, bologna: buildBologna
    };

    root.appendChild(buildHeader());
    root.appendChild(buildHero());
    var band = 0;
    function place(sec) {
      /* Alternating grounds. The arch run is drawn at each change of ground,
         so the page reads as passing in and out of the colonnade. */
      if (band % 2) sec.classList.add("alt");
      band++;
      root.appendChild(sec);
    }
    function navSections(after) {
      SITE.nav.forEach(function (n) {
        var b = builders[n.id];
        if (b && !!n.afterRsvp === after) place(b());
      });
    }
    navSections(false);
    place(buildRsvp());
    navSections(true);
    root.appendChild(buildFooter());

    wireObservers();
  }

  /* -------------------------------------------- scroll reveal + active nav */
  function wireObservers() {
    var bar = document.querySelector(".topbar");
    var onScroll = function () { bar.classList.toggle("stuck", window.scrollY > 8); };
    window.removeEventListener("scroll", window.__osScroll || function () {});
    window.__osScroll = onScroll;
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    /* The nav scrolls sideways on narrow screens and in Italian, where the
       labels are longer. It used to end in a hard cut against the RSVP
       button, which reads as the end of the list rather than as more to
       come. A mask fades the last stretch out instead, and the classes
       below switch it off at each end so nothing is dimmed for no reason. */
    var scroller = document.querySelector(".nav");
    if (scroller) {
      var edges = function () {
        var over = scroller.scrollWidth - scroller.clientWidth;
        var x    = scroller.scrollLeft;
        scroller.classList.toggle("fade-end",   over > 2 && x < over - 2);
        scroller.classList.toggle("fade-start", over > 2 && x > 2);
      };
      scroller.addEventListener("scroll", edges, { passive: true });
      window.addEventListener("resize", edges, { passive: true });
      edges();
      /* Fonts land after first paint and change every label's width. */
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(edges);
    }

    var reveals = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      reveals.forEach(function (n) { n.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });

    /* Wait for the hero image before observing. Undecoded, it lays out at
       zero height, so everything below it sits near the top of the screen,
       the observer calls it visible, marks it revealed and unobserves it.
       Then the image loads, pushes it all down, and the reveal has already
       been spent. Most visible on the hero text, which is meant to arrive on
       the first scroll and was instead arriving before the first paint. */
    var startReveals = function () { reveals.forEach(function (n) { io.observe(n); }); };
    var heroImg = document.querySelector(".hero-plate-img,.hero-over-img");
    if (heroImg && !heroImg.complete) {
      var go = function () { requestAnimationFrame(startReveals); };
      heroImg.addEventListener("load",  go, { once: true });
      heroImg.addEventListener("error", go, { once: true });
    } else {
      startReveals();
    }

    var links = Array.prototype.slice.call(document.querySelectorAll(".nav a"));
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("section[id]").forEach(function (s) { spy.observe(s); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
