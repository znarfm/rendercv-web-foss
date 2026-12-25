import type { DesignRecord } from "./designPatch";

export interface ThemeFontFamily {
  body: string;
  name: string;
  headline: string;
  connections: string;
  section_titles: string;
}

export interface ThemeTypographyToggle {
  name: boolean;
  headline: boolean;
  connections: boolean;
  section_titles: boolean;
}

export interface ThemeDefaults {
  page: {
    size: string;
    top_margin: string;
    bottom_margin: string;
    left_margin: string;
    right_margin: string;
    show_footer: boolean;
    show_top_note: boolean;
  };
  colors: {
    body: string;
    name: string;
    headline: string;
    connections: string;
    section_titles: string;
    links: string;
    footer: string;
    top_note: string;
  };
  typography: {
    line_spacing: string;
    alignment: string;
    date_and_location_column_alignment: string;
    font_family: ThemeFontFamily;
    font_size: ThemeFontFamily;
    small_caps: ThemeTypographyToggle;
    bold: ThemeTypographyToggle;
  };
  header: {
    alignment: string;
    photo_position: string;
    photo_width: string;
    photo_space_left: string;
    photo_space_right: string;
    space_below_name: string;
    space_below_headline: string;
    space_below_connections: string;
    connections: {
      phone_number_format: string;
      hyperlink: boolean;
      show_icons: boolean;
      display_urls_instead_of_usernames: boolean;
      separator: string;
      space_between_connections: string;
    };
  };
  links: {
    underline: boolean;
    show_external_link_icon: boolean;
  };
  section_titles: {
    type: string;
    line_thickness: string;
    space_above: string;
    space_below: string;
  };
  entries: {
    allow_page_break: boolean;
    space_between_columns: string;
    highlights: {
      bullet: string;
      space_between_bullet_and_text: string;
    };
  };
  templates: {
    footer: string;
    top_note: string;
    single_date: string;
    date_range: string;
  };
}

/**
 * Built-in RenderCV v2.8 theme defaults sourced from schema.json and other_themes/*.yaml.
 * Used as display fallbacks so unset YAML keys reflect the active theme without writing them to YAML.
 */
