import { LanguageCode } from "../api/client";

export const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  sampleVoicePrompt: string;
  demoElectricianPrompt: string;
  speechHint: string;
}[] = [
  {
    code: "en",
    nativeName: "English",
    englishName: "English (India)",
    sampleVoicePrompt: "Repair my water pump for 1500 rupees and complete it by Friday.",
    demoElectricianPrompt: "Electrical repair for 1200 rupees, complete by Friday.",
    speechHint: "Speak naturally in English, e.g. service, amount in rupees, and deadline.",
  },
  {
    code: "hi",
    nativeName: "हिन्दी",
    englishName: "Hindi",
    sampleVoicePrompt: "पानी की मोटर की मरम्मत 1500 रुपये में शुक्रवार तक पूरी करनी है।",
    demoElectricianPrompt: "बिजली की मरम्मत 1200 रुपये में शुक्रवार तक पूरी करनी है।",
    speechHint: "हिन्दी में बोलें — काम, राशि (रुपये) और समय सीमा बताएं।",
  },
  {
    code: "ta",
    nativeName: "தமிழ்",
    englishName: "Tamil",
    sampleVoicePrompt: "தண்ணீர் பம்ப் பழுது 1500 ரூபாய் வெள்ளிக்கிழமைக்குள் முடிக்க வேண்டும்.",
    demoElectricianPrompt: "மின்சார பழுது 1200 ரூபாய் வெள்ளிக்கிழமைக்குள் முடிக்க வேண்டும்.",
    speechHint: "தமிழில் பேசவும் — வேலை, தொகை (ரூபாய்) மற்றும் காலக்கெடுவைக் குறிப்பிடவும்.",
  },
];

export const ROLE_TEMPLATES = [
  "Customer",
  "Electrician",
  "Plumber",
  "Mechanic",
  "Domestic Worker",
  "Carpenter",
  "Freelancer",
  "Small Business Owner",
];
