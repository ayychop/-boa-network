// VIP Premieres. Each one lives at /premiere/<slug>, and its card on the slate
// (matched by `slug` in productions.js) links there while it is live.

// THE SWITCH.
// true:  the EP2 card opens the Premiere page.
// false: the Premiere page is hidden and the EP2 card opens the YouTube video.
//        Make the video public on YouTube before turning this off.
export const EP2_PREMIERE_LIVE = true

// The unlisted YouTube video. Set VITE_EP2_PREMIERE_VIDEO_ID to use a different one.
const EP2_VIDEO_ID = import.meta.env.VITE_EP2_PREMIERE_VIDEO_ID || 'SSss7I2YpJs'

// For the next Premiere: add its switch and video ID above, then an entry here.
const premieres = [
  {
    slug: 'mind-states-ep2',
    title: 'Mind States EP2',
    live: EP2_PREMIERE_LIVE,
    // Shown under the player. Leave `about` out to hide it.
    about: {
      heading: 'Episode 2: The Twins',
      text: [
        "Tee and Tino are twin brothers who've been through the same things, but don't always see them the same way. They came to the UK to work hard, stay out of trouble and look after the family back home. Then one message changes everything, and they're left with a choice: go back, or stay and do whatever it takes.",
        'Now they sit in the bando, and their minds keep going back to the days that brought them there. Same room, same struggle, two different minds.',
      ],
      details: ['Crime drama', '19 minutes', 'Contains strong language, violence and drug references'],
    },
    videoId: EP2_VIDEO_ID,
    // The film's own shape inside the 16:9 video, so Fill the screen can hide its black bars.
    picture: 2.08,
    cover: '/media/mind-states-ep2-cover.jpg',
    // Subtitles, a WebVTT file. Leave `captions` out to hide the subtitle button.
    captions: '/captions/mind-states-ep2.vtt',
    // Artwork for the opening sequence. Leave `intro` out to go straight to the welcome.
    intro: { wide: '/media/mind-states-ep2-still.jpg', tall: '/media/mind-states-ep2-still-tall.jpg' },
  },
]

const find = (slug) => premieres.find((p) => p.slug === slug && p.videoId)

/** The Premiere for a slug, only while it is live. */
export function getLivePremiere(slug) {
  const premiere = find(slug)
  return premiere?.live ? premiere : null
}

/** Where a slate card goes: the Premiere while live, then YouTube. Null means no link. */
export function getCardLink(slug) {
  const premiere = find(slug)
  if (!premiere) return null
  return premiere.live
    ? { to: `/premiere/${slug}`, label: 'Play Premiere' }
    : { href: `https://www.youtube.com/watch?v=${premiere.videoId}`, label: 'Watch now' }
}
