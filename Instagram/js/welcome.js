/* welcome.js
   The "Tap to start" card that greets every visit.
   A browser lets a page play sound only after the visitor has tapped, clicked or pressed a key on
   it, and an iPhone wants every clip touched inside such a tap. So the page opens with this card:
   the tap that closes it is that first tap. core.js sees it like any other tap and frees all the
   clips with it (freeAll), so from then on each clip plays with its sound, all the way down.
   While the card is up the page behind keeps still: it cannot scroll (base.css), cannot be reached
   with Tab, hears no keys, and its clips wait. A tap or click anywhere on the card, or Enter, Space
   or Esc, lets the visitor in; focus then goes to the Next key.
   The markup is in index.html, so the card is there from the first paint. With scripts off it never
   shows, and if this script does not start the page takes the card away again (index.html).
   On a slow connection the card is on screen before this script has arrived. A tap on it in that
   time is taken by a few lines in index.html: the card goes at once, the clips are freed there, and
   this script then finds no card to look after. */
(function () {
  'use strict';
  var FUN = window.FUN, doc = document, root = doc.documentElement;

  FUN.modules.welcome = {
    init: function () {
      var box = doc.getElementById('welcome');
      if (!box || !root.classList.contains('is-welcome')) return;
      var open = true, behind = [];

      /* give the page back: used when the visitor taps the card, and if setting it up fails */
      function uncover() {
        doc.removeEventListener('keydown', onKey, true);
        behind.forEach(function (h) {
          if (h[1] == null) h[0].removeAttribute('aria-hidden'); else h[0].setAttribute('aria-hidden', h[1]);
          if (!h[2]) h[0].removeAttribute('inert');
        });
        behind = [];
        root.classList.remove('is-welcome');
      }

      function letIn() {
        if (!open) return;
        open = false;
        box.classList.add('is-leaving');                  // before the page is given back: base.css hides a card that is neither up nor leaving
        box.setAttribute('aria-hidden', 'true');
        uncover();
        /* on a computer the page's scroll bar comes back now: the card keeps its place while it fades */
        var gap = window.innerWidth - root.clientWidth;
        if (gap > 0) box.style.right = -gap + 'px';
        /* it fades for 0.4 s (at once in calm mode) and takes taps until it is gone, so the second tap
           of a double tap does not land on the page behind */
        setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 450);
        /* All of this is still inside the tap, which is what lets sound through. First whatever
           waited for the card (a link's place, the hello line, the see-through clips), then the
           clip on screen, if there is one: it starts from the top, with its sound. */
        FUN.bus.emit('welcome', true);
        FUN.media.release();
        var key = doc.getElementById('enter');
        if (key) { try { key.focus({ preventScroll: true }); } catch (e) { key.focus(); } }
      }

      /* Keys: Enter, Space and Esc let the visitor in. Nothing behind the card hears a key (Enter is
         the Next key there). Tab, the F keys and the browser's own shortcuts are left alone. */
      function onKey(e) {
        if (!open || e.key === 'Tab' || e.altKey || e.ctrlKey || e.metaKey || /^F\d+$/.test(e.key)) return;
        e.stopPropagation();
        if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar' && e.key !== 'Escape') return;
        e.preventDefault();                               // no second, made-up click on whatever has focus next
        if (!e.repeat) letIn();
      }

      try {
        /* the page behind: out of reach of Tab and of screen readers until the card goes */
        Array.prototype.forEach.call(doc.body.children, function (n) {
          if (n === box || n.id === 'toasts' || n.id === 'live' || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
          behind.push([n, n.getAttribute('aria-hidden'), n.hasAttribute('inert')]);
          n.setAttribute('aria-hidden', 'true');
          n.setAttribute('inert', '');
        });
        FUN.media.hold(box);                              // no clip starts under the card
        doc.addEventListener('keydown', onKey, true);
        box.addEventListener('click', letIn);             // the button, or anywhere else on the card
        /* focus goes to the card itself, not its button: a screen reader reads the greeting, Enter and
           Space start from anywhere (onKey), and the button gets its ring only when Tab reaches it.
           A link to #05 makes the browser take focus away again when loading ends: put it back. */
        box.setAttribute('tabindex', '-1');
        var mind = function () {
          if (!open || box.contains(doc.activeElement)) return;
          try { box.focus({ preventScroll: true }); } catch (e) { box.focus(); }
        };
        mind();
        if (doc.readyState !== 'complete') window.addEventListener('load', function () { setTimeout(mind, 0); });
        box.setAttribute('data-on', '');                  // tells index.html that the card is looked after
      } catch (err) {
        open = false;
        uncover();
        FUN.media.release();
        if (box.parentNode) box.parentNode.removeChild(box);
        throw err;
      }
    }
  };
})();
