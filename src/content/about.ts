// The about page's words, in Arabic, for the grown-ups: how the channel works, what it keeps private (the spec's
// "Privacy"), and whose everything is. A sentence is a list of runs, so a link or a Latin address inside it can be
// its own element, with its own direction.

export type Run = string | { text: string; href?: string; latin?: true };

export const ABOUT = {
  how: "تعرض القناة الرسوم المتحركة في مشغّل يوتيوب نفسه، من قنوات أصحابها الرسمية، على ساعة واحدة: لا أحد يختار، تشغّلها فتجد ما يُعرض الآن، من حيث وصل.",
  toChannel: "إلى القناة",
  privacy: {
    heading: "الخصوصية",
    points: [
      ["يعمل مشغّل يوتيوب في وضع الخصوصية المحسّنة، من النطاق ", { text: "youtube-nocookie.com", latin: true }, "."],
      ["لا أدوات إحصاء ولا تتبّع، ولا ملفات تعريف ارتباط، ولا شيء نحفظه على جهازك، ولا طرف ثالث غير يوتيوب."],
      [
        "الخطوط والشيفرة والشعار والموسيقى والمؤثرات الصوتية كلها من القناة نفسها، وصور الحلقات من ",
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
    fonts: { heading: "الخطوط", text: "كلها برخصة SIL للخطوط المفتوحة، الإصدار 1.1." },
    sounds: {
      heading: "المؤثرات الصوتية",
      text: "تسجيلات من مكتبات الأصوات، أهداها أصحابها إلى الملك العام (CC0 1.0)، ونذكرهم شكرًا لهم.",
    },
    music: { heading: "الموسيقى", text: "موسيقى الفاصل تُذكر هنا حين تُضاف." },
    code: {
      heading: "الشيفرة والشعار",
      text: [
        "شيفرة القناة ",
        { text: "مفتوحة برخصة MIT", href: "https://github.com/vvhybe/vvhybe-tv" },
        "، أما اسم vvhybe وشعاره فحقوقهما محفوظة.",
      ] satisfies Run[],
    },
  },
};
