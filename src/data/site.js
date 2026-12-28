// Site-wide settings. Everything here is safe to edit.

export const site = {
  name: 'BOA Network',
  longName: 'Best Of All Networks',
  location: 'United Kingdom',
  email: 'info@boanetworks.com',
  castingEmail: 'info@boanetworks.com',
  // Showreel videos, shown top to bottom in this order, in the BOA player.
  // videoId: the end of the YouTube link. intro.wide: textless art before it plays.
  // cover: art while paused. next: what to offer when it ends.
  showreel: [
    {
      label: '01 - Trailer',
      title: 'Mind States UK | Episode 2: The Twins | Official Trailer',
      videoId: 'nWNf5M_vE1c',
      intro: { wide: '/media/mind-states-ep2-still.jpg' },
      cover: '/media/mind-states-ep2-cover.jpg',
      picture: 2.39,
      next: { slug: 'mind-states-ep2', label: 'Watch Episode 2' },
    },
  ],
  // e.g. { label: 'Instagram', href: 'https://instagram.com/yourhandle' }
  socials: [],
}

export const nav = [
  { to: '/about', label: 'About' },
  { to: '/productions', label: 'Productions' },
  { to: '/talent', label: 'Talent' },
  { to: '/access', label: 'Access' },
  { to: '/contact', label: 'Contact' },
]

// Founders' own words.
export const founders = [
  {
    name: 'Joseph Boat',
    role: 'Co-founder',
    image: '/media/Joseph-Boat.jpg',
    avatar: '/media/Joseph-Boat-avatar.jpg', // face crop for the footer
    line: 'Talent was never the problem. Access was.',
    bio: 'A confident leader who is always looking for ways for all of us to win. My goal is to create chances and opportunities for people who the door has been closed on and not given a chance, yet they are talented and have what it takes, they just need exposure. Profile is charismatic and a people’s person, great at networking in any environment. Inside I am shy, but on the outside I portray a very confident, assertive demeanour. Overall, walk with love.',
  },
  {
    name: 'David O',
    role: 'Co-founder',
    image: '/media/David-O.jpg',
    avatar: '/media/David-O-avatar.jpg', // face crop for the footer
    line: 'We are not here to guard the door. We are here to hold it open.',
    bio: 'Very observant, quiet and reserved in profile, yet very thoughtful and one of the most helpful, outgoing people you’ll meet. He is technically and creatively up to date, good with all equipment and setup. He has done everything creatively from a camera and editing standpoint, so he is well experienced.',
  },
]
