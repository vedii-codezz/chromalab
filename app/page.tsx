import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Wordmark } from "@/components/layout/wordmark";
import { Reveal } from "@/components/shared/reveal";
import { SilkStage } from "@/components/landing/silk-stage";
import { blueHour, demoFamilies } from "@/lib/color/demo-palettes";
import "./landing.css";

/** Each line rises on its own; the trailing space keeps the heading readable as one sentence. */
function Lines({ lines }: { lines: string[] }) {
  return lines.map((line) => (
    <span className="line" key={line}>
      <span data-reveal>{line} </span>
    </span>
  ));
}

const shade = (step: number) => blueHour.find((s) => s.step === step)!.hex;

/** A diagonal run of light and shadow across the still cloth. */
function Dye({ id, colors }: { id: string; colors: string[] }) {
  return (
    <linearGradient id={id} x1="1" y1="0.2" x2="0" y2="0.8">
      {colors.map((color, i) => (
        <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
      ))}
    </linearGradient>
  );
}

/** The hero silk as a still, on the same hem curve the shader draws. */
function StillHero() {
  const hem = "M112 7C46 5 42 58-2 113";
  const cloth = `${hem}L120 170L180 40Z`;
  return (
    <svg
      className="still-fold"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <defs>
        <Dye id="still-hero" colors={[600, 500, 500, 500, 600].map(shade)} />
        <Soften id="still-hero-soft" by={1.2} />
        <clipPath id="still-hero-clip">
          <path d={cloth} />
        </clipPath>
      </defs>
      <g clipPath="url(#still-hero-clip)">
        <path fill="url(#still-hero)" d="M-20-20H120V120H-20Z" />
        <g filter="url(#still-hero-soft)">
          <path
            fill={shade(700)}
            fillOpacity="0.65"
            d="M114 -6C92 34 58 78 22 120L36 120C70 80 100 38 118 -4Z"
          />
          <path
            fill={shade(300)}
            fillOpacity="0.6"
            d="M116 -6C100 36 74 80 44 120L58 120C86 82 108 40 120 -4Z"
          />
          <path
            fill={shade(800)}
            fillOpacity="0.45"
            d="M118 -6C108 38 90 82 68 120L82 120C100 84 114 42 122 -4Z"
          />
          <path
            fill={shade(300)}
            fillOpacity="0.5"
            d="M120 -6C114 40 104 82 90 120L100 120C112 84 120 42 124 -4Z"
          />
          <path
            fill={shade(700)}
            fillOpacity="0.5"
            d="M122 -6C122 40 118 82 108 120L122 120C128 82 128 40 126 -4Z"
          />
        </g>
      </g>
      <path
        fill="none"
        stroke={shade(300)}
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
        d={hem}
      />
    </svg>
  );
}

/** Softens fold edges so they read as shading rather than stripes. */
function Soften({ id, by }: { id: string; by: number }) {
  return (
    <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation={by} />
    </filter>
  );
}

/** A length of cloth hung from one point, in one family's dyes. */
function Drape({ id, colors }: { id: string; colors: readonly string[] }) {
  const [, light, base, dark, deep] = colors;
  const outline =
    "M214 24C240 16 262 32 264 62C268 140 296 240 282 310C274 348 240 322 208 332C174 344 156 318 120 330C82 344 22 346 24 308C28 268 100 220 138 152C172 92 178 36 214 24Z";
  return (
    <svg className="still-fold" viewBox="0 0 300 360">
      <defs>
        <Dye id={id} colors={[dark, base, base, base, dark]} />
        <Soften id={`${id}-soft`} by={5} />
        <clipPath id={`${id}-clip`}>
          <path d={outline} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <path fill={`url(#${id})`} d={outline} />
        <g filter={`url(#${id}-soft)`}>
          <path
            fill={deep}
            fillOpacity="0.5"
            d="M226 30C196 130 140 240 52 350L100 350C168 250 214 140 232 34Z"
          />
          <path
            fill={light}
            fillOpacity="0.75"
            d="M232 32C214 140 176 250 116 350L150 350C204 250 232 140 238 34Z"
          />
          <path
            fill={deep}
            fillOpacity="0.45"
            d="M238 32C234 140 214 250 180 350L214 350C240 250 250 140 244 34Z"
          />
          <path
            fill={light}
            fillOpacity="0.6"
            d="M244 34C252 130 254 240 238 350L258 350C272 240 264 130 250 36Z"
          />
        </g>
      </g>
    </svg>
  );
}

