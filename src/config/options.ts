interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export const THEME_OPTIONS: SelectOption[] = [
  { value: "classic", label: "Classic", description: "Timeless clean single-column layout" },
  {
    value: "harvard",
    label: "Harvard",
    description: "Formal academic & executive styling",
  },
  {
    value: "engineeringresumes",
    label: "Engineering Resumes",
    description: "Standard r/EngineeringResumes layout",
  },
  {
    value: "engineeringclassic",
    label: "Engineering Classic",
    description: "Dense traditional technical resume",
  },
  { value: "sb2nov", label: "Sb2nov", description: "Compact single-page tech resume format" },
  { value: "moderncv", label: "ModernCV", description: "Popular LaTeX-inspired layout" },
  { value: "ember", label: "Ember", description: "Warm editorial layout with accent highlights" },
  { value: "ink", label: "Ink", description: "Crisp monochrome typographic design" },
  { value: "opal", label: "Opal", description: "Refined modern layout with subtle styling" },
];

export const SOCIAL_PLATFORM_OPTIONS: SelectOption[] = [
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "GitHub", label: "GitHub" },
  { value: "GitLab", label: "GitLab" },
  { value: "IMDB", label: "IMDB" },
  { value: "Instagram", label: "Instagram" },
  { value: "ORCID", label: "ORCID" },
  { value: "Mastodon", label: "Mastodon" },
  { value: "StackOverflow", label: "Stack Overflow" },
  { value: "ResearchGate", label: "ResearchGate" },
  { value: "YouTube", label: "YouTube" },
  { value: "Google Scholar", label: "Google Scholar" },
  { value: "Telegram", label: "Telegram" },
  { value: "WhatsApp", label: "WhatsApp" },
  { value: "Leetcode", label: "Leetcode" },
  { value: "X", label: "X" },
  { value: "Bluesky", label: "Bluesky" },
  { value: "Reddit", label: "Reddit" },
];

export const FONT_OPTIONS: SelectOption[] = [
  { value: "Source Sans 3", label: "Source Sans 3 (Classic default)" },
  { value: "XCharter", label: "XCharter (Harvard / Engineering Resumes)" },
  { value: "Raleway", label: "Raleway (Engineering Classic)" },
  { value: "New Computer Modern", label: "New Computer Modern (Sb2nov)" },
  { value: "Fontin", label: "Fontin (ModernCV)" },
  { value: "Roboto", label: "Roboto" },
  { value: "Open Sans", label: "Open Sans" },
  { value: "Lato", label: "Lato" },
  { value: "EB Garamond", label: "EB Garamond (Serif)" },
  { value: "Linux Libertine", label: "Linux Libertine (Classic Serif)" },
];

export const LANGUAGE_OPTIONS: SelectOption[] = [
  { value: "english", label: "🇬🇧 English" },
  { value: "arabic", label: "🇸🇦 Arabic" },
  { value: "danish", label: "🇩🇰 Danish" },
  { value: "dutch", label: "🇳🇱 Dutch" },
  { value: "french", label: "🇫🇷 French" },
  { value: "german", label: "🇩🇪 German" },
  { value: "hebrew", label: "🇮🇱 Hebrew" },
  { value: "hindi", label: "🇮🇳 Hindi" },
  { value: "hungarian", label: "🇭🇺 Hungarian" },
  { value: "indonesian", label: "🇮🇩 Indonesian" },
  { value: "italian", label: "🇮🇹 Italian" },
  { value: "japanese", label: "🇯🇵 Japanese" },
  { value: "korean", label: "🇰🇷 Korean" },
  { value: "mandarin_chinese", label: "🇨🇳 Mandarin Chinese" },
  { value: "norwegian_bokmål", label: "🇳🇴 Norwegian Bokmål" },
  { value: "norwegian_nynorsk", label: "🇳🇴 Norwegian Nynorsk" },
  { value: "persian", label: "🇮🇷 Persian" },
  { value: "portuguese", label: "🇵🇹 Portuguese" },
  { value: "russian", label: "🇷🇺 Russian" },
  { value: "spanish", label: "🇪🇸 Spanish" },
  { value: "turkish", label: "🇹🇷 Turkish" },
  { value: "vietnamese", label: "🇻🇳 Vietnamese" },
];

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const STARTER_TEMPLATE_YAML = `cv:
  name: John Doe
  headline: Software Engineer
  location: San Francisco, CA
  email: john.doe@example.com
  phone: "+1-202-555-0123"
  website: https://example.com
  social_networks:
    - network: GitHub
      username: johndoe
    - network: LinkedIn
      username: johndoe
  sections:
    summary:
      - Experienced software engineer specializing in web applications and distributed systems.
    experience:
      - company: Acme Corporation
        position: Software Engineer
        date: 2023-01 to Present
        location: San Francisco, CA
        highlights:
          - Designed and implemented performant REST and GraphQL APIs.
          - Improved build and test execution pipeline by 40%.
    education:
      - institution: University of California, Berkeley
        area: Computer Science
        degree: BS
        date: 2019 - 2023
        highlights:
          - Dean's Honors List
design:
  theme: classic
`;
