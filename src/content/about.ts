// The about page's words, in Arabic, for the grown-ups: how the channel works, what it keeps private (the spec's
// "Privacy"), and whose everything is. A sentence is a list of runs, so a link or a Latin address inside it can be
// its own element, with its own direction.

export type Run = string | { text: string; href?: string; latin?: true };

export const ABOUT = {
  how: "قناتان: واحدة للأطفال، فيها الرسوم المتحركة، وأخرى وثائقية للكبار، كل أفلامها ناطقة بالعربية. تعرضان ما فيهما في مشغّل يوتيوب نفسه، من قنوات أصحابه الرسمية، على ساعة واحدة: تختار القناة، ولا شيء بعدها يُختار، فتجد ما يُعرض الآن، من حيث وصل.",
  toChannel: "إلى التلفاز",
  privacy: {
    heading: "الخصوصية",
    points: [
      ["يعمل مشغّل يوتيوب في وضع الخصوصية المحسّنة، من النطاق ", { text: "youtube-nocookie.com", latin: true }, "."],
      [
        "لا أدوات إحصاء ولا تتبّع، ولا ملفات تعريف ارتباط، ولا طرف ثالث غير يوتيوب. ولا نحفظ على جهازك إلا مقدار ما يقدر عليه من الرسم، ولا يغادره.",
      ],
      [
        "الخطوط والشيفرة والشعار والموسيقى والمؤثرات الصوتية كلها من الموقع نفسه، وصور الحلقات والأفلام من ",
        { text: "i.ytimg.com", latin: true },
        "، أحد نطاقات يوتيوب.",
      ],
      [
        "وما يجمعه يوتيوب نفسه تحكمه ",
        { text: "سياسة الخصوصية لدى Google", href: "https://policies.google.com/privacy" },
        ".",
      ],
    ] satisfies Run[][],
  },
  credits: {
    heading: "المصادر والتراخيص",
    cartoons: {
      heading: "الرسوم المتحركة",
      text: "لأصحابها. لا تنسخ القناة أي حلقة ولا تحفظها: تعرضها من قنواتها الرسمية على يوتيوب، في مشغّله، وصورها كما يقدّمها يوتيوب.",
    },
    films: {
      heading: "الأفلام الوثائقية",
      text: "لأصحابها كذلك، وتُعرض من قنواتها الرسمية على يوتيوب، وفي مشغّله. والإعلانات بينها لقطاتٌ من الأفلام نفسها، يعرضها المشغّل من مكانها، ولا تُنسخ. واسم كل قناة مكتوب مع كل فيلم نعلن عنه.",
    },
    fonts: { heading: "الخطوط", text: "كلها برخصة SIL للخطوط المفتوحة، الإصدار 1.1." },
    sounds: {
      heading: "المؤثرات الصوتية",
      text: "تسجيلات من مكتبات الأصوات، أهداها أصحابها إلى الملك العام (CC0 1.0)، ونذكرهم شكرًا لهم.",
    },
    music: {
      heading: "الموسيقى",
      text: "موسيقى فاصل الأطفال تُذكر هنا حين تُضاف. وللقناة الوثائقية:",
      free: "، مجانية بشرط ذكر صاحبها",
      changes: "مقاطع منها، ضُبط علوّها وأُعيد ترميزها.",
    },
    voice: {
      heading: "صوت الراوي",
      text: [
        "صوتان مصمَّمان بالحاسوب، ببرنامج ",
        { text: "VoxCPM 2", latin: true },
        " المفتوح، لا يقلّدان صوت أحد.",
      ] satisfies Run[],
    },
    photographs: {
      heading: "صور العيون",
      text: "صورٌ حقيقية، من موقع Unsplash وبرخصته، التقطها:",
    },
    code: {
      heading: "الشيفرة والشعار",
      text: [
        "الشيفرة ",
        { text: "مفتوحة برخصة MIT", href: "https://github.com/vvhybe/vvhybe-tv" },
        "، أما اسم vvhybe وشعاره فحقوقهما محفوظة.",
      ] satisfies Run[],
    },
  },
};