function StudioLink() {
  return (
    <Link href="/studio" className="primary-link">
      Enter the Studio <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

export default function Landing() {
  return (
    <div className="story">
      <SilkStage />
      <header>
        <nav className="site-nav" aria-label="Main navigation">
          <Wordmark />
          <div className="nav-right">
            <span className="status-dot">An independent color playground</span>
            <Link href="/studio" className="nav-link">
              Open studio <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </header>
      <Reveal>
        <main id="main" tabIndex={-1}>
          <section className="scene scene-hero" aria-labelledby="hero-heading">
            <div className="hero-text">
              <h1 id="hero-heading">
                <Lines
                  lines={["One color.", "An entire", "design language."]}
                />
              </h1>
              <p data-reveal>
                Start with a single color and open it into a family of shades.
                Collect, compare and preview them in the Studio.
              </p>
              <div data-reveal>
                <StudioLink />
              </div>
            </div>
            <div className="silk-slot" data-silk-slot="hero" aria-hidden="true">
              <StillHero />
            </div>
          </section>

          <section
            className="scene scene-feeling"
            aria-labelledby="feeling-heading"
          >
            <h2 id="feeling-heading">
              <Lines lines={["Start with", "a feeling."]} />
            </h2>
          </section>

          <section
            className="scene scene-shades"
            aria-labelledby="shades-heading"
          >
            <div className="scene-text">
              <h2 id="shades-heading">
                <Lines lines={["Room for", "every shade."]} />
              </h2>
              <p>
                One blue in ten steps, from a pale wash to deep ink. The Studio
                builds a scale from any color you choose.
              </p>
            </div>
            <ol className="bands" aria-label="Blue hour shades">
              {blueHour.map((shade) => (
                <li key={shade.step}>
                  <span
                    className="band"
                    style={{ background: shade.hex }}
                    aria-hidden="true"
                  />
                  <b>{shade.step}</b>
                  <code>{shade.hex}</code>
                </li>
              ))}
            </ol>
          </section>

          <section
            className="scene scene-relations"
            aria-labelledby="relations-heading"
          >
            <div className="scene-text">
              <h2 id="relations-heading">
                <Lines lines={["Find the", "relationships."]} />
              </h2>
              <p>
                Ochre and terracotta beside the blue. Explore harmonies and
                check contrast pair by pair in the Studio.
              </p>
            </div>
            <div className="still-folds" aria-hidden="true">
              {demoFamilies.map(({ name, colors }) => (
                <Drape
                  key={name}
                  id={`drape-${name.replace(" ", "-")}`}
                  colors={colors}
                />
              ))}
            </div>
            <ul className="family-names">
              {demoFamilies.map((family) => (
                <li key={family.name}>
                  <b>{family.name}</b>
                  <code>{family.hex}</code>
                </li>
              ))}
            </ul>
          </section>

          <section
            className="scene scene-picture"
            aria-labelledby="picture-heading"
          >
            <div className="scene-text">
              <h2 id="picture-heading">
                <Lines lines={["See the", "bigger picture."]} />
              </h2>
              <p>
                A color earns its place beside type, surfaces and actions. Try
                yours on sample screens in the Studio.
              </p>
            </div>
            <div className="sample-card">
              <div className="sample-swatch">
                <span>#5479B8</span>
              </div>
              <div className="sample-body">
                <b>An evening collection</b>
                <p>Quiet blues for the last hour of light.</p>
                <span className="sample-action" aria-hidden="true">
                  View collection
                </span>
              </div>
            </div>
            <div className="closing">
              <p>Your color is waiting.</p>
              <StudioLink />
            </div>
          </section>
        </main>
      </Reveal>
      <footer className="site-footer">
        <span>CHROMA LAB © 2026</span>
        <span>Considered color. By design.</span>
      </footer>
    </div>
  );
}
