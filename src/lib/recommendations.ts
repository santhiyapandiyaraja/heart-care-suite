import type { HeartInput } from "./heart-model";

export type LangCode = "en" | "hi" | "ta" | "es" | "fr";

export const LANGUAGES: { code: LangCode; label: string; locale: string }[] = [
  { code: "en", label: "English", locale: "en-US" },
  { code: "hi", label: "हिन्दी (Hindi)", locale: "hi-IN" },
  { code: "ta", label: "தமிழ் (Tamil)", locale: "ta-IN" },
  { code: "es", label: "Español", locale: "es-ES" },
  { code: "fr", label: "Français", locale: "fr-FR" },
];

type Risk = "low" | "medium" | "high";

interface Section { key: string; emoji: string; heading: string; body: string }

export interface Advice {
  title: string;
  summary: string;
  sections: Section[];
  flags: string[];
  spoken: string;
  languageLabel: string;
  listenLabel: string;
  pauseLabel: string;
  resumeLabel: string;
  replayLabel: string;
  stopLabel: string;
}

const RISK_WORD: Record<LangCode, Record<Risk, string>> = {
  en: { low: "low", medium: "moderate", high: "high" },
  hi: { low: "कम", medium: "मध्यम", high: "उच्च" },
  ta: { low: "குறைவான", medium: "மிதமான", high: "அதிக" },
  es: { low: "bajo", medium: "moderado", high: "alto" },
  fr: { low: "faible", medium: "modéré", high: "élevé" },
};

