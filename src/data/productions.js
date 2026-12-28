// The slate. Only `slug` and `title` are required, everything else is optional
// and the cards hide whatever is missing.
// image:  poster (2:3)        e.g. '/media/mind-states-uk-poster.jpg'
// still:  wide still (2.39:1) e.g. '/media/mind-states-uk-still.jpg'
// coverArt: true when the poster already carries its own title, so the cards
//         set theirs small underneath instead of across the picture.
// Leave either as null to keep the generated placeholder art.
// video:  { title, videoId, cover, intro, picture } plays in the BOA player in place of the wide still.
//         videoId is the end of the YouTube link. The rest is explained in BoaPlayer.jsx.

export const STATUS = {
  development: 'In Development',
  production: 'In Production',
  post: 'Post-Production',
  released: 'Released',
}

export const productionMeta = (p) => [p.type, p.year].filter(Boolean).join(' · ')

export const productions = [
  {
    slug: 'mind-states-uk',
    title: 'Mind States UK',
    type: 'Series - Crime/Drama/Thriller',
    year: '2026',
    featured: true,
    image: null,
    still: null,
    video: {
      title: 'Mind States UK - Episode 1',
      videoId: 'SnQglPC9S2M',
      intro: { wide: '/media/mind-states-ep1-still.jpg' },
      cover: '/media/mind-states-ep1-cover.jpg',
      picture: 2.08,
    },
    // Adds a second play button beside the first. Its link comes from premieres.js.
    nextEpisode: { slug: 'mind-states-ep2', label: 'Play Episode 2' },
    logline:
      'Five friends navigate daily life in Northwest London, juggling pressures from the streets, financial struggles, and differing aspirations for the future. Through flashbacks and personal reflections, Joe examines how their environment shapes his mindset and choices.',
  },
  {
    slug: 'mind-states-ep2',
    title: 'Mind States EP2',
    type: 'Out Now',
    image: '/media/mind-states-ep2-poster.jpg',
    coverArt: true,
    still: null,
  },
  {
    slug: 'coming-soon-1',
    title: 'Coming Soon',
    image: null,
    still: null,
  },
  {
    slug: 'coming-soon-2',
    title: 'Coming Soon',
    image: null,
    still: null,
  },
]
