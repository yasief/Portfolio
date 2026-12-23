/* data.js
   The few settings this page needs. The words (titles, ticket lines, alt text) live in index.html,
   so the page reads fine with scripts off; the scripts pick them up from there when the page starts.

   SETTINGS
   1. site.instagram: the handle, without the @ (yasief_yc). If you change it, also change the
      [data-follow] links in index.html and the words "Follow @yasief_yc" in copy below, so Follow
      works for visitors with scripts off too.
   2. posts: the address of each universe's Instagram post. While one is empty, its "See the post"
      link stays hidden.

   AFTER ANY EDIT: raise the ?v= number on that file's line in index.html (data.js?v=3 becomes
   data.js?v=4). The portfolio's offline helper keeps copies of scripts and styles, so without a new
   number a returning visitor would get the old copy once. */
(function () {
  'use strict';
  var FUN = (window.FUN = window.FUN || {});

  FUN.data = {
    site: {
      name: 'Press Enter',
      tagline: 'Same guy. Same karak. 12 crazy worlds.',
      url: 'https://mohamedyasief.com/Instagram/',
      instagram: 'yasief_yc',
      portfolio: '../'
    },

    posts: {
      '01': '', '02': '', '03': '', '04': '', '05': '', '06': '',
      '07': '', '08': '', '09': '', '10': '', '11': '', '12': ''
    },

    /* Background colours when no universe is on screen: milk, karak, saffron, a thread of red. */
    home: ['#FFF4E0', '#C98A4B', '#F5A300', '#C93A22'],

    /* One entry per universe. palette = the four background colours it re-inks the page with
       (light base, body, accent, thread). focus = where the picture's subject sits, and top = how
       far down the picture his head starts (both in percent): the trailer crops every picture to
       fill the screen, aims at the first and never cuts into the second. card: 'right' moves the
       trailer's number to the right on wide screens, for a picture with his face in the lower left.
       leak = the small on-page effect its video gets while it plays. */
    universes: [
      { id: 'u01', n: 1,  slug: '01', file: 'u01-remote-work',     kind: 'photo', shape: '4:5',  sticker: 'st-camel',   focus: [46, 40], top: 25, palette: ['#FFE6C7', '#E59A5A', '#FF7A3D', '#A8421C'] },
      { id: 'u02', n: 2,  slug: '02', file: 'u02-moon-karak',      kind: 'video', shape: '9:16', sticker: 'st-helmet',  focus: [55, 42], top: 26, palette: ['#F1F2F7', '#B5B9C9', '#7FB2FF', '#2E3350'], leak: 'helmet' },
      { id: 'u03', n: 3,  slug: '03', file: 'u03-cooling-upgrade', kind: 'video', shape: '9:16', sticker: 'st-penguin', focus: [50, 46], top: 19, palette: ['#EAF7FF', '#9BD0F0', '#4C8FFF', '#1E3E6C'], leak: 'penguins' },
      { id: 'u04', n: 4,  slug: '04', file: 'u04-small-fix',       kind: 'photo', shape: '4:5',  sticker: 'st-key',     focus: [52, 55], top: 34, palette: ['#F5EFE6', '#C9B9A6', '#FF8A3C', '#35302C'] },
      { id: 'u05', n: 5,  slug: '05', file: 'u05-skip-traffic',    kind: 'photo', shape: '4:5',  sticker: 'st-falcon',  focus: [55, 42], top: 19, palette: ['#FFF1DE', '#FFC7A0', '#8CC4FF', '#C4722B'] },
      { id: 'u06', n: 6,  slug: '06', file: 'u06-deep-work',       kind: 'video', shape: '9:16', sticker: 'st-turtle',  focus: [55, 50], top: 35, palette: ['#DFF8F3', '#5FC6C8', '#1A8FA8', '#0D4D61'], leak: 'bubbles' },
      { id: 'u07', n: 7,  slug: '07', file: 'u07-team-meeting',    kind: 'photo', shape: '4:5',  sticker: 'st-robot',   focus: [50, 50], top: 26, palette: ['#FFE7D0', '#E0764A', '#B1242A', '#5A1317'] },
      { id: 'u08', n: 8,  slug: '08', file: 'u08-have-you-tried',  kind: 'photo', shape: '4:5',  sticker: 'st-knight',  focus: [45, 48], top: 26, palette: ['#F0E8DB', '#B8A78E', '#FF8A2B', '#2E5DCC'] },
      { id: 'u09', n: 9,  slug: '09', file: 'u09-new-intern',      kind: 'photo', shape: '4:5',  sticker: 'st-trex',    focus: [52, 42], top: 35, palette: ['#ECF7DE', '#9BCB69', '#3E8E4E', '#1E4C2A'], card: 'right' },
      { id: 'u10', n: 10, slug: '10', file: 'u10-self-care',       kind: 'photo', shape: '4:5',  sticker: 'st-cup',     focus: [52, 50], top: 30, palette: ['#FFF0D6', '#D4985C', '#FFB829', '#1A2450'] },
      { id: 'u11', n: 11, slug: '11', file: 'u11-paper-jam',       kind: 'video', shape: '9:16', sticker: 'st-printer', focus: [50, 50], top: 36, palette: ['#FFEBD0', '#D8A05A', '#B71E34', '#58291A'], leak: 'paper' },
      { id: 'u12', n: 12, slug: '12', file: 'u12-tough-crowd',     kind: 'photo', shape: '4:5',  sticker: 'st-cat',     focus: [55, 48], top: 30, palette: ['#EFF3F6', '#B6C5D1', '#FF7A1A', '#4C545F'] },
      { id: 'u13', n: 13, slug: '13', file: 'u13-actual-office',   kind: 'photo', shape: '4:5',  sticker: null,         focus: [50, 48], top: 26, palette: ['#F0EEE5', '#CFCBB8', '#B6C29C', '#7B7A6B'], secret: true }
    ],

    /* Every line the scripts say out loud, in one place. {n} is filled in. */
    copy: {
      hint: 'Tap here to start!',
      hintHold: 'Psst... try holding it down.',
      next: 'Next',
      nextTop: 'Again',
      followReady: 'Follow @yasief_yc',
      followShort: 'Follow',
      followSoon: 'Instagram: soon',
      followSoonToast: 'My Instagram is coming soon.',
      endReady: 'More fun on my Instagram.',
      endSoon: 'More fun on Instagram soon.',
      copied: 'Link copied!',
      copyFailed: 'Copy this link: ',
      arrived: 'Someone sent you to number {n}. Enjoy!',
      welcomeBack: 'Welcome back!',
      arrivedBack: 'Welcome back! Here is number {n}.',
      soundOn: 'Sound on',
      soundOff: 'Mute',
      soundTap: 'Tap for sound',
      playTap: 'Tap to play',
      play: 'Play',
      pause: 'Pause',
      esc: 'You found the secret one!',
      dunk: 'Splash! In the cup. Streak: {n}.',
      miss: 'So close! Try again.',
      missShort: 'Too soft. Hold a bit longer.',
      missLong: 'Too hard. Let go a bit sooner.',
      best: 'Best streak: {n}',
      runWait: 'Getting all 12 ready...',
      lastStop: 'That\'s everything. Back to the top!'
    }
  };
})();