const T = {
  en: {
    title: "Personalized Recommendations",
    languageLabel: "Language",
    listen: "Listen to Recommendations",
    pause: "Pause", resume: "Resume", replay: "Replay", stop: "Stop",
    summary: (n: string, r: string) =>
      `Hello ${n}. Based on your assessment, your heart disease risk is ${r}. Here is a simple plan you can start following today.`,
    diet: { h: "Diet", b: (r: Risk) => r === "high"
      ? "Cut down salt to under 5 grams a day and avoid fried and saturated fats. Fill half your plate with vegetables, fruit and whole grains, and choose fish or lentils over red meat."
      : r === "medium"
        ? "Reduce salt and saturated fat. Add more vegetables, fruit, oats and nuts to your meals, and limit sugary drinks and processed snacks."
        : "Keep eating a balanced diet with plenty of vegetables, fruit and whole grains. Keep salt and fried food occasional rather than daily." },
    exercise: { h: "Exercise", b: (r: Risk) => r === "high"
      ? "Ask your doctor before starting. Begin with gentle 10 minute walks and build up slowly towards 30 minutes on most days."
      : r === "medium"
        ? "Aim for 30 minutes of brisk walking, cycling or swimming five days a week, plus light strength work twice a week."
        : "Stay active with at least 150 minutes of moderate activity each week, and avoid sitting for long unbroken periods." },
    sleep: { h: "Sleep", b: () =>
      "Aim for seven to eight hours of sleep at regular times. Poor sleep and snoring with daytime tiredness may signal sleep apnoea, which strains the heart." },
    stress: { h: "Stress", b: (r: Risk) => r === "high"
      ? "Practise slow breathing or meditation for ten minutes twice a day, and speak to someone if you feel anxious about your results."
      : "Practise relaxation techniques such as deep breathing, meditation, prayer or a daily walk to keep stress under control." },
    habits: { h: "Habits", b: () =>
      "Stop smoking completely and keep alcohol minimal. Both raise blood pressure and damage your arteries." },
    followup: { h: "Follow-up", b: (r: Risk) => r === "high"
      ? "Book a cardiology consultation soon and take your report with you. Do not ignore chest pain, breathlessness or dizziness — seek emergency care."
      : r === "medium"
        ? "Schedule a check-up within the next few weeks and recheck blood pressure, cholesterol and sugar."
        : "Continue routine annual check-ups and repeat this assessment if your health changes." },
    flagBp: "Your resting blood pressure is high. Check it at home regularly and discuss treatment with your doctor.",
    flagChol: "Your cholesterol is high. A lipid panel and dietary review are recommended.",
    flagFbs: "Your fasting blood sugar is above 120. Please get screened for diabetes.",
    flagAngina: "You have exercise-induced chest pain. Avoid heavy exertion until a cardiologist reviews you.",
    flagOldpeak: "Your ECG shows significant ST depression. Further heart testing is advised.",
    disclaimer: "This guidance supports, but does not replace, advice from your doctor.",
  },
  hi: {
    title: "व्यक्तिगत सुझाव",
    languageLabel: "भाषा",
    listen: "सुझाव सुनें",
    pause: "रोकें", resume: "जारी रखें", replay: "फिर से सुनें", stop: "बंद करें",
    summary: (n: string, r: string) =>
      `नमस्ते ${n}। आपकी जांच के अनुसार हृदय रोग का जोखिम ${r} है। नीचे आसान सलाह दी गई है।`,
    diet: { h: "आहार", b: (r: Risk) => r === "high"
      ? "नमक प्रतिदिन पाँच ग्राम से कम रखें और तली हुई चीज़ें तथा संतृप्त वसा से बचें। सब्ज़ियाँ, फल और साबुत अनाज अधिक लें।"
      : r === "medium"
        ? "नमक और वसा कम करें। सब्ज़ियाँ, फल, ओट्स और मेवे बढ़ाएँ, मीठे पेय कम करें।"
        : "संतुलित आहार जारी रखें और तली हुई चीज़ें कभी-कभार ही लें।" },
    exercise: { h: "व्यायाम", b: (r: Risk) => r === "high"
      ? "शुरू करने से पहले डॉक्टर से पूछें। दस मिनट की हल्की सैर से शुरू करें और धीरे-धीरे बढ़ाएँ।"
      : "सप्ताह में पाँच दिन तीस मिनट तेज़ चलें, साइकिल चलाएँ या तैरें।" },
    sleep: { h: "नींद", b: () => "रोज़ सात से आठ घंटे नियमित समय पर सोएँ। खर्राटे और दिन में थकान हो तो जाँच कराएँ।" },
    stress: { h: "तनाव", b: () => "गहरी साँस, ध्यान या रोज़ की सैर से तनाव कम रखें।" },
    habits: { h: "आदतें", b: () => "धूम्रपान पूरी तरह छोड़ें और शराब से बचें।" },
    followup: { h: "अगली जाँच", b: (r: Risk) => r === "high"
      ? "जल्द हृदय रोग विशेषज्ञ से मिलें। सीने में दर्द या साँस फूलने पर तुरंत अस्पताल जाएँ।"
      : "कुछ हफ़्तों में जाँच कराएँ और रक्तचाप, कोलेस्ट्रॉल तथा शुगर दोबारा जाँचें।" },
    flagBp: "आपका रक्तचाप अधिक है। नियमित जाँच करें और डॉक्टर से सलाह लें।",
    flagChol: "आपका कोलेस्ट्रॉल अधिक है। लिपिड जाँच कराएँ।",
    flagFbs: "आपका उपवास शुगर 120 से अधिक है। मधुमेह की जाँच कराएँ।",
    flagAngina: "व्यायाम के दौरान सीने में दर्द है। भारी परिश्रम से बचें।",
    flagOldpeak: "ईसीजी में एसटी डिप्रेशन है। आगे की जाँच आवश्यक है।",
    disclaimer: "यह सलाह डॉक्टर की सलाह का विकल्प नहीं है।",
  },
  ta: {
    title: "தனிப்பயன் பரிந்துரைகள்",
    languageLabel: "மொழி",
    listen: "பரிந்துரைகளைக் கேளுங்கள்",
    pause: "இடைநிறுத்து", resume: "தொடர்", replay: "மீண்டும்", stop: "நிறுத்து",
    summary: (n: string, r: string) =>
      `வணக்கம் ${n}. உங்கள் மதிப்பீட்டின்படி இதய நோய் ஆபத்து ${r} அளவில் உள்ளது. கீழே எளிய ஆலோசனைகள்.`,
    diet: { h: "உணவு", b: (r: Risk) => r === "high"
      ? "உப்பை நாளுக்கு ஐந்து கிராமுக்கு கீழ் குறைக்கவும். பொரித்த உணவுகளைத் தவிர்த்து காய்கறி, பழம், முழு தானியங்களை அதிகம் சேர்க்கவும்."
      : "உப்பு மற்றும் கொழுப்பைக் குறைத்து காய்கறி, பழம், நட்ஸ் அதிகம் சேர்க்கவும்." },
    exercise: { h: "உடற்பயிற்சி", b: (r: Risk) => r === "high"
      ? "மருத்துவரிடம் கேட்ட பிறகு பத்து நிமிட நடையுடன் தொடங்கி மெதுவாக அதிகரிக்கவும்."
      : "வாரத்தில் ஐந்து நாட்கள் முப்பது நிமிடம் விறுவிறுப்பாக நடக்கவும்." },
    sleep: { h: "தூக்கம்", b: () => "தினமும் ஏழு முதல் எட்டு மணி நேரம் ஒரே நேரத்தில் தூங்குங்கள்." },
    stress: { h: "மன அழுத்தம்", b: () => "ஆழ்ந்த மூச்சு, தியானம் அல்லது தினசரி நடை மூலம் மன அழுத்தத்தைக் குறையுங்கள்." },
    habits: { h: "பழக்கங்கள்", b: () => "புகைப்பழக்கத்தை முற்றிலும் நிறுத்துங்கள், மது அருந்துவதைத் தவிர்க்கவும்." },
    followup: { h: "பின்தொடர்தல்", b: (r: Risk) => r === "high"
      ? "விரைவில் இதய மருத்துவரை அணுகவும். மார்பு வலி அல்லது மூச்சுத்திணறல் இருந்தால் உடனே மருத்துவமனை செல்லவும்."
      : "சில வாரங்களில் பரிசோதனை செய்து இரத்த அழுத்தம், கொலஸ்ட்ரால், சர்க்கரையை சரிபார்க்கவும்." },
    flagBp: "உங்கள் இரத்த அழுத்தம் அதிகமாக உள்ளது. மருத்துவரை அணுகவும்.",
    flagChol: "உங்கள் கொலஸ்ட்ரால் அதிகம். லிபிட் பரிசோதனை செய்யவும்.",
    flagFbs: "உண்ணா நிலை சர்க்கரை 120க்கு மேல் உள்ளது. நீரிழிவு பரிசோதனை தேவை.",
    flagAngina: "உடற்பயிற்சியின்போது மார்பு வலி உள்ளது. கடின உழைப்பைத் தவிர்க்கவும்.",
    flagOldpeak: "ஈசிஜியில் எஸ்டி டிப்ரஷன் உள்ளது. மேலும் பரிசோதனை தேவை.",
    disclaimer: "இது மருத்துவரின் ஆலோசனைக்கு மாற்றல்ல.",
  },
  es: {
    title: "Recomendaciones personalizadas",
    languageLabel: "Idioma",
    listen: "Escuchar recomendaciones",
    pause: "Pausar", resume: "Reanudar", replay: "Repetir", stop: "Detener",
    summary: (n: string, r: string) =>
      `Hola ${n}. Según su evaluación, su riesgo de enfermedad cardiaca es ${r}. Aquí tiene un plan sencillo.`,
    diet: { h: "Dieta", b: (r: Risk) => r === "high"
      ? "Reduzca la sal a menos de cinco gramos al día y evite las grasas saturadas y los fritos. Priorice verduras, fruta y cereales integrales."
      : "Reduzca la sal y la grasa saturada, y aumente verduras, fruta, avena y frutos secos." },
    exercise: { h: "Ejercicio", b: (r: Risk) => r === "high"
      ? "Consulte a su médico antes de empezar. Comience con caminatas de diez minutos y aumente poco a poco."
      : "Camine a paso ligero treinta minutos, cinco días por semana." },
    sleep: { h: "Sueño", b: () => "Duerma de siete a ocho horas con horarios regulares." },
    stress: { h: "Estrés", b: () => "Practique respiración profunda, meditación o un paseo diario." },
    habits: { h: "Hábitos", b: () => "Deje de fumar por completo y limite el alcohol." },
    followup: { h: "Seguimiento", b: (r: Risk) => r === "high"
      ? "Pida cita con cardiología pronto. Ante dolor torácico o falta de aire, acuda a urgencias."
      : "Programe una revisión en las próximas semanas y controle presión, colesterol y azúcar." },
    flagBp: "Su presión arterial es alta. Contrólela y consulte a su médico.",
    flagChol: "Su colesterol es alto. Se recomienda un perfil lipídico.",
    flagFbs: "Su glucosa en ayunas supera 120. Hágase pruebas de diabetes.",
    flagAngina: "Presenta angina de esfuerzo. Evite esfuerzos intensos.",
    flagOldpeak: "Su ECG muestra depresión del ST. Se aconsejan más pruebas.",
    disclaimer: "Esta guía no sustituye el consejo de su médico.",
  },
  fr: {
    title: "Recommandations personnalisées",
    languageLabel: "Langue",
    listen: "Écouter les recommandations",
    pause: "Pause", resume: "Reprendre", replay: "Rejouer", stop: "Arrêter",
    summary: (n: string, r: string) =>
      `Bonjour ${n}. D'après votre évaluation, votre risque cardiaque est ${r}. Voici un plan simple.`,
    diet: { h: "Alimentation", b: (r: Risk) => r === "high"
      ? "Limitez le sel à moins de cinq grammes par jour et évitez les fritures et graisses saturées. Privilégiez légumes, fruits et céréales complètes."
      : "Réduisez le sel et les graisses saturées, augmentez légumes, fruits, avoine et noix." },
    exercise: { h: "Exercice", b: (r: Risk) => r === "high"
      ? "Demandez l'avis de votre médecin. Commencez par dix minutes de marche et augmentez progressivement."
      : "Marchez d'un bon pas trente minutes, cinq jours par semaine." },
    sleep: { h: "Sommeil", b: () => "Dormez sept à huit heures à des horaires réguliers." },
    stress: { h: "Stress", b: () => "Pratiquez la respiration profonde, la méditation ou une marche quotidienne." },
    habits: { h: "Habitudes", b: () => "Arrêtez complètement de fumer et limitez l'alcool." },
    followup: { h: "Suivi", b: (r: Risk) => r === "high"
      ? "Consultez rapidement un cardiologue. En cas de douleur thoracique, allez aux urgences."
      : "Planifiez un contrôle dans les prochaines semaines : tension, cholestérol et glycémie." },
    flagBp: "Votre tension est élevée. Surveillez-la et parlez-en à votre médecin.",
    flagChol: "Votre cholestérol est élevé. Un bilan lipidique est conseillé.",
    flagFbs: "Votre glycémie à jeun dépasse 120. Faites un dépistage du diabète.",
    flagAngina: "Vous avez un angor d'effort. Évitez les efforts intenses.",
    flagOldpeak: "Votre ECG montre un sous-décalage ST. Des examens sont conseillés.",
    disclaimer: "Ces conseils ne remplacent pas l'avis de votre médecin.",
  },
} as const;

