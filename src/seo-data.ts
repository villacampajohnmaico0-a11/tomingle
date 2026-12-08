const siteUrl = 'https://tomingle.vercel.app'

export const faqItems = [
  {
    question: 'Is Tomingle an Omegle alternative?',
    answer: 'Yes. Tomingle is a browser-based alternative for adults who want to meet new people through random video chat. It is designed for spontaneous conversations, with controls to skip or leave a match.',
  },
  {
    question: 'Do I need an account to talk to strangers?',
    answer: 'No account is needed to start a video chat. Choose the chat option, review the age confirmation, and allow camera or microphone access when you are ready.',
  },
  {
    question: 'How does random video chat work?',
    answer: 'Tomingle connects you with another person who is available to chat. Video and audio use WebRTC between browsers, and text messages are relayed through the signaling service.',
  },
  {
    question: 'What safety controls are available?',
    answer: 'Tomingle is for adults 18 and older. You can skip or leave a conversation, block a participant, and submit a report. Do not share personal or financial information with strangers.',
  },
]

export interface SeoPage {
  title: string
  description: string
  path: string | null
  index: boolean
  structuredData?: unknown[]
}

export const seoPages: Record<'home' | 'chat' | 'privacy' | 'terms' | 'notFound', SeoPage> = {
  home: {
    title: 'Tomingle - Free Random Video Chat | Omegle Alternative',
    description: 'Meet new people with Tomingle, a free random video chat and Omegle alternative. Talk to strangers, skip anytime, and connect through peer-to-peer video.',
    path: '/',
    index: true,
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Tomingle',
        url: siteUrl,
        logo: `${siteUrl}/favicon.svg`,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Tomingle',
        url: siteUrl,
        description: 'A browser-based random video chat for adults to meet new people and start spontaneous conversations.',
        applicationCategory: 'CommunicationApplication',
        operatingSystem: 'Any web browser',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: answer,
          },
        })),
      },
    ],
  },
  chat: {
    title: 'Random Video Chat With Strangers - Start Here | Tomingle',
    description: 'Choose your camera and microphone, join random video chat, and meet someone new. Tomingle is a web-based Omegle alternative for spontaneous conversations.',
    path: '/chat',
    index: false,
  },
  privacy: {
    title: 'Privacy Policy: Video Chat Data & Privacy | Tomingle',
    description: 'Learn how Tomingle handles peer-to-peer video, text chat, connection data, user reports, and country matching, plus what information is or is not stored.',
    path: '/privacy',
    index: true,
  },
  terms: {
    title: 'Random Video Chat Terms of Use | Tomingle',
    description: 'Read the rules for Tomingle’s random video chat, including adult-only eligibility, respectful conduct, safety controls, reporting, and country matching.',
    path: '/terms',
    index: true,
  },
  notFound: {
    title: 'Page Not Found | Tomingle',
    description: 'We could not find that Tomingle page. Check the URL or return to the homepage to learn about random video chat, safety controls, and talking to strangers.',
    path: null,
    index: false,
  },
}
