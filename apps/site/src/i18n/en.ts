import type { site } from '@/lib/site';

/** A paragraph, or a fact from `site`, with the note to show until it is decided. */
export type Block = string | { fact: keyof typeof site; undecided: string };

interface Question {
  question: string;
  answer: string;
}

interface Section {
  title: string;
  text: Block[];
}

export const en = {
  title: 'Loopi: live public transport for Bulgarian cities',
  description:
    'See what leaves near you in Sofia, Plovdiv, Varna and Burgas, find a way there, and know when to get off. Coming soon to iPhone and Apple Watch.',
  skip: 'Skip to the content',
  slogan: 'Hop on. Loop in.',
  nav: {
    label: 'Main menu',
    home: 'Loopi, home page',
    howItWorks: 'How it works',
    cities: 'Cities',
    support: 'Support',
    privacy: 'Privacy',
    language: 'Language',
  },
  footer: {
    independent:
      'Loopi is an independent app. No city or transport operator runs it. App pictures show an example trip in Sofia.',
    trademarks: 'iPhone, Apple Watch and Dynamic Island are trademarks of Apple Inc.',
  },
  landing: {
    hero: {
      left: ['Hop', 'on.'],
      right: ['Loop', 'in.'],
      lead: 'See what leaves near you, find a way to anywhere in town, and know when to get off.',
      soon: ['Coming soon to', 'iPhone and Apple Watch'],
      button: 'See how it works',
      picture:
        'The Now screen of Loopi at the stop Orlov Most: bus 94 to Studentski grad leaves in 3 minutes, and three more buses come after it.',
    },
    times: {
      title: 'Every time says how sure it is.',
      live: {
        time: '3 min',
        status: 'Live',
        text: 'The city shares where the bus is. The minutes count down as it comes closer.',
      },
      late: {
        time: '11 min',
        status: '4 min late',
        text: 'The bus is behind. You see the new time and how late it is.',
      },
      timetable: {
        time: '8:52',
        status: 'Timetable',
        text: 'No live data for this bus. You get the time from the timetable, and it is never shown as live.',
      },
      note: 'If a live time stops updating for 90 seconds, Loopi goes back to the timetable and tells you.',
    },
    plan: {
      title: 'Anywhere in town, in one search.',
      lead: 'Type an address, a place or a stop. Loopi puts walking, buses, trams, trolleybuses and the metro into one trip and shows the best way first.',
      fastest: { title: 'Fastest', text: 'You get there first.' },
      lessWalking: { title: 'Less walking', text: 'For heavy bags and bad weather.' },
      fewerChanges: { title: 'Fewer changes', text: 'Stay in your seat for longer.' },
      picture:
        'Routes to Winter Palace on a map of Sofia. The fastest takes 20 minutes with bus 94; two others are listed below it.',
    },
    ride: {
      title: 'Start the trip. Put your phone away.',
      lead: 'Loopi rides along until you get off.',
      island: {
        title: 'In the Dynamic Island',
        picture:
          'The Dynamic Island during a trip: bus 94 to Winter Palace, 10 minutes left, next stop Seminary, get off at 9:02.',
      },
      lockScreen: {
        title: 'On the Lock Screen',
        text: 'The next stop and the minutes left, without unlocking your phone.',
        picture: 'An iPhone Lock Screen with the trip on it: 10 minutes to Winter Palace.',
      },
      watch: {
        title: 'On your wrist',
        text: 'The same trip on your Apple Watch.',
        picture: 'An Apple Watch with the same trip: line 94, 10 minutes to Winter Palace.',
      },
      getOff: {
        title: 'Get off next',
        text: 'A clear message, a sound and a tap on your wrist before your stop.',
        picture: 'A full-screen message on an iPhone: get off next, Winter Palace.',
      },
    },
    cities: {
      title: 'Four cities from day one',
      names: ['Sofia', 'Plovdiv', 'Varna', 'Burgas'],
      every: 'Every city gets departures, route planning, timetables and help along the way.',
      live: 'Where a city shares live data, you see live times. Where it doesn’t, you see the timetable, and Loopi says so.',
    },
    good: {
      title: 'Good to know',
      position: {
        title: 'Your position stays yours',
        text: 'Loopi uses it to find stops near you and to follow your trip. Our server never stores it.',
      },
      account: {
        title: 'No account needed',
        text: 'Everything works without one. Make one only if you want your saved stops, lines and places on another phone.',
      },
      ads: {
        title: 'No ads, no tracking',
        text: 'There are no advertising or tracking tools inside Loopi.',
      },
      languages: {
        title: 'Four languages',
        text: 'Bulgarian, English, Ukrainian and German. Stop names come in Cyrillic or Latin letters to match.',
      },
      tickets: {
        title: 'No tickets in the app',
        text: 'Loopi shows times and routes. You pay for the ride the way your city asks.',
      },
      reading: {
        title: 'Easy to read',
        text: 'Light and dark, large text and VoiceOver. Colour is never the only sign.',
      },
    },
    soon: {
      title: 'Coming soon',
      text: 'First on iPhone and Apple Watch. Android comes later.',
    },
  },
  support: {
    title: 'Support',
    lead: 'Answers to common questions, and how to reach us.',
    write: {
      title: 'Write to us',
      text: 'Tell us your city, the line, the stop and the time you saw. A picture of the screen helps.',
      undecided: 'To decide: our email address. It is shown here in full',
      button: 'Write an email',
    },
    topics: [
      {
        title: 'Times',
        questions: [
          {
            question: 'What do Live, Estimated and Timetable mean?',
            answer:
              'Live means the city is sharing data about that vehicle right now. Estimated means Loopi worked the time out, for example from where the bus is. Timetable is the planned time, with no live data behind it.',
          },
          {
            question: 'Why are there no live times in my city?',
            answer:
              'Loopi shows live times only where a city shares live data and lets us use it. Everywhere else you get the timetable. You can still plan a trip and follow it.',
          },
          {
            question: 'A time was wrong. What can I do?',
            answer:
              'Look at Alerts in the app first: the line may have changed. If not, write to us with the line, the stop and the time you saw.',
          },
        ],
      },
      {
        title: 'Your trip',
        questions: [
          {
            question: 'Loopi doesn’t follow my trip',
            answer:
              'Check that Loopi may use your location. On your iPhone, open Settings, Privacy & Security, Location Services. When the signal is weak, Loopi estimates where you are and says so.',
          },
          {
            question: 'I don’t get the “Get off next” message',
            answer:
              'Check that notifications are on in two places: in Loopi under Settings, Notifications, and on your iPhone under Settings, Notifications, Loopi.',
          },
          {
            question: 'Can I use Loopi without sharing my location?',
            answer: 'Yes. Choose your city and your stop yourself.',
          },
        ],
      },
      {
        title: 'Account',
        questions: [
          {
            question: 'Do I need an account?',
            answer:
              'No, everything works without one. An account only keeps your saved stops, lines and places the same on every phone you use.',
          },
          {
            question: 'How do I delete my account?',
            answer:
              'In Loopi, tap your profile circle, then your account, then Delete account. Your saved stops, lines and places are removed from our server for good. What is saved on your phone stays there.',
          },
        ],
      },
      {
        title: 'The app',
        questions: [
          {
            question: 'Which devices does Loopi work on?',
            answer:
              'iPhone with iOS 18 or later, and Apple Watch with watchOS 11 or later. Android comes later.',
          },
          {
            question: 'Can I buy a ticket in Loopi?',
            answer:
              'No. Loopi shows times and routes. You pay for the ride the way your city asks.',
          },
        ],
      },
    ] as { title: string; questions: Question[] }[],
  },
  privacy: {
    title: 'Privacy',
    lead: 'What Loopi knows about you, where it is kept and how to remove it.',
    draft: 'Draft of 24 December 2026. To be checked by a lawyer before it is published.',
    onThisPage: 'On this page',
    /** The keys are the sections' addresses on the page, the same in every language. */
    sections: {
      responsible: {
        title: 'Who is responsible',
        text: [
          {
            fact: 'owner',
            undecided: 'To decide: the name and address of the person or company behind Loopi',
          },
        ],
      } as Section,
      location: {
        title: 'Your location',
        text: [
          'Loopi uses your location while the app is open or while a trip runs.',
          'To find stops near you or plan a route, the app sends your position to our server. The server uses it for the answer. It doesn’t store it or write it in its logs.',
          'Where you are during a trip stays on your own devices.',
        ],
      } as Section,
      updates: {
        title: 'Updates during a trip',
        text: [
          'Your trip can stay up to date while the app is closed. For that, our server keeps two things: a code that lets Apple deliver updates to your phone, and the vehicles in your trip. It never keeps your position.',
          'Both are deleted when the trip ends.',
        ],
      } as Section,
      'without-account': {
        title: 'What you save without an account',
        text: [
          'Saved stops, lines and places stay on your phone, and in your own iCloud if you use it.',
        ],
      } as Section,
      account: {
        title: 'What we keep if you make an account',
        text: [
          'An account is optional. If you make one, we keep your name, your email address, your photo if there is one, and your saved stops, lines and places. This way they are the same on every phone you use.',
          'We store your password only in a scrambled form that can’t be read back. If you sign in with Apple or Google, we keep the link to that account. Google may also give us your name and photo.',
          'Your trips and your position are never part of your account.',
        ],
      } as Section,
      deleting: {
        title: 'Deleting your account',
        text: [
          'In Loopi, tap your profile circle, then your account, then Delete account. This removes your account from our server for good. What is saved on your phone stays there.',
        ],
      } as Section,
      others: {
        title: 'Who else is involved',
        text: [
          'Apple delivers trip updates to your phone. Apple or Google confirm who you are if you sign in with them. The map comes from OpenFreeMap, so your phone asks its server for the parts of the map you look at.',
          {
            fact: 'processors',
            undecided: 'To decide: which companies host our server and send our emails',
          },
        ],
      } as Section,
      'no-tracking': {
        title: 'What Loopi doesn’t have',
        text: ['No ads, and no advertising or tracking tools.'],
      } as Section,
      choices: {
        title: 'Your choices',
        text: [
          'You can use Loopi without sharing your location, without notifications and without an account. You can change your mind at any time in the settings of Loopi and of your iPhone.',
        ],
      } as Section,
    },
    questions: {
      title: 'Questions about privacy',
      text: 'Write to',
      undecided: 'To decide: the address people write to',
    },
  },
};

export type Messages = typeof en;