export function buildAdvice(risk: Risk, input: HeartInput, patientName: string, lang: LangCode): Advice {
  const t = T[lang];
  const name = patientName && patientName !== "Anonymous patient" ? patientName : "";
  const summary = t.summary(name, RISK_WORD[lang][risk]).replace("  ", " ").replace(" .", ".");

  const sections: Section[] = [
    { key: "diet", emoji: "🥗", heading: t.diet.h, body: t.diet.b(risk) },
    { key: "exercise", emoji: "🏃", heading: t.exercise.h, body: t.exercise.b(risk) },
    { key: "sleep", emoji: "😴", heading: t.sleep.h, body: t.sleep.b() },
    { key: "stress", emoji: "🧘", heading: t.stress.h, body: t.stress.b(risk) },
    { key: "habits", emoji: "🚭", heading: t.habits.h, body: t.habits.b() },
    { key: "followup", emoji: "🩺", heading: t.followup.h, body: t.followup.b(risk) },
  ];

  const flags: string[] = [];
  if (input.trestbps >= 140) flags.push(t.flagBp);
  if (input.chol >= 240) flags.push(t.flagChol);
  if (input.fbs === 1) flags.push(t.flagFbs);
  if (input.exang === 1) flags.push(t.flagAngina);
  if (input.oldpeak >= 2) flags.push(t.flagOldpeak);

  const spoken = [
    summary,
    ...sections.map((s) => `${s.heading}. ${s.body}`),
    ...flags,
    t.disclaimer,
  ].join(" ");

  return {
    title: t.title,
    summary,
    sections,
    flags,
    spoken,
    languageLabel: t.languageLabel,
    listenLabel: t.listen,
    pauseLabel: t.pause,
    resumeLabel: t.resume,
    replayLabel: t.replay,
    stopLabel: t.stop,
  };
}
