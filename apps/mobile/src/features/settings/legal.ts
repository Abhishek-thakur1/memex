// TODO(brick-5): replace these drafts with the reviewed text. Google Play also needs the privacy
// policy and the account deletion page on the web.
export const SUPPORT_EMAIL = 'support@memexchange.in';

export const LEGAL = {
  // Changed the wording? Change TERMS_VERSION in packages/shared/src/auth.ts too.
  terms: {
    title: 'Terms',
    sections: [
      [
        'Coins are virtual',
        'MemeX coins are free and only for the game. They can’t be bought, sold, withdrawn or swapped for money, gifts or prizes.',
      ],
      ['Adults only', 'You must be 18 or older to use MemeX.'],
      [
        'What you can post',
        'No hateful, sexual or violent memes. No real people, logos, copyrighted characters or personal information. Every meme is checked before it is listed.',
      ],
      ['Not advice', 'Prices follow a formula in the game. Nothing here is financial advice.'],
      ['Contact', `Questions about these terms: ${SUPPORT_EMAIL}`],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      [
        'What we keep',
        'Your email for signing in, your trader name and avatar colour, the memes you post and your trades in the game.',
      ],
      ['Where it is', 'On servers in Mumbai, India.'],
      ['Leaving', 'You can delete your account in Profile at any time.'],
      ['Contact', `Questions about your data: ${SUPPORT_EMAIL}`],
    ],
  },
  guidelines: {
    title: 'Community rules',
    sections: [
      ['Be funny, not cruel', 'Joke about situations, not about who someone is.'],
      [
        'Report and block',
        'Use the flag on any meme to report it. Block a trader and you won’t see their memes again.',
      ],
      ['Contact', `Think we got a decision wrong? Write to ${SUPPORT_EMAIL}`],
    ],
  },
} as const satisfies Record<
  string,
  { title: string; sections: readonly (readonly [string, string])[] }
>;

export type LegalDoc = keyof typeof LEGAL;
