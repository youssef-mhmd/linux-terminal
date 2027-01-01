// Polar evening: light comes from the low sun on the left.
const Penguin = ({ x, y, s, flip }: { x: number; y: number; s: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <ellipse cx="14" cy="2" rx="46" ry="7" fill="#6fa3b4" opacity=".55" />
    <path d="M-20 0q-8-6 4-9l14 2 2 7zM4 0q-6-7 6-9l13 3 1 6z" fill="#e8893a" />
    <path d="M-30-60C-32-112-22-142 2-142s34 30 32 82C33-24 24-6 2-6S-29-24-30-60Z" fill="#15303a" />
    <path d="M2-142c24 0 34 30 32 82C33-24 24-6 2-6c14-14 20-40 18-74-1-30-6-52-18-62Z" fill="#0c2028" />
    <path d="M-24-62c0-26 8-42 20-42s20 16 20 42c0 32-8 50-20 50s-20-18-20-50Z" fill="#fdf6ec" />
    <path d="M6-98c7 7 10 20 10 36 0 32-8 50-20 50 14-20 17-58 10-86Z" fill="#cfdfe2" />
    <path d="M-20-112c2 10 10 14 18 10 6-3 6-10 1-14-6-4-14-2-19 4Z" fill="#f6b54a" />
    <path d="M-20-128-42-120q-2 3 2 4l22-2Z" fill="#e8893a" />
    <circle cx="-9" cy="-126" r="3.4" fill="#fdf6ec" /><circle cx="-10" cy="-126" r="1.6" fill="#0c2028" />
    <path d="M28-92c16 14 20 38 12 56-3 5-7 3-8-2-1-18-4-34-10-44Z" fill="#15303a" />
    <path d="M-27-92c-12 14-14 34-9 50 2 5 6 4 7-1 1-14 3-28 8-38Z" fill="#224652" />
  </g>
);

export default function Wallpaper() {
  return (
    <svg className="wall" viewBox="0 0 1600 1000" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#1f5f78" /><stop offset=".55" stopColor="#6fb0ba" /><stop offset="1" stopColor="#ffd2a6" /></linearGradient>
        <linearGradient id="sea" x2="0" y2="1"><stop stopColor="#e9b58f" /><stop offset=".22" stopColor="#5b9dac" /><stop offset="1" stopColor="#1b566b" /></linearGradient>
        <linearGradient id="ice" x2="0" y2="1"><stop stopColor="#ffffff" /><stop offset="1" stopColor="#bfe0e6" /></linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0h1600v620H0z" />
      <circle cx="640" cy="566" r="150" fill="#ffe0b8" opacity=".5" /><circle cx="640" cy="566" r="84" fill="#fff1d6" />
      <path d="M0 610 130 470l90 60 150-150 120 130 90-40 110 140ZM820 610l140-130 90 60 170-190 130 150 90-50 160 160Z" fill="#a9ced3" />
      <path d="M370 380l120 130 90-40 110 140H420l20-90-70-60ZM1220 350l130 150 90-50 160 160h-340l30-110-90-60Z" fill="#83b3bd" />
      <path d="M0 620V500l110-40 120 90 130 70ZM980 620l150-120 70 40 190-230 110 120 100-60v250Z" fill="#e6f4f5" />
      <path d="M110 460l120 90 130 70H150l-10-80ZM1390 310l110 120 100-60v250h-250l60-120-60-70Z" fill="#8fc0ca" />
      <path fill="url(#sea)" d="M0 612h1600v388H0z" />
      <path d="M560 636h170M590 660h110M540 690h210M604 722h90M570 760h150" stroke="#ffe9cc" strokeWidth="6" strokeLinecap="round" opacity=".7" />
      <path d="M120 700l80-34 120 10 50 26-40 14H150ZM860 690l50-22 90 6 30 18-30 10H880Z" fill="#f4fbfb" /><path d="M120 700h250l-40 14H150ZM860 690h170l-30 12H880Z" fill="#8dbfcb" />
      <path d="M700 1000c20-70 120-110 260-128 180-26 420-34 640-20v148Z" fill="url(#ice)" />
      <path d="M700 1000c20-70 120-110 260-128-90 40-130 76-140 128Z" fill="#8cc3cf" />
      <path d="M0 1000v-70c120-26 260-20 330 20 24 14 30 32 30 50Z" fill="url(#ice)" />
      <Penguin x={1130} y={912} s={0.72} /><Penguin x={1250} y={936} s={0.94} flip /><Penguin x={1440} y={972} s={1.6} /><Penguin x={150} y={960} s={0.6} flip />
    </svg>
  );
}