export const THEME_DEFAULTS: Record<string, ThemeDefaults> = {
  classic: {
    page: {
      size: "us-letter",
      top_margin: "0.7in",
      bottom_margin: "0.7in",
      left_margin: "0.7in",
      right_margin: "0.7in",
      show_footer: true,
      show_top_note: true,
    },
    colors: {
      body: "rgb(0, 0, 0)",
      name: "rgb(0, 79, 144)",
      headline: "rgb(0, 79, 144)",
      connections: "rgb(0, 79, 144)",
      section_titles: "rgb(0, 79, 144)",
      links: "rgb(0, 79, 144)",
      footer: "rgb(128, 128, 128)",
      top_note: "rgb(128, 128, 128)",
    },
    typography: {
      line_spacing: "0.6em",
      alignment: "justified",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "Source Sans 3",
        name: "Source Sans 3",
        headline: "Source Sans 3",
        connections: "Source Sans 3",
        section_titles: "Source Sans 3",
      },
      font_size: {
        body: "10pt",
        name: "30pt",
        headline: "10pt",
        connections: "10pt",
        section_titles: "1.4em",
      },
      small_caps: {
        name: false,
        headline: false,
        connections: false,
        section_titles: false,
      },
      bold: {
        name: true,
        headline: false,
        connections: false,
        section_titles: true,
      },
    },
    header: {
      alignment: "center",
      photo_position: "left",
      photo_width: "3.5cm",
      photo_space_left: "0.4cm",
      photo_space_right: "0.4cm",
      space_below_name: "0.7cm",
      space_below_headline: "0.7cm",
      space_below_connections: "0.7cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: true,
        display_urls_instead_of_usernames: false,
        separator: "",
        space_between_connections: "0.5cm",
      },
    },
    links: {
      underline: false,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "with_partial_line",
      line_thickness: "0.5pt",
      space_above: "0.5cm",
      space_below: "0.3cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.1cm",
      highlights: {
        bullet: "\u2022",
        space_between_bullet_and_text: "0.5em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
  harvard: {
    page: {
      size: "us-letter",
      top_margin: "0.5in",
      bottom_margin: "0.5in",
      left_margin: "0.5in",
      right_margin: "0.5in",
      show_footer: true,
      show_top_note: false,
    },
    colors: {
      body: "rgb(0, 0, 0)",
      name: "rgb(0,0,0)",
      headline: "rgb(0,0,0)",
      connections: "rgb(0,0,0)",
      section_titles: "rgb(0,0,0)",
      links: "rgb(0,0,0)",
      footer: "rgb(128, 128, 128)",
      top_note: "rgb(128, 128, 128)",
    },
    typography: {
      line_spacing: "0.6em",
      alignment: "justified",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "XCharter",
        name: "XCharter",
        headline: "XCharter",
        connections: "XCharter",
        section_titles: "XCharter",
      },
      font_size: {
        body: "10pt",
        name: "25pt",
        headline: "10pt",
        connections: "9pt",
        section_titles: "1.3em",
      },
      small_caps: {
        name: false,
        headline: false,
        connections: false,
        section_titles: false,
      },
      bold: {
        name: true,
        headline: false,
        connections: false,
        section_titles: true,
      },
    },
    header: {
      alignment: "center",
      photo_position: "left",
      photo_width: "3.5cm",
      photo_space_left: "0.4cm",
      photo_space_right: "0.4cm",
      space_below_name: "0.5cm",
      space_below_headline: "0.5cm",
      space_below_connections: "0.5cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: false,
        display_urls_instead_of_usernames: false,
        separator: "\u2022",
        space_between_connections: "0.4cm",
      },
    },
    links: {
      underline: false,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "centered_with_centered_partial_line",
      line_thickness: "0.5pt",
      space_above: "0.5cm",
      space_below: "0.2cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.1cm",
      highlights: {
        bullet: "\u2022",
        space_between_bullet_and_text: "0.5em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
  engineeringresumes: {
    page: {
      size: "us-letter",
      top_margin: "0.7in",
      bottom_margin: "0.7in",
      left_margin: "0.7in",
      right_margin: "0.7in",
      show_footer: false,
      show_top_note: true,
    },
    colors: {
      body: "rgb(0, 0, 0)",
      name: "rgb(0,0,0)",
      headline: "rgb(0,0,0)",
      connections: "rgb(0,0,0)",
      section_titles: "rgb(0,0,0)",
      links: "rgb(0,0,0)",
      footer: "rgb(128, 128, 128)",
      top_note: "rgb(128, 128, 128)",
    },
    typography: {
      line_spacing: "0.6em",
      alignment: "justified",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "XCharter",
        name: "XCharter",
        headline: "XCharter",
        connections: "XCharter",
        section_titles: "XCharter",
      },
      font_size: {
        body: "10pt",
        name: "25pt",
        headline: "10pt",
        connections: "10pt",
        section_titles: "1.2em",
      },
      small_caps: {
        name: false,
        headline: false,
        connections: false,
        section_titles: false,
      },
      bold: {
        name: false,
        headline: false,
        connections: false,
        section_titles: true,
      },
    },
    header: {
      alignment: "center",
      photo_position: "left",
      photo_width: "3.5cm",
      photo_space_left: "0.4cm",
      photo_space_right: "0.4cm",
      space_below_name: "0.7cm",
      space_below_headline: "0.7cm",
      space_below_connections: "0.7cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: false,
        display_urls_instead_of_usernames: true,
        separator: "|",
        space_between_connections: "0.5cm",
      },
    },
    links: {
      underline: true,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "with_full_line",
      line_thickness: "0.5pt",
      space_above: "0.5cm",
      space_below: "0.3cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.1cm",
      highlights: {
        bullet: "\u25cf",
        space_between_bullet_and_text: "0.3em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
  engineeringclassic: {
    page: {
      size: "us-letter",
      top_margin: "0.7in",
      bottom_margin: "0.7in",
      left_margin: "0.7in",
      right_margin: "0.7in",
      show_footer: true,
      show_top_note: true,
    },
    colors: {
      body: "rgb(0, 0, 0)",
      name: "rgb(0, 79, 144)",
      headline: "rgb(0, 79, 144)",
      connections: "rgb(0, 79, 144)",
      section_titles: "rgb(0, 79, 144)",
      links: "rgb(0, 79, 144)",
      footer: "rgb(128, 128, 128)",
      top_note: "rgb(128, 128, 128)",
    },
    typography: {
      line_spacing: "0.6em",
      alignment: "justified",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "Raleway",
        name: "Raleway",
        headline: "Raleway",
        connections: "Raleway",
        section_titles: "Raleway",
      },
      font_size: {
        body: "10pt",
        name: "30pt",
        headline: "10pt",
        connections: "10pt",
        section_titles: "1.4em",
      },
      small_caps: {
        name: false,
        headline: false,
        connections: false,
        section_titles: false,
      },
      bold: {
        name: false,
        headline: false,
        connections: false,
        section_titles: false,
      },
    },
    header: {
      alignment: "left",
      photo_position: "left",
      photo_width: "3.5cm",
      photo_space_left: "0.4cm",
      photo_space_right: "0.4cm",
      space_below_name: "0.7cm",
      space_below_headline: "0.7cm",
      space_below_connections: "0.7cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: true,
        display_urls_instead_of_usernames: false,
        separator: "",
        space_between_connections: "0.5cm",
      },
    },
    links: {
      underline: false,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "with_full_line",
      line_thickness: "0.5pt",
      space_above: "0.5cm",
      space_below: "0.3cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.1cm",
      highlights: {
        bullet: "\u2022",
        space_between_bullet_and_text: "0.5em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
  sb2nov: {
    page: {
      size: "us-letter",
      top_margin: "0.7in",
      bottom_margin: "0.7in",
      left_margin: "0.7in",
      right_margin: "0.7in",
      show_footer: true,
      show_top_note: true,
    },
    colors: {
      body: "rgb(0, 0, 0)",
      name: "rgb(0,0,0)",
      headline: "rgb(0,0,0)",
      connections: "rgb(0,0,0)",
      section_titles: "rgb(0,0,0)",
      links: "rgb(0,0,0)",
      footer: "rgb(128, 128, 128)",
      top_note: "rgb(128, 128, 128)",
    },
    typography: {
      line_spacing: "0.6em",
      alignment: "justified",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "New Computer Modern",
        name: "New Computer Modern",
        headline: "New Computer Modern",
        connections: "New Computer Modern",
        section_titles: "New Computer Modern",
      },
      font_size: {
        body: "10pt",
        name: "30pt",
        headline: "10pt",
        connections: "10pt",
        section_titles: "1.4em",
      },
      small_caps: {
        name: false,
        headline: false,
        connections: false,
        section_titles: false,
      },
      bold: {
        name: true,
        headline: false,
        connections: false,
        section_titles: true,
      },
    },
    header: {
      alignment: "center",
      photo_position: "left",
      photo_width: "3.5cm",
      photo_space_left: "0.4cm",
      photo_space_right: "0.4cm",
      space_below_name: "0.7cm",
      space_below_headline: "0.7cm",
      space_below_connections: "0.7cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: false,
        display_urls_instead_of_usernames: true,
        separator: "\u2022",
        space_between_connections: "0.5cm",
      },
    },
    links: {
      underline: true,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "with_full_line",
      line_thickness: "0.5pt",
      space_above: "0.5cm",
      space_below: "0.3cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.1cm",
      highlights: {
        bullet: "\u25e6",
        space_between_bullet_and_text: "0.5em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
  moderncv: {
    page: {
      size: "us-letter",
      top_margin: "0.7in",
      bottom_margin: "0.7in",
      left_margin: "0.7in",
      right_margin: "0.7in",
      show_footer: true,
      show_top_note: true,
    },
    colors: {
      body: "rgb(0, 0, 0)",
      name: "rgb(0, 79, 144)",
      headline: "rgb(0, 79, 144)",
      connections: "rgb(0, 79, 144)",
      section_titles: "rgb(0, 79, 144)",
      links: "rgb(0, 79, 144)",
      footer: "rgb(128, 128, 128)",
      top_note: "rgb(128, 128, 128)",
    },
    typography: {
      line_spacing: "0.6em",
      alignment: "justified",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "Fontin",
        name: "Fontin",
        headline: "Fontin",
        connections: "Fontin",
        section_titles: "Fontin",
      },
      font_size: {
        body: "10pt",
        name: "25pt",
        headline: "10pt",
        connections: "10pt",
        section_titles: "1.4em",
      },
      small_caps: {
        name: false,
        headline: false,
        connections: false,
        section_titles: false,
      },
      bold: {
        name: false,
        headline: false,
        connections: false,
        section_titles: false,
      },
    },
    header: {
      alignment: "left",
      photo_position: "left",
      photo_width: "4.15cm",
      photo_space_left: "0cm",
      photo_space_right: "0.3cm",
      space_below_name: "0.7cm",
      space_below_headline: "0.7cm",
      space_below_connections: "0.7cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: true,
        display_urls_instead_of_usernames: false,
        separator: "",
        space_between_connections: "0.5cm",
      },
    },
    links: {
      underline: true,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "moderncv",
      line_thickness: "0.15cm",
      space_above: "0.55cm",
      space_below: "0.3cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.3cm",
      highlights: {
        bullet: "\u2022",
        space_between_bullet_and_text: "0.3em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
  ember: {
    page: {
      size: "us-letter",
      top_margin: "0.6in",
      bottom_margin: "0.6in",
      left_margin: "0.6in",
      right_margin: "0.6in",
      show_footer: true,
      show_top_note: true,
    },
    colors: {
      body: "rgb(35, 31, 32)",
      name: "rgb(155, 35, 25)",
      headline: "rgb(90, 60, 55)",
      connections: "rgb(100, 75, 68)",
      section_titles: "rgb(155, 35, 25)",
      links: "rgb(155, 35, 25)",
      footer: "rgb(140, 125, 118)",
      top_note: "rgb(140, 125, 118)",
    },
    typography: {
      line_spacing: "0.6em",
      alignment: "justified-with-no-hyphenation",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "Ubuntu",
        name: "Gentium Book Plus",
        headline: "Gentium Book Plus",
        connections: "Ubuntu",
        section_titles: "Ubuntu",
      },
      font_size: {
        body: "10pt",
        name: "30pt",
        headline: "10.5pt",
        connections: "9pt",
        section_titles: "1.25em",
      },
      small_caps: {
        name: false,
        headline: true,
        connections: false,
        section_titles: true,
      },
      bold: {
        name: true,
        headline: false,
        connections: false,
        section_titles: false,
      },
    },
    header: {
      alignment: "center",
      photo_position: "left",
      photo_width: "3.5cm",
      photo_space_left: "0.4cm",
      photo_space_right: "0.4cm",
      space_below_name: "0.5cm",
      space_below_headline: "0.4cm",
      space_below_connections: "0.6cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: false,
        display_urls_instead_of_usernames: false,
        separator: "\u00b7",
        space_between_connections: "0.5cm",
      },
    },
    links: {
      underline: true,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "centered_without_line",
      line_thickness: "0.5pt",
      space_above: "0.55cm",
      space_below: "0.25cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.15cm",
      highlights: {
        bullet: "\u25c6",
        space_between_bullet_and_text: "0.5em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
  ink: {
    page: {
      size: "us-letter",
      top_margin: "0.6in",
      bottom_margin: "0.6in",
      left_margin: "0.6in",
      right_margin: "0.6in",
      show_footer: true,
      show_top_note: true,
    },
    colors: {
      body: "rgb(0, 0, 0)",
      name: "rgb(42, 24, 82)",
      headline: "rgb(42, 24, 82)",
      connections: "rgb(70, 50, 110)",
      section_titles: "rgb(42, 24, 82)",
      links: "rgb(42, 24, 82)",
      footer: "rgb(120, 100, 140)",
      top_note: "rgb(120, 100, 140)",
    },
    typography: {
      line_spacing: "0.55em",
      alignment: "justified",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "EB Garamond",
        name: "EB Garamond",
        headline: "EB Garamond",
        connections: "EB Garamond",
        section_titles: "EB Garamond",
      },
      font_size: {
        body: "10pt",
        name: "32pt",
        headline: "11pt",
        connections: "10pt",
        section_titles: "1.4em",
      },
      small_caps: {
        name: false,
        headline: false,
        connections: false,
        section_titles: true,
      },
      bold: {
        name: true,
        headline: false,
        connections: false,
        section_titles: true,
      },
    },
    header: {
      alignment: "left",
      photo_position: "left",
      photo_width: "3.5cm",
      photo_space_left: "0.4cm",
      photo_space_right: "0.4cm",
      space_below_name: "0.5cm",
      space_below_headline: "0.4cm",
      space_below_connections: "0.5cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: false,
        display_urls_instead_of_usernames: true,
        separator: "|",
        space_between_connections: "0.4cm",
      },
    },
    links: {
      underline: true,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "without_line",
      line_thickness: "0.5pt",
      space_above: "0.5cm",
      space_below: "0.2cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.2cm",
      highlights: {
        bullet: "\u2022",
        space_between_bullet_and_text: "0.4em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
  opal: {
    page: {
      size: "us-letter",
      top_margin: "0.65in",
      bottom_margin: "0.65in",
      left_margin: "0.65in",
      right_margin: "0.65in",
      show_footer: false,
      show_top_note: false,
    },
    colors: {
      body: "rgb(0, 0, 0)",
      name: "rgb(0, 100, 90)",
      headline: "rgb(0, 80, 72)",
      connections: "rgb(0, 80, 72)",
      section_titles: "rgb(0, 100, 90)",
      links: "rgb(0, 100, 90)",
      footer: "rgb(100, 140, 135)",
      top_note: "rgb(100, 140, 135)",
    },
    typography: {
      line_spacing: "0.6em",
      alignment: "left",
      date_and_location_column_alignment: "right",
      font_family: {
        body: "Lato",
        name: "Lato",
        headline: "Lato",
        connections: "Lato",
        section_titles: "Lato",
      },
      font_size: {
        body: "10pt",
        name: "26pt",
        headline: "10pt",
        connections: "9pt",
        section_titles: "1.2em",
      },
      small_caps: {
        name: false,
        headline: true,
        connections: false,
        section_titles: true,
      },
      bold: {
        name: true,
        headline: false,
        connections: false,
        section_titles: false,
      },
    },
    header: {
      alignment: "center",
      photo_position: "left",
      photo_width: "3.5cm",
      photo_space_left: "0.4cm",
      photo_space_right: "0.4cm",
      space_below_name: "0.3cm",
      space_below_headline: "0.3cm",
      space_below_connections: "0.6cm",
      connections: {
        phone_number_format: "national",
        hyperlink: true,
        show_icons: true,
        display_urls_instead_of_usernames: false,
        separator: "\u2022",
        space_between_connections: "0.5cm",
      },
    },
    links: {
      underline: false,
      show_external_link_icon: false,
    },
    section_titles: {
      type: "centered_without_line",
      line_thickness: "0.4pt",
      space_above: "0.55cm",
      space_below: "0.25cm",
    },
    entries: {
      allow_page_break: false,
      space_between_columns: "0.1cm",
      highlights: {
        bullet: "\u25e6",
        space_between_bullet_and_text: "0.5em",
      },
    },
    templates: {
      footer: "*NAME -- PAGE_NUMBER/TOTAL_PAGES*",
      top_note: "*LAST_UPDATED CURRENT_DATE*",
      single_date: "MONTH_ABBREVIATION YEAR",
      date_range: "START_DATE \u2013 END_DATE",
    },
  },
};

export function getThemeDefaults(theme?: string): ThemeDefaults {
  if (theme && theme in THEME_DEFAULTS) {
    return THEME_DEFAULTS[theme];
  }
  return THEME_DEFAULTS.classic;
}

export function getFontFamilyValue(
  design: DesignRecord,
  defaults: ThemeDefaults,
  field: keyof ThemeFontFamily,
): string {
  const fontFamily = design.typography?.font_family;
  if (typeof fontFamily === "string" && fontFamily.trim()) {
    return fontFamily;
  }
  if (fontFamily && typeof fontFamily === "object" && typeof fontFamily[field] === "string") {
    return fontFamily[field];
  }
  return defaults.typography.font_family[field];
}

export function hasDesignOverrides(design: DesignRecord): boolean {
  return Object.entries(design).some(([key, value]) => key !== "theme" && value !== undefined);
}
