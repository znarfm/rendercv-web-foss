export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export const THEME_OPTIONS: SelectOption[] = [
  { value: "classic", label: "Classic", description: "Timeless clean two-column layout" },
  { value: "ember", label: "Ember", description: "Warm modern aesthetic with clean typography" },
  { value: "engineeringclassic", label: "Engineering Classic", description: "Dense traditional technical resume" },
  { value: "engineeringresumes", label: "Engineering Resumes", description: "Standard r/EngineeringResumes layout" },
  { value: "harvard", label: "Harvard", description: "Formal academic & executive styling" },
  { value: "ink", label: "Ink", description: "Minimalist high-contrast print design" },
  { value: "moderncv", label: "ModernCV", description: "Popular LaTeX-inspired layout" },
  { value: "opal", label: "Opal", description: "Contemporary soft-accent resume" },
  { value: "sb2nov", label: "Sb2nov", description: "Compact single-page tech resume format" },
];

export const SOCIAL_PLATFORM_OPTIONS: SelectOption[] = [
  { value: "GitHub", label: "GitHub" },
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "GitLab", label: "GitLab" },
  { value: "Twitter", label: "Twitter / X" },
  { value: "Mastodon", label: "Mastodon" },
  { value: "StackOverflow", label: "Stack Overflow" },
  { value: "YouTube", label: "YouTube" },
  { value: "Website", label: "Personal Website" },
];

export const FONT_OPTIONS: SelectOption[] = [
  { value: "Source Sans 3", label: "Source Sans 3 (Default)" },
  { value: "Roboto", label: "Roboto" },
  { value: "Open Sans", label: "Open Sans" },
  { value: "Lato", label: "Lato" },
  { value: "EB Garamond", label: "EB Garamond (Serif)" },
  { value: "Linux Libertine", label: "Linux Libertine (Classic Serif)" },
];

export const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: "letter", label: "US Letter (8.5 × 11 in)" },
  { value: "a4", label: "A4 (210 × 297 mm)" },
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
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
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


