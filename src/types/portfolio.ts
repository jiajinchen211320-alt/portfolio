export type SectionId = 'hero' | 'works' | 'about' | 'experience' | 'contact';

export interface SectionConfig {
  id: SectionId;
  label: string;
  visible: boolean;
}

export interface HeroCard {
  id: string;
  title: string;
  image: string;
  slot: number;
}

export interface WorkMediaItem {
  id: string;
  type: 'image' | 'video' | 'pdf';
  url: string;
  caption?: string;
}

export interface WorkIntroPanel {
  projectType: string;
  background: string;
  role: string;
}

export interface WorkCrop {
  scale: number; // 50 - 250
  x: number; // 0 - 100
  y: number; // 0 - 100
}

export interface WorkItem {
  id: string;
  title: string;
  subtitle: string;
  cover: string;
  crop: WorkCrop;
  media: WorkMediaItem[];
  introPanel: WorkIntroPanel | null;
}

export interface NoteItem {
  id: string;
  text: string;
  tint: string;
}

export interface ExperienceItem {
  id: string;
  period: string;
  company: string;
  role: string;
  description: string;
}

export interface PortfolioData {
  themeColor: string;
  characterGender: 'male' | 'female';
  hero: {
    eyebrow: string;
    titleStart: string;
    titleAccent: string;
    subtitle: string;
    ctaText: string;
    cards: HeroCard[];
  };
  works: {
    title: string;
    subtitle: string;
    items: WorkItem[];
  };
  about: {
    greeting: string;
    prefix: string;
    name: string;
    enTitle: string;
    occupation: string;
    bio: string;
    ctaPrimary: string;
    ctaSecondary: string;
    avatar: string;
    statusBadge: {
      visible: boolean;
      tag: string;
      text: string;
    };
    notes: NoteItem[];
  };
  experience: {
    eyebrow: string;
    enTitle: string;
    subtitle: string;
    items: ExperienceItem[];
  };
  contact: {
    eyebrow: string;
    headline: string;
    description: string;
    tags: string[];
    phone: string;
    qrCode: string;
    qrCaption: string;
  };
  sections: SectionConfig[];
}
