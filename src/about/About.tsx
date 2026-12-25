import { APP } from "../app";
import { ABOUT, type Run } from "../content/about";
import { FONTS, MATERIAL, MUSIC, PHOTOGRAPHERS, SOUNDS } from "../content/credits";

// The channel's about page, in Arabic, for the grown-ups: how it works, what it keeps private, and whose every
// cartoon, font and sound is. It wears the apps' frame, which the channel itself doesn't (a television is full
// screen).

const LINK = "underline decoration-dim underline-offset-4 hover:decoration-fg";

function Latin({ children }: { children: string }) {
  return (
    <bdi dir="ltr" lang="en" className="font-sans">
      {children}
    </bdi>
  );
}

function Runs({ runs }: { runs: readonly Run[] }) {
  return runs.map((run, i) => {
    if (typeof run === "string") return run;
    const text = run.latin ? <Latin>{run.text}</Latin> : run.text;
    return run.href ? (
      <a key={i} href={run.href} rel="noopener noreferrer" className={LINK}>
        {text}
      </a>
    ) : (
      <span key={i}>{text}</span>
    );
  });
}

const H2 = "mt-14 mb-5 text-2xl font-semibold";
const H3 = "mt-9 mb-2 text-lg font-semibold";

export function About() {
  const { privacy, credits } = ABOUT;
  return (
    <article lang="ar" dir="rtl" className="text-fg w-full max-w-[38rem] font-ar text-[17px] leading-[1.9]">
      <p className="text-[22px] leading-[1.7] font-medium">{APP.line}</p>
      <p className="mt-5 text-dim">{ABOUT.how}</p>
      <p className="mt-5">
        <a href="/" className={LINK}>
          {ABOUT.toChannel}
        </a>
      </p>

      <section>
        <h2 className={H2}>{privacy.heading}</h2>
        <ul className="flex list-disc flex-col gap-3 ps-5 marker:text-dim">
          {privacy.points.map((runs, i) => (
            <li key={i}>
              <Runs runs={runs} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className={H2}>{credits.heading}</h2>

        <h3 className={H3}>{credits.cartoons.heading}</h3>
        <p>{credits.cartoons.text}</p>

        <h3 className={H3}>{credits.films.heading}</h3>
        <p>{credits.films.text}</p>

        <h3 className={H3}>{credits.fonts.heading}</h3>
        <p className="text-dim">{credits.fonts.text}</p>
        <ul className="mt-3 flex flex-col gap-2">
          {FONTS.map((font) => (
            <li key={font.name}>
              <a href={font.source} rel="noopener noreferrer" className={LINK}>
                <Latin>{font.name}</Latin>
              </a>
              {"، "}
              {font.use}
            </li>
          ))}
        </ul>

        <h3 className={H3}>{credits.sounds.heading}</h3>
        <p className="text-dim">{credits.sounds.text}</p>
        <ul className="mt-3 flex flex-col gap-4">
          {SOUNDS.map((sound) => (
            <li key={sound.file}>
              <p>{sound.use}</p>
              <p className="text-[15px] text-dim">
                <a href={sound.source} rel="noopener noreferrer" className={LINK}>
                  <Latin>{sound.title}</Latin>
                </a>
                {"، من "}
                <Latin>{sound.library}</Latin>
                {"، في الملف "}
                <Latin>{sound.file}</Latin>
              </p>
            </li>
          ))}
        </ul>

        <h3 className={H3}>{credits.music.heading}</h3>
        <p>{credits.music.text}</p>
        <ul className="mt-3 flex flex-col gap-4">
          {MUSIC.map((m) => (
            <li key={m.title}>
              <p>
                <a href={m.source} rel="noopener noreferrer" className={LINK}>
                  <Latin>{m.title}</Latin>
                </a>
                {"، "}
                <Latin>{m.author}</Latin>
                {m.deed ? (
                  <>
                    {"، برخصة "}
                    <a href={m.deed} rel="noopener noreferrer" className={LINK}>
                      <Latin>{m.licence}</Latin>
                    </a>
                  </>
                ) : (
                  credits.music.free
                )}
              </p>
              <p className="text-[15px] text-dim">{credits.music.changes}</p>
            </li>
          ))}
        </ul>

        <h3 className={H3}>{credits.onair.heading}</h3>
        <p>{credits.onair.text}</p>
        <ul className="mt-3 flex flex-col gap-2">
          {MATERIAL.map((m) => (
            <li key={m.title}>
              {m.use}
              {": "}
              <a href={m.source} rel="noopener noreferrer" className={LINK}>
                <Latin>{m.title}</Latin>
              </a>
              {"، "}
              <Latin>{`${m.author} (${m.licence})`}</Latin>
            </li>
          ))}
        </ul>

        <h3 className={H3}>{credits.voice.heading}</h3>
        <p>
          <Runs runs={credits.voice.text} />
        </p>

        <h3 className={H3}>{credits.photographs.heading}</h3>
        <p>
          {credits.photographs.text} <Latin>{PHOTOGRAPHERS.join(", ")}</Latin>
        </p>

        <h3 className={H3}>{credits.code.heading}</h3>
        <p>
          <Runs runs={credits.code.text} />
        </p>
      </section>
    </article>
  );
}
